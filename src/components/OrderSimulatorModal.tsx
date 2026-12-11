import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { getCurrencyMeta } from '../lib/currencies.ts';
import { authFetch } from '../lib/firebase.ts';
import { playAlert, playError, playSuccess, playTap } from '../lib/sound.ts';

interface OrderSimulatorModalProps {
  open: boolean;
  currency: string;
  onClose: () => void;
  onCreated: () => Promise<void>;
}

function randomOrderId() {
  return `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
}

function getScaledPresetAmounts(currency: string) {
  const meta = getCurrencyMeta(currency);
  return {
    standard: Math.max(1, Math.round(meta.recommendedHighValue * 0.3)),
    good: Math.max(1, Math.round(meta.recommendedHighValue * 0.22)),
    highvalue: Math.max(1, Math.round(meta.recommendedHighValue * 1.45)),
    suspicious: Math.max(1, Math.round(meta.recommendedHighValue * 1.25)),
  };
}

export function OrderSimulatorModal({
  open,
  currency,
  onClose,
  onCreated,
}: OrderSimulatorModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState(() => ({
    externalOrderId: randomOrderId(),
    customerName: 'Zainab Tariq',
    customerPhone: '03001234567',
    shippingAddress: 'House 14-B, Street 6, DHA Phase 5',
    city: 'Lahore',
    amount: String(getScaledPresetAmounts(currency).standard),
    itemsCount: '2',
  }));

  useEffect(() => {
    if (open) {
      setForm((prev) => ({
        ...prev,
        amount: String(getScaledPresetAmounts(currency).standard),
      }));
    }
  }, [currency, open]);

  function applyPreset(type: 'good' | 'highvalue' | 'suspicious') {
    playTap();
    const id = randomOrderId();
    const scaled = getScaledPresetAmounts(currency);
    setError('');
    if (type === 'good') {
      setForm({
        externalOrderId: id,
        customerName: 'Ayesha Malik',
        customerPhone: '03214455667',
        shippingAddress: 'Flat 402, Emerald Tower, Block 5 Clifton',
        city: 'Karachi',
        amount: String(scaled.good),
        itemsCount: '1',
      });
    } else if (type === 'highvalue') {
      setForm({
        externalOrderId: id,
        customerName: 'Bilal Ahmed',
        customerPhone: '03339988776',
        shippingAddress: 'Near Main Chowk Gulberg',
        city: 'Lahore',
        amount: String(scaled.highvalue),
        itemsCount: '3',
      });
    } else {
      setForm({
        externalOrderId: id,
        customerName: 'Test User',
        customerPhone: '03000000000',
        shippingAddress: 'asdfghjkl',
        city: '',
        amount: String(scaled.suspicious),
        itemsCount: '6',
      });
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authFetch('/api/orders/simulate', {
        method: 'POST',
        body: JSON.stringify({
          externalOrderId: form.externalOrderId,
          customerName: form.customerName,
          customerPhone: form.customerPhone,
          shippingAddress: form.shippingAddress,
          city: form.city,
          amount: Number(form.amount),
          itemsCount: Number(form.itemsCount),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        playError();
        setError(data.error || 'Failed to simulate order');
        setLoading(false);
        return;
      }
      if (data.risk?.level === 'low' || data.order?.riskLevel === 'low') {
        playSuccess();
      } else {
        playAlert();
      }
      await onCreated();
      setForm((prev) => ({ ...prev, externalOrderId: randomOrderId() }));
      onClose();
    } catch (err) {
      playError();
      setError(err instanceof Error ? err.message : 'Simulation failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="simulator-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sim-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="sim-modal-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              Simulate Incoming COD Checkout
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Test the live risk engine and verification link flow without
              connecting Shopify yet.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playTap();
              onClose();
            }}
            aria-label="Close simulator"
            className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => applyPreset('good')}
            className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap transition-all hover:bg-slate-100 active:scale-[0.98]"
          >
            Preset: Genuine Buyer
          </button>
          <button
            type="button"
            onClick={() => applyPreset('highvalue')}
            className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap transition-all hover:bg-slate-100 active:scale-[0.98]"
          >
            Preset: High-Value / Vague Addr
          </button>
          <button
            type="button"
            onClick={() => applyPreset('suspicious')}
            className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap transition-all hover:bg-slate-100 active:scale-[0.98]"
          >
            Preset: Fake Prank Order
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="sim-order-id"
                className="block text-xs font-medium text-slate-700"
              >
                Order #
              </label>
              <input
                id="sim-order-id"
                value={form.externalOrderId}
                onChange={(e) =>
                  setForm({ ...form, externalOrderId: e.target.value })
                }
                required
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="sim-customer-name"
                className="block text-xs font-medium text-slate-700"
              >
                Customer Name
              </label>
              <input
                id="sim-customer-name"
                value={form.customerName}
                onChange={(e) =>
                  setForm({ ...form, customerName: e.target.value })
                }
                required
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="sim-phone"
                className="block text-xs font-medium text-slate-700"
              >
                Phone Number
              </label>
              <input
                id="sim-phone"
                value={form.customerPhone}
                onChange={(e) =>
                  setForm({ ...form, customerPhone: e.target.value })
                }
                required
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="sim-city"
                className="block text-xs font-medium text-slate-700"
              >
                City
              </label>
              <input
                id="sim-city"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="sim-address"
              className="block text-xs font-medium text-slate-700"
            >
              Shipping Address
            </label>
            <input
              id="sim-address"
              value={form.shippingAddress}
              onChange={(e) =>
                setForm({ ...form, shippingAddress: e.target.value })
              }
              required
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="sim-amount"
                className="block text-xs font-medium text-slate-700"
              >
                COD Amount ({currency})
              </label>
              <input
                id="sim-amount"
                type="number"
                min={1}
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                required
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="sim-items"
                className="block text-xs font-medium text-slate-700"
              >
                Items Count
              </label>
              <input
                id="sim-items"
                type="number"
                min={1}
                value={form.itemsCount}
                onChange={(e) =>
                  setForm({ ...form, itemsCount: e.target.value })
                }
                required
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                playTap();
                onClose();
              }}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98] disabled:opacity-60"
            >
              {loading ? 'Scoring Order...' : 'Run Risk Engine & Create Order'}
            </button>
          </div>
        </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
