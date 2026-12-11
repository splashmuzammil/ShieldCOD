import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { and, eq, gte, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.ts';
import { blacklist, messageLogs, orders, stores } from '../db/schema.ts';
import { formatMoney } from './currencies.ts';
import { formatVerificationWhatsAppPrompt } from './i18n.ts';
import { evaluateOrderRisk, normalizePhone } from './risk-engine.ts';

export class QuotaExceededError extends Error {
  quota: number;
  used: number;
  plan: string;

  constructor(used: number, quota: number, plan: string) {
    super(
      `Monthly scored order quota reached (${used}/${quota} on ${plan} plan). Upgrade your plan in Billing & Usage to continue scoring orders.`,
    );
    this.name = 'QuotaExceededError';
    this.used = used;
    this.quota = quota;
    this.plan = plan;
  }
}

export const orderPayloadSchema = z.object({
  externalOrderId: z.string().trim().min(1).max(64),
  customerName: z.string().trim().min(1).max(120),
  customerPhone: z.string().trim().min(5).max(30),
  shippingAddress: z.string().trim().min(1).max(500),
  city: z.string().trim().max(100).default(''),
  amount: z.coerce.number().int().min(1).max(10000000),
  itemsCount: z.coerce.number().int().min(1).max(1000).default(1),
});

export type OrderPayload = z.infer<typeof orderPayloadSchema>;

export async function getStoreCycleOrderUsage(
  store: typeof stores.$inferSelect,
): Promise<number> {
  const cycleStart =
    store.billingCycleStart ?? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [usageRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(orders)
    .where(
      and(eq(orders.storeId, store.id), gte(orders.createdAt, cycleStart)),
    );
  return usageRow?.count ?? 0;
}

export async function ingestOrderForStore(
  store: typeof stores.$inferSelect,
  payload: OrderPayload,
  appBaseUrl?: string,
) {
  const usedThisCycle = await getStoreCycleOrderUsage(store);
  if (usedThisCycle >= store.monthlyOrderQuota) {
    throw new QuotaExceededError(
      usedThisCycle,
      store.monthlyOrderQuota,
      store.plan,
    );
  }

  try {
    const normalizedPhone = normalizePhone(payload.customerPhone);
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [blacklistedEntry] = await db
      .select()
      .from(blacklist)
      .where(
        and(
          eq(blacklist.storeId, store.id),
          eq(blacklist.normalizedPhone, normalizedPhone),
        ),
      )
      .limit(1);

    const [velocityRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(
        and(
          eq(orders.storeId, store.id),
          eq(orders.normalizedPhone, normalizedPhone),
          gte(orders.createdAt, since24h),
        ),
      );

    const [trustedRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(
        and(
          eq(orders.storeId, store.id),
          eq(orders.normalizedPhone, normalizedPhone),
          inArray(orders.status, ['approved', 'confirmed']),
        ),
      );

    const risk = evaluateOrderRisk({
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      shippingAddress: payload.shippingAddress,
      city: payload.city,
      amount: payload.amount,
      itemsCount: payload.itemsCount,
      isBlacklisted: Boolean(blacklistedEntry),
      blacklistRtoCount: blacklistedEntry?.rtoCount ?? 0,
      recentOrdersCount24h: velocityRow?.count ?? 0,
      previousConfirmedCount: trustedRow?.count ?? 0,
      highValueThreshold: store.highValueThreshold,
      autoApproveBelow: store.autoApproveBelow,
      autoHoldAbove: store.autoHoldAbove,
    });

    const verificationToken = randomBytes(16).toString('hex');
    const otpCode = String(randomInt(1000, 9999));

    const [createdOrder] = await db
      .insert(orders)
      .values({
        id: randomUUID(),
        storeId: store.id,
        externalOrderId: payload.externalOrderId,
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        normalizedPhone,
        shippingAddress: payload.shippingAddress,
        city: payload.city,
        amount: payload.amount,
        itemsCount: payload.itemsCount,
        riskScore: risk.score,
        riskLevel: risk.level,
        riskReasons: risk.reasons,
        tags: risk.autoTags,
        status: risk.recommendedStatus,
        verificationToken,
        otpCode,
      })
      .returning();

    if (risk.recommendedStatus !== 'approved') {
      const origin =
        appBaseUrl || process.env['APP_URL'] || 'http://localhost:3000';
      const verifyUrl = `${origin.replace(/\/$/, '')}/verify/${verificationToken}`;
      const body = formatVerificationWhatsAppPrompt({
        language: store.defaultLanguage,
        customerName: payload.customerName,
        externalOrderId: payload.externalOrderId,
        formattedAmount: formatMoney(payload.amount, store.currency),
        storeName: store.name,
        verifyUrl,
        otpCode,
      });

      await db.insert(messageLogs).values({
        id: randomUUID(),
        orderId: createdOrder.id,
        channel: 'whatsapp_sandbox',
        recipient: normalizedPhone,
        body,
        status: 'sent',
      });
    }

    return { order: createdOrder, risk };
  } catch (error) {
    if (error instanceof QuotaExceededError) {
      throw error;
    }
    console.error('Order ingestion failed:', error);
    throw new Error('Failed to ingest and score COD order.', { cause: error });
  }
}
