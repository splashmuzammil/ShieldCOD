import { relations } from 'drizzle-orm';
import {
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface RiskReason {
  code: string;
  label: string;
  points: number;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').default('').notNull(),
  avatarUrl: text('avatar_url').default('').notNull(),
  jobTitle: text('job_title').default('').notNull(),
  phone: text('phone').default('').notNull(),
  bio: text('bio').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const stores = pgTable('stores', {
  id: text('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  logoUrl: text('logo_url').default('').notNull(),
  tagline: text('tagline').default('').notNull(),
  about: text('about').default('').notNull(),
  supportPhone: text('support_phone').default('').notNull(),
  supportEmail: text('support_email').default('').notNull(),
  websiteUrl: text('website_url').default('').notNull(),
  brandColor: text('brand_color').default('#0F172A').notNull(),
  platform: text('platform').default('custom').notNull(),
  currency: text('currency').default('PKR').notNull(),
  defaultLanguage: text('default_language').default('en').notNull(),
  webhookSecret: text('webhook_secret').notNull().unique(),
  autoApproveBelow: integer('auto_approve_below').default(30).notNull(),
  autoHoldAbove: integer('auto_hold_above').default(70).notNull(),
  highValueThreshold: integer('high_value_threshold').default(15000).notNull(),
  avgRtoCost: integer('avg_rto_cost').default(350).notNull(),
  plan: text('plan').default('free').notNull(), // 'free' | 'growth' | 'scale'
  monthlyOrderQuota: integer('monthly_order_quota').default(100).notNull(),
  billingCycleStart: timestamp('billing_cycle_start').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  storeId: text('store_id')
    .references(() => stores.id, { onDelete: 'cascade' })
    .notNull(),
  externalOrderId: text('external_order_id').notNull(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  normalizedPhone: text('normalized_phone').notNull(),
  shippingAddress: text('shipping_address').notNull(),
  city: text('city').default('').notNull(),
  amount: integer('amount').notNull(),
  itemsCount: integer('items_count').default(1).notNull(),
  riskScore: integer('risk_score').notNull(),
  riskLevel: text('risk_level').notNull(), // 'low' | 'medium' | 'high'
  riskReasons: jsonb('risk_reasons').$type<RiskReason[]>().notNull(),
  tags: jsonb('tags').$type<string[]>().default([]).notNull(),
  status: text('status').notNull(), // 'approved' | 'pending_verification' | 'confirmed' | 'flagged' | 'cancelled' | 'rto'
  verificationToken: text('verification_token').notNull().unique(),
  otpCode: text('otp_code').notNull(),
  verifiedAt: timestamp('verified_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const blacklist = pgTable('blacklist', {
  id: text('id').primaryKey(),
  storeId: text('store_id')
    .references(() => stores.id, { onDelete: 'cascade' })
    .notNull(),
  normalizedPhone: text('normalized_phone').notNull(),
  reason: text('reason').notNull(),
  rtoCount: integer('rto_count').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const messageLogs = pgTable('message_logs', {
  id: text('id').primaryKey(),
  orderId: text('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  channel: text('channel').notNull(),
  recipient: text('recipient').notNull(),
  body: text('body').notNull(),
  status: text('status').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: text('id').primaryKey(),
  storeId: text('store_id')
    .references(() => stores.id, { onDelete: 'cascade' })
    .notNull(),
  actorEmail: text('actor_email').notNull(),
  action: text('action').notNull(),
  target: text('target').notNull(),
  details: text('details').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  stores: many(stores),
}));

export const storesRelations = relations(stores, ({ one, many }) => ({
  owner: one(users, {
    fields: [stores.userId],
    references: [users.id],
  }),
  orders: many(orders),
  blacklistEntries: many(blacklist),
  auditLogs: many(auditLogs),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  store: one(stores, {
    fields: [orders.storeId],
    references: [stores.id],
  }),
  messages: many(messageLogs),
}));

export const blacklistRelations = relations(blacklist, ({ one }) => ({
  store: one(stores, {
    fields: [blacklist.storeId],
    references: [stores.id],
  }),
}));

export const messageLogsRelations = relations(messageLogs, ({ one }) => ({
  order: one(orders, {
    fields: [messageLogs.orderId],
    references: [orders.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  store: one(stores, {
    fields: [auditLogs.storeId],
    references: [stores.id],
  }),
}));
