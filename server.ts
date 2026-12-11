import 'dotenv/config';
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  auditLogs,
  blacklist,
  messageLogs,
  orders,
  stores,
  users,
} from './src/db/schema.ts';
import { recordAuditLog } from './src/lib/audit.ts';
import {
  convertMoney,
  resolveCurrencyThresholds,
} from './src/lib/currencies.ts';
import {
  getStoreCycleOrderUsage,
  ingestOrderForStore,
  orderPayloadSchema,
  QuotaExceededError,
} from './src/lib/ingest-order.ts';
import { SAAS_PLANS, type PlanId } from './src/lib/plans.ts';
import { normalizePhone } from './src/lib/risk-engine.ts';
import { getOrCreateActiveStore } from './src/lib/store-helper.ts';
import {
  isSafeImageSource,
  isSafeWebsiteUrl,
  isValidHexColor,
} from './src/lib/validators.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Sliding-window in-memory rate limiter for public endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const otpFailures = new Map<string, number>();
const MAX_OTP_ATTEMPTS = 5;

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function safeCompareOtp(input: string, expected: string): boolean {
  const a = Buffer.from(input, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

function getRequestOrigin(req: express.Request): string {
  const envUrl = process.env['APP_URL'];
  if (envUrl && /^https?:\/\/[a-zA-Z0-9.-]+(:\d+)?/.test(envUrl)) {
    return envUrl.replace(/\/$/, '');
  }
  const rawProto = req.get('x-forwarded-proto') || req.protocol || 'http';
  const proto = rawProto === 'https' ? 'https' : 'http';
  const rawHost = req.get('host') || 'localhost:3000';
  const host = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost)
    ? rawHost
    : 'localhost:3000';
  return `${proto}://${host}`;
}

function csvEscape(value: string | number): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function mergeTags(existing: string[], additions: string[]): string[] {
  const set = new Set(existing);
  for (const tag of additions) {
    const clean = tag.trim();
    if (clean) set.add(clean);
  }
  return Array.from(set).slice(0, 12);
}

export function createApiApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public Webhook for External Stores (Shopify / WooCommerce / Custom)
  app.post('/api/webhooks/orders', async (req, res) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (!checkRateLimit(`webhook:${clientIp}`, 60, 60_000)) {
        res.status(429).json({ error: 'Too many webhook requests. Please retry shortly.' });
        return;
      }

      const secret = req.header('x-webhook-secret');
      if (!secret) {
        res.status(401).json({ error: 'Missing x-webhook-secret header' });
        return;
      }

      const [store] = await db
        .select()
        .from(stores)
        .where(eq(stores.webhookSecret, secret))
        .limit(1);

      if (!store) {
        res.status(401).json({ error: 'Invalid webhook secret' });
        return;
      }

      const parsed = orderPayloadSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
        return;
      }

      const origin = getRequestOrigin(req);

      // Idempotency guard for duplicate webhook deliveries
      const [existingOrder] = await db
        .select()
        .from(orders)
        .where(
          and(
            eq(orders.storeId, store.id),
            eq(orders.externalOrderId, parsed.data.externalOrderId),
          ),
        )
        .limit(1);

      if (existingOrder) {
        res.status(200).json({
          orderId: existingOrder.id,
          externalOrderId: existingOrder.externalOrderId,
          riskScore: existingOrder.riskScore,
          riskLevel: existingOrder.riskLevel,
          status: existingOrder.status,
          tags: existingOrder.tags,
          reasons: existingOrder.riskReasons,
          deduplicated: true,
          verificationUrl:
            existingOrder.status === 'approved'
              ? null
              : `${origin}/verify/${existingOrder.verificationToken}`,
        });
        return;
      }

      const { order, risk } = await ingestOrderForStore(
        store,
        parsed.data,
        origin,
      );

      res.status(201).json({
        orderId: order.id,
        externalOrderId: order.externalOrderId,
        riskScore: risk.score,
        riskLevel: risk.level,
        status: order.status,
        tags: order.tags,
        reasons: risk.reasons,
        verificationUrl:
          order.status === 'approved'
            ? null
            : `${origin}/verify/${order.verificationToken}`,
      });
    } catch (error) {
      if (error instanceof QuotaExceededError) {
        res.status(402).json({
          error: error.message,
          quota: error.quota,
          used: error.used,
          plan: error.plan,
        });
        return;
      }
      console.error('Webhook order ingestion error:', error);
      res.status(500).json({ error: 'Failed to process incoming order webhook' });
    }
  });

  // Public 1-Tap Customer Verification Portal API (GET)
  app.get('/api/verify/:token', async (req, res) => {
    try {
      const { token } = req.params;
      if (!token || token.length > 128) {
        res.status(400).json({ error: 'Invalid verification token' });
        return;
      }

      const [row] = await db
        .select({
          order: orders,
          storeName: stores.name,
          storeLogoUrl: stores.logoUrl,
          storeTagline: stores.tagline,
          storeAbout: stores.about,
          storeSupportPhone: stores.supportPhone,
          storeWebsiteUrl: stores.websiteUrl,
          storeBrandColor: stores.brandColor,
          currency: stores.currency,
          defaultLanguage: stores.defaultLanguage,
        })
        .from(orders)
        .innerJoin(stores, eq(orders.storeId, stores.id))
        .where(eq(orders.verificationToken, token))
        .limit(1);

      if (!row) {
        res.status(404).json({ error: 'Verification link is invalid or expired' });
        return;
      }

      const {
        order,
        storeName,
        storeLogoUrl,
        storeTagline,
        storeAbout,
        storeSupportPhone,
        storeWebsiteUrl,
        storeBrandColor,
        currency,
        defaultLanguage,
      } = row;
      const sandboxMode =
        process.env['NODE_ENV'] !== 'production' ||
        process.env['ENABLE_SANDBOX_OTP'] === 'true';

      res.json({
        storeName,
        storeLogoUrl,
        storeTagline,
        storeAbout,
        storeSupportPhone,
        storeWebsiteUrl,
        storeBrandColor,
        currency,
        defaultLanguage,
        order: {
          externalOrderId: order.externalOrderId,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          shippingAddress: order.shippingAddress,
          city: order.city,
          amount: order.amount,
          itemsCount: order.itemsCount,
          status: order.status,
          demoOtp: sandboxMode ? order.otpCode : 'Sent via WhatsApp/SMS',
          verifiedAt: order.verifiedAt,
        },
      });
    } catch (error) {
      console.error('Verify fetch error:', error);
      res.status(500).json({ error: 'Failed to load verification details' });
    }
  });

  // Public 1-Tap Customer Verification Portal API (POST confirm/cancel)
  const verifyDecisionSchema = z.object({
    decision: z.enum(['confirm', 'cancel']),
    otp: z.string().trim().max(12).optional(),
    shippingAddress: z.string().trim().max(500).optional(),
    city: z.string().trim().max(100).optional(),
  });

  app.post('/api/verify/:token', async (req, res) => {
    try {
      const clientIp = req.ip || 'unknown';
      const { token } = req.params;

      if (!checkRateLimit(`verify:${clientIp}:${token}`, 20, 60_000)) {
        res.status(429).json({ error: 'Too many verification attempts. Please wait a minute.' });
        return;
      }

      const parsed = verifyDecisionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid verification payload' });
        return;
      }

      const [order] = await db
        .select()
        .from(orders)
        .where(eq(orders.verificationToken, token))
        .limit(1);

      if (!order) {
        res.status(404).json({ error: 'Verification link is invalid or expired' });
        return;
      }

      if (['confirmed', 'approved', 'cancelled', 'rto'].includes(order.status)) {
        res.status(409).json({
          error: `This order has already been finalized (${order.status}).`,
        });
        return;
      }

      if (parsed.data.decision === 'cancel') {
        const nextTags = mergeTags(order.tags ?? [], ['Buyer Cancelled']);
        const [updated] = await db
          .update(orders)
          .set({ status: 'cancelled', tags: nextTags })
          .where(eq(orders.id, order.id))
          .returning();

        otpFailures.delete(token);
        res.json({ success: true, status: updated.status });
        return;
      }

      const failedAttempts = otpFailures.get(token) ?? 0;
      if (failedAttempts >= MAX_OTP_ATTEMPTS) {
        res.status(429).json({
          error:
            'Maximum confirmation code attempts reached. Please contact the store directly.',
        });
        return;
      }

      const otpInput = (parsed.data.otp || '').trim();
      const updatedAddress = (
        parsed.data.shippingAddress || order.shippingAddress
      ).trim();
      const updatedCity = (parsed.data.city || order.city).trim();

      if (!safeCompareOtp(otpInput, order.otpCode)) {
        otpFailures.set(token, failedAttempts + 1);
        res.status(400).json({
          error:
            'Incorrect 4-digit confirmation code. Please check and try again.',
        });
        return;
      }

      if (updatedAddress.length < 8) {
        res.status(400).json({
          error: 'Please enter a complete street and house delivery address.',
        });
        return;
      }

      if (updatedCity.length < 2) {
        res.status(400).json({ error: 'Please enter a valid destination city.' });
        return;
      }

      const additions = ['Buyer Verified'];
      if (
        updatedAddress !== order.shippingAddress ||
        updatedCity !== order.city
      ) {
        additions.push('Address Repaired');
      }
      const nextTags = mergeTags(order.tags ?? [], additions);

      const [updated] = await db
        .update(orders)
        .set({
          status: 'confirmed',
          shippingAddress: updatedAddress,
          city: updatedCity,
          tags: nextTags,
          verifiedAt: new Date(),
        })
        .where(eq(orders.id, order.id))
        .returning();

      otpFailures.delete(token);
      res.json({
        success: true,
        status: updated.status,
        shippingAddress: updated.shippingAddress,
        city: updated.city,
      });
    } catch (error) {
      console.error('Verify submit error:', error);
      res.status(500).json({ error: 'Failed to process order verification' });
    }
  });

  // Protected Merchant Dashboard Snapshot
  app.get('/api/dashboard', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const name = typeof req.user!.name === 'string' ? req.user!.name : undefined;

      const { user: profile, store } = await getOrCreateActiveStore(
        uid,
        email,
        name,
      );

      const allOrders = await db
        .select()
        .from(orders)
        .where(eq(orders.storeId, store.id))
        .orderBy(desc(orders.createdAt));

      const blacklistEntries = await db
        .select()
        .from(blacklist)
        .where(eq(blacklist.storeId, store.id))
        .orderBy(desc(blacklist.createdAt));

      const recentMessages = await db
        .select({
          id: messageLogs.id,
          orderId: messageLogs.orderId,
          channel: messageLogs.channel,
          recipient: messageLogs.recipient,
          body: messageLogs.body,
          status: messageLogs.status,
          createdAt: messageLogs.createdAt,
        })
        .from(messageLogs)
        .innerJoin(orders, eq(messageLogs.orderId, orders.id))
        .where(eq(orders.storeId, store.id))
        .orderBy(desc(messageLogs.createdAt))
        .limit(10);

      const recentAuditLogs = await db
        .select()
        .from(auditLogs)
        .where(eq(auditLogs.storeId, store.id))
        .orderBy(desc(auditLogs.createdAt))
        .limit(40);

      const ordersUsedThisCycle = await getStoreCycleOrderUsage(store);

      res.json({
        profile,
        store,
        orders: allOrders,
        blacklist: blacklistEntries,
        messages: recentMessages,
        auditLogs: recentAuditLogs,
        usage: {
          ordersUsedThisCycle,
          monthlyOrderQuota: store.monthlyOrderQuota,
          plan: store.plan,
          billingCycleStart: store.billingCycleStart,
        },
      });
    } catch (error) {
      console.error('Dashboard fetch error:', error);
      res.status(500).json({ error: 'Failed to load dashboard data' });
    }
  });

  // Protected Simulate COD Order
  app.post('/api/orders/simulate', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const name = typeof req.user!.name === 'string' ? req.user!.name : undefined;

      const parsed = orderPayloadSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Please fill in all required order fields accurately.',
          details: parsed.error.flatten(),
        });
        return;
      }

      const { store } = await getOrCreateActiveStore(uid, email, name);
      const origin = getRequestOrigin(req);
      const { order, risk } = await ingestOrderForStore(
        store,
        parsed.data,
        origin,
      );

      await recordAuditLog({
        storeId: store.id,
        actorEmail: email || 'merchant',
        action: 'order.simulated',
        target: `#${order.externalOrderId}`,
        details: `Scored ${risk.score}/100 (${order.status})`,
      });

      res.status(201).json({ order, risk });
    } catch (error) {
      if (error instanceof QuotaExceededError) {
        res.status(402).json({
          error: error.message,
          quota: error.quota,
          used: error.used,
          plan: error.plan,
        });
        return;
      }
      console.error('Simulate order error:', error);
      res.status(500).json({ error: 'Failed to simulate COD order' });
    }
  });

  // Protected Update Order Status (Approve / Flag / Cancel / Mark RTO + Auto-Blacklist)
  const updateStatusSchema = z.object({
    status: z.enum(['approved', 'flagged', 'cancelled', 'rto']),
  });

  app.patch(
    '/api/orders/:id/status',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const uid = req.user!.uid;
        const email = req.user!.email ?? '';
        const { store } = await getOrCreateActiveStore(uid, email);

        const parsed = updateStatusSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid status value' });
          return;
        }

        const orderId = req.params.id;
        const [order] = await db
          .select()
          .from(orders)
          .where(and(eq(orders.id, orderId), eq(orders.storeId, store.id)))
          .limit(1);

        if (!order) {
          res.status(404).json({ error: 'Order not found' });
          return;
        }

        const newStatus = parsed.data.status;
        const nextTags =
          newStatus === 'rto'
            ? mergeTags(order.tags ?? [], ['Auto-Blacklisted'])
            : newStatus === 'approved'
            ? mergeTags(order.tags ?? [], ['Merchant Approved'])
            : order.tags ?? [];

        const [updated] = await db
          .update(orders)
          .set({
            status: newStatus,
            tags: nextTags,
            verifiedAt:
              newStatus === 'approved' ? new Date() : order.verifiedAt,
          })
          .where(eq(orders.id, order.id))
          .returning();

        if (newStatus === 'rto') {
          const [existing] = await db
            .select()
            .from(blacklist)
            .where(
              and(
                eq(blacklist.storeId, store.id),
                eq(blacklist.normalizedPhone, order.normalizedPhone),
              ),
            )
            .limit(1);

          if (existing) {
            await db
              .update(blacklist)
              .set({ rtoCount: sql`${blacklist.rtoCount} + 1` })
              .where(eq(blacklist.id, existing.id));
          } else {
            await db.insert(blacklist).values({
              id: randomUUID(),
              storeId: store.id,
              normalizedPhone: order.normalizedPhone,
              reason: `Auto-flagged from RTO order #${order.externalOrderId}`,
              rtoCount: 1,
            });
          }
        }

        await recordAuditLog({
          storeId: store.id,
          actorEmail: email || 'merchant',
          action: `order.${newStatus}`,
          target: `#${order.externalOrderId}`,
          details:
            newStatus === 'rto'
              ? `Marked RTO and blacklisted +${order.normalizedPhone}`
              : `Updated status from ${order.status} to ${newStatus}`,
        });

        res.json({ order: updated });
      } catch (error) {
        console.error('Update order status error:', error);
        res.status(500).json({ error: 'Failed to update order status' });
      }
    },
  );

  // Protected Add/Remove Custom Tags on an Order
  const updateTagsSchema = z.object({
    tags: z.array(z.string().trim().min(1).max(32)).max(12),
  });

  app.patch(
    '/api/orders/:id/tags',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const uid = req.user!.uid;
        const email = req.user!.email ?? '';
        const { store } = await getOrCreateActiveStore(uid, email);

        const parsed = updateTagsSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid tags list (max 12 tags, 32 chars each)' });
          return;
        }

        const orderId = req.params.id;
        const [order] = await db
          .select()
          .from(orders)
          .where(and(eq(orders.id, orderId), eq(orders.storeId, store.id)))
          .limit(1);

        if (!order) {
          res.status(404).json({ error: 'Order not found' });
          return;
        }

        const cleanTags = mergeTags([], parsed.data.tags);
        const [updated] = await db
          .update(orders)
          .set({ tags: cleanTags })
          .where(eq(orders.id, order.id))
          .returning();

        await recordAuditLog({
          storeId: store.id,
          actorEmail: email || 'merchant',
          action: 'order.tags_updated',
          target: `#${order.externalOrderId}`,
          details: cleanTags.length ? cleanTags.join(', ') : 'Cleared all tags',
        });

        res.json({ order: updated });
      } catch (error) {
        console.error('Update order tags error:', error);
        res.status(500).json({ error: 'Failed to update order tags' });
      }
    },
  );

  // Protected Add to Blacklist
  const addBlacklistSchema = z.object({
    phone: z.string().trim().min(5).max(30),
    reason: z.string().trim().min(2).max(200),
  });

  app.post('/api/blacklist', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const { store } = await getOrCreateActiveStore(uid, email);

      const parsed = addBlacklistSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Valid phone number and reason required' });
        return;
      }

      const normalized = normalizePhone(parsed.data.phone);
      if (normalized.length < 7) {
        res.status(400).json({ error: 'Phone number must contain at least 7 digits' });
        return;
      }

      const [existing] = await db
        .select()
        .from(blacklist)
        .where(
          and(
            eq(blacklist.storeId, store.id),
            eq(blacklist.normalizedPhone, normalized),
          ),
        )
        .limit(1);

      if (existing) {
        const [updated] = await db
          .update(blacklist)
          .set({
            reason: parsed.data.reason,
            rtoCount: sql`${blacklist.rtoCount} + 1`,
          })
          .where(eq(blacklist.id, existing.id))
          .returning();

        await recordAuditLog({
          storeId: store.id,
          actorEmail: email || 'merchant',
          action: 'blacklist.updated',
          target: `+${normalized}`,
          details: parsed.data.reason,
        });

        res.status(200).json({ entry: updated });
        return;
      }

      const [created] = await db
        .insert(blacklist)
        .values({
          id: randomUUID(),
          storeId: store.id,
          normalizedPhone: normalized,
          reason: parsed.data.reason,
          rtoCount: 1,
        })
        .returning();

      await recordAuditLog({
        storeId: store.id,
        actorEmail: email || 'merchant',
        action: 'blacklist.added',
        target: `+${normalized}`,
        details: parsed.data.reason,
      });

      res.status(201).json({ entry: created });
    } catch (error) {
      console.error('Blacklist add error:', error);
      res.status(500).json({ error: 'Failed to add phone to blacklist' });
    }
  });

  // Protected Remove from Blacklist
  app.delete(
    '/api/blacklist/:id',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const uid = req.user!.uid;
        const email = req.user!.email ?? '';
        const { store } = await getOrCreateActiveStore(uid, email);

        const [deleted] = await db
          .delete(blacklist)
          .where(
            and(
              eq(blacklist.id, req.params.id),
              eq(blacklist.storeId, store.id),
            ),
          )
          .returning();

        if (deleted) {
          await recordAuditLog({
            storeId: store.id,
            actorEmail: email || 'merchant',
            action: 'blacklist.removed',
            target: `+${deleted.normalizedPhone}`,
            details: 'Unblocked phone number',
          });
        }

        res.json({ success: true });
      } catch (error) {
        console.error('Blacklist delete error:', error);
        res.status(500).json({ error: 'Failed to remove blacklist entry' });
      }
    },
  );

  // Protected Update Store Settings
  const settingsSchema = z.object({
    name: z.string().trim().min(1).max(120),
    currency: z.string().trim().min(1).max(10),
    defaultLanguage: z
      .enum(['en', 'ur', 'ar', 'hi', 'bn', 'tr', 'id', 'ms', 'fr', 'es'])
      .default('en'),
    autoApproveBelow: z.coerce.number().int().min(0).max(90),
    autoHoldAbove: z.coerce.number().int().min(10).max(100),
    highValueThreshold: z.coerce.number().int().min(1).max(50000000),
    avgRtoCost: z.coerce.number().int().min(1).max(1000000),
  });

  app.patch(
    '/api/store/settings',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const uid = req.user!.uid;
        const email = req.user!.email ?? '';
        const { store } = await getOrCreateActiveStore(uid, email);

        const parsed = settingsSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid settings parameters' });
          return;
        }

        const prevCurrency = store.currency.toUpperCase();
        const nextCurrency = parsed.data.currency.toUpperCase();
        const currencyChanged = prevCurrency !== nextCurrency;

        let nextHighValue = parsed.data.highValueThreshold;
        let nextAvgRto = parsed.data.avgRtoCost;

        if (
          currencyChanged &&
          nextHighValue === store.highValueThreshold &&
          nextAvgRto === store.avgRtoCost
        ) {
          const resolved = resolveCurrencyThresholds(
            store.highValueThreshold,
            store.avgRtoCost,
            prevCurrency,
            nextCurrency,
          );
          nextHighValue = resolved.highValueThreshold;
          nextAvgRto = resolved.avgRtoCost;
        }

        const autoApproveBelow = parsed.data.autoApproveBelow;
        const autoHoldAbove = Math.max(
          autoApproveBelow + 5,
          Math.min(100, parsed.data.autoHoldAbove),
        );

        let convertedCount = 0;

        const updated = await db.transaction(async (tx) => {
          const [updatedStore] = await tx
            .update(stores)
            .set({
              name: parsed.data.name,
              currency: nextCurrency,
              defaultLanguage: parsed.data.defaultLanguage,
              autoApproveBelow,
              autoHoldAbove,
              highValueThreshold: nextHighValue,
              avgRtoCost: nextAvgRto,
            })
            .where(eq(stores.id, store.id))
            .returning();

          if (currencyChanged) {
            const storeOrders = await tx
              .select({ id: orders.id, amount: orders.amount })
              .from(orders)
              .where(eq(orders.storeId, store.id));

            for (const o of storeOrders) {
              const convertedAmount = convertMoney(
                o.amount,
                prevCurrency,
                nextCurrency,
              );
              await tx
                .update(orders)
                .set({ amount: convertedAmount })
                .where(and(eq(orders.id, o.id), eq(orders.storeId, store.id)));
              convertedCount += 1;
            }
          }

          return updatedStore;
        });

        await recordAuditLog({
          storeId: store.id,
          actorEmail: email || 'merchant',
          action: 'store.settings_updated',
          target: updated.name,
          details: currencyChanged
            ? `Currency ${prevCurrency} -> ${nextCurrency} (converted ${convertedCount} orders), High-Value ${nextHighValue}, Avg RTO ${nextAvgRto}`
            : `Currency ${updated.currency}, Lang ${updated.defaultLanguage}, Approve < ${autoApproveBelow}, Hold >= ${autoHoldAbove}`,
        });

        res.json({ store: updated, convertedOrders: convertedCount });
      } catch (error) {
        console.error('Update store settings error:', error);
        res.status(500).json({ error: 'Failed to save store settings' });
      }
    },
  );

  // Protected Update Merchant User Profile (DP, Name, Title, Phone, Bio)
  const profileSchema = z.object({
    name: z.string().trim().min(1).max(100),
    avatarUrl: z
      .string()
      .trim()
      .refine(isSafeImageSource, {
        message: 'Avatar must be an https URL or PNG/JPEG/WebP image upload',
      }),
    jobTitle: z.string().trim().max(100).default(''),
    phone: z.string().trim().max(32).default(''),
    bio: z.string().trim().max(400).default(''),
  });

  app.patch('/api/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const { user: currentUser, store } = await getOrCreateActiveStore(
        uid,
        email,
      );

      const parsed = profileSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error:
            parsed.error.issues[0]?.message ||
            'Please check your profile fields and image format.',
        });
        return;
      }

      const [updated] = await db
        .update(users)
        .set({
          name: parsed.data.name,
          avatarUrl: parsed.data.avatarUrl,
          jobTitle: parsed.data.jobTitle,
          phone: parsed.data.phone,
          bio: parsed.data.bio,
        })
        .where(eq(users.id, currentUser.id))
        .returning();

      await recordAuditLog({
        storeId: store.id,
        actorEmail: email || 'merchant',
        action: 'profile.updated',
        target: updated.name,
        details: updated.jobTitle
          ? `Updated profile (${updated.jobTitle})`
          : 'Updated merchant profile',
      });

      res.json({ profile: updated });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ error: 'Failed to update merchant profile' });
    }
  });

  // Protected Update Store Branding (Logo, Store Name, Tagline, About, Support Contact, Accent Color)
  const storeBrandingSchema = z.object({
    name: z.string().trim().min(1).max(120),
    logoUrl: z
      .string()
      .trim()
      .refine(isSafeImageSource, {
        message: 'Logo must be an https URL or PNG/JPEG/WebP image upload',
      }),
    tagline: z.string().trim().max(140).default(''),
    about: z.string().trim().max(800).default(''),
    supportPhone: z.string().trim().max(32).default(''),
    supportEmail: z
      .string()
      .trim()
      .max(120)
      .refine((v) => !v || z.string().email().safeParse(v).success, {
        message: 'Enter a valid support email address',
      })
      .default(''),
    websiteUrl: z
      .string()
      .trim()
      .refine(isSafeWebsiteUrl, {
        message: 'Website URL must start with https:// or http://',
      })
      .default(''),
    brandColor: z
      .string()
      .trim()
      .refine(isValidHexColor, { message: 'Brand color must be a valid hex code' })
      .default('#0F172A'),
  });

  app.patch(
    '/api/store/branding',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const uid = req.user!.uid;
        const email = req.user!.email ?? '';
        const { store } = await getOrCreateActiveStore(uid, email);

        const parsed = storeBrandingSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error:
              parsed.error.issues[0]?.message ||
              'Please check your store branding fields.',
          });
          return;
        }

        const [updated] = await db
          .update(stores)
          .set({
            name: parsed.data.name,
            logoUrl: parsed.data.logoUrl,
            tagline: parsed.data.tagline,
            about: parsed.data.about,
            supportPhone: parsed.data.supportPhone,
            supportEmail: parsed.data.supportEmail,
            websiteUrl: parsed.data.websiteUrl,
            brandColor: parsed.data.brandColor.toUpperCase(),
          })
          .where(eq(stores.id, store.id))
          .returning();

        await recordAuditLog({
          storeId: store.id,
          actorEmail: email || 'merchant',
          action: 'store.branding_updated',
          target: updated.name,
          details: `Updated store branding (${updated.brandColor})`,
        });

        res.json({ store: updated });
      } catch (error) {
        console.error('Update store branding error:', error);
        res.status(500).json({ error: 'Failed to save store branding' });
      }
    },
  );

  // Protected Switch SaaS Subscription Plan
  const planSchema = z.object({
    plan: z.enum(['free', 'growth', 'scale']),
  });

  app.post('/api/store/plan', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const { store } = await getOrCreateActiveStore(uid, email);

      const parsed = planSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid subscription plan' });
        return;
      }

      const targetPlan = SAAS_PLANS[parsed.data.plan as PlanId];
      const [updated] = await db
        .update(stores)
        .set({
          plan: targetPlan.id,
          monthlyOrderQuota: targetPlan.monthlyOrderQuota,
        })
        .where(eq(stores.id, store.id))
        .returning();

      await recordAuditLog({
        storeId: store.id,
        actorEmail: email || 'merchant',
        action: 'store.plan_updated',
        target: targetPlan.name,
        details: `Monthly quota set to ${targetPlan.monthlyOrderQuota.toLocaleString()} orders/mo`,
      });

      res.json({ store: updated });
    } catch (error) {
      console.error('Update plan error:', error);
      res.status(500).json({ error: 'Failed to update subscription plan' });
    }
  });

  // Protected Rotate Webhook Secret
  app.post(
    '/api/store/rotate-secret',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const uid = req.user!.uid;
        const email = req.user!.email ?? '';
        const { store } = await getOrCreateActiveStore(uid, email);

        const [updated] = await db
          .update(stores)
          .set({ webhookSecret: `whsec_${randomBytes(20).toString('hex')}` })
          .where(eq(stores.id, store.id))
          .returning();

        await recordAuditLog({
          storeId: store.id,
          actorEmail: email || 'merchant',
          action: 'store.secret_rotated',
          target: updated.name,
          details: 'Rotated webhook secret key',
        });

        res.json({ store: updated });
      } catch (error) {
        console.error('Rotate secret error:', error);
        res.status(500).json({ error: 'Failed to rotate webhook secret' });
      }
    },
  );

  // Protected Courier CSV Export (only approved & buyer-confirmed orders, optional ?tag= filter)
  app.get('/api/export', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const { store } = await getOrCreateActiveStore(uid, email);
      const tagFilter =
        typeof req.query['tag'] === 'string' ? req.query['tag'].trim() : '';

      const readyOrders = await db
        .select()
        .from(orders)
        .where(
          and(
            eq(orders.storeId, store.id),
            inArray(orders.status, ['approved', 'confirmed']),
          ),
        )
        .orderBy(desc(orders.createdAt));

      const filteredOrders = tagFilter
        ? readyOrders.filter((o) => (o.tags ?? []).includes(tagFilter))
        : readyOrders;

      const headerRow = [
        'ExternalOrderID',
        'CustomerName',
        'Phone',
        'City',
        'ShippingAddress',
        'CODAmount',
        'Items',
        'Status',
        'RiskScore',
        'Tags',
      ].join(',');

      const rows = filteredOrders.map((o) =>
        [
          csvEscape(o.externalOrderId),
          csvEscape(o.customerName),
          csvEscape(o.customerPhone),
          csvEscape(o.city),
          csvEscape(o.shippingAddress),
          csvEscape(o.amount),
          csvEscape(o.itemsCount),
          csvEscape(o.status),
          csvEscape(o.riskScore),
          csvEscape((o.tags ?? []).join(' | ')),
        ].join(','),
      );

      const csv = [headerRow, ...rows].join('\n');

      await recordAuditLog({
        storeId: store.id,
        actorEmail: email || 'merchant',
        action: 'orders.exported_csv',
        target: `${filteredOrders.length} orders`,
        details: tagFilter ? `Filtered by tag: ${tagFilter}` : 'All ready orders',
      });

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="shieldcod-verified-orders.csv"',
      );
      res.status(200).send(csv);
    } catch (error) {
      console.error('CSV export error:', error);
      res.status(500).json({ error: 'Failed to export courier CSV' });
    }
  });

  return app;
}

async function startServer() {
  const app = createApiApp();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`ShieldCOD server listening on http://0.0.0.0:${port}`);
  });
}

if (!process.env['VERCEL']) {
  startServer().catch((err) => {
    console.error('Fatal server startup error:', err);
    process.exit(1);
  });
}
