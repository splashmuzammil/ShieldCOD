import { randomBytes, randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { stores, users } from '../db/schema.ts';

export async function getOrCreateUser(uid: string, email: string, name?: string) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        name: name || email.split('@')[0] || 'Merchant',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Failed to load merchant profile.', { cause: error });
  }
}

export async function getOrCreateActiveStore(
  uid: string,
  email: string,
  name?: string,
) {
  try {
    const userRow = await getOrCreateUser(uid, email, name);

    const existing = await db
      .select()
      .from(stores)
      .where(eq(stores.userId, userRow.id))
      .limit(1);

    if (existing.length > 0) {
      return { user: userRow, store: existing[0] };
    }

    const displayBase = userRow.name || email.split('@')[0] || 'My COD';
    const newStore = {
      id: randomUUID(),
      userId: userRow.id,
      name: `${displayBase}'s Store`,
      platform: 'custom',
      currency: 'PKR',
      defaultLanguage: 'en',
      webhookSecret: `whsec_${randomBytes(20).toString('hex')}`,
      autoApproveBelow: 30,
      autoHoldAbove: 70,
      highValueThreshold: 15000,
      avgRtoCost: 350,
    };

    const [created] = await db.insert(stores).values(newStore).returning();
    return { user: userRow, store: created };
  } catch (error) {
    console.error('Failed to get or create active store:', error);
    throw new Error('Failed to load store workspace.', { cause: error });
  }
}
