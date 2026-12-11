import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Globe,
  Phone,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { formatMoney } from '../lib/currencies.ts';
import {
  getLanguageDir,
  getTranslations,
  normalizeLanguage,
  SUPPORTED_LANGUAGES,
  type LanguageCode,
} from '../lib/i18n.ts';
import {
  isSoundEnabled,
  playAlert,
  playError,
  playSuccess,
  playTap,
  setSoundEnabled,
} from '../lib/sound.ts';
import {
  isSafeImageSource,
  isSafeWebsiteUrl,
  normalizeBrandColor,
} from '../lib/validators.ts';
import type { VerifyOrderPayload } from '../types/shieldcod.ts';
import { ShieldCodLogo } from './ShieldCodLogo.tsx';

interface CustomerVerifyPortalProps {
  token: string;
  onNavigate: (path: string) => void;
}

export function CustomerVerifyPortal({
  token,
  onNavigate,
}: CustomerVerifyPortalProps) {
  const [payload, setPayload] = useState<VerifyOrderPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState('');
  const [language, setLanguage] = useState<LanguageCode>('en');

  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [logoBroken, setLogoBroken] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());

  function handleToggleSound() {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
  }

  const loadVerification = useCallback(async () => {
    setLoading(true);
    setNotFoundError('');
    try {
      const res = await fetch(`/api/verify/${encodeURIComponent(token)}`);
      const data = await res.json();
      if (!res.ok) {
        setNotFoundError(data.error || 'Verification link is invalid or expired.');
        return;
      }
      const typed = data as VerifyOrderPayload;
      setPayload(typed);
      setShippingAddress(typed.order.shippingAddress);
      setCity(typed.order.city);
      setLanguage(normalizeLanguage(typed.defaultLanguage));
    } catch {
      setNotFoundError('Could not load order verification details.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadVerification();
  }, [loadVerification]);

  async function submitDecision(decision: 'confirm' | 'cancel') {
    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await fetch(`/api/verify/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          otp,
          shippingAddress,
          city,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        playError();
        setSubmitError(data.error || 'Verification failed.');
        setSubmitting(false);
        return;
      }
      if (decision === 'confirm') {
        playSuccess();
      } else {
        playAlert();
      }
      await loadVerification();
    } catch {
      playError();
      setSubmitError('Network error submitting your confirmation.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleConfirmSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    submitDecision('confirm');
  }

  const t = getTranslations(language);
  const dir = getLanguageDir(language);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-8">
          <div className="h-6 w-48 animate-pulse rounded bg-slate-200" />
          <div className="mt-4 h-24 animate-pulse rounded bg-slate-100" />
          <div className="mt-4 h-10 animate-pulse rounded bg-slate-100" />
        </div>
      </div>
    );
  }

  if (notFoundError || !payload) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center">
          <XCircle className="mx-auto h-10 w-10 text-red-600" />
          <h1 className="font-display mt-3 text-xl font-bold text-slate-900">
            Link Not Found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {notFoundError || 'This verification link is invalid or expired.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Return Home
          </button>
        </div>
      </div>
    );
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
  } = payload;
  const accentColor = normalizeBrandColor(storeBrandColor);
  const hasCustomLogo =
    Boolean(storeLogoUrl) && isSafeImageSource(storeLogoUrl) && !logoBroken;
  const hasSafeWebsite =
    Boolean(storeWebsiteUrl) && isSafeWebsiteUrl(storeWebsiteUrl);
  const isFinalized =
    order.status === 'confirmed' ||
    order.status === 'approved' ||
    order.status === 'cancelled';

  return (
    <div
      dir={dir}
      className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10"
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              playTap();
              onNavigate('/dashboard/orders');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.navOrders}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
              className="rounded border border-slate-200 bg-slate-50 p-1.5 text-slate-600 transition-all hover:bg-slate-100 active:scale-[0.96]"
            >
              {soundOn ? (
                <Volume2 className="h-3.5 w-3.5 text-emerald-700" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-slate-400" />
              )}
            </button>
            <Globe className="h-3.5 w-3.5 text-slate-400" />
            <select
              aria-label="Customer verification language"
              value={language}
              onChange={(e) => {
                playTap();
                setLanguage(e.target.value as LanguageCode);
              }}
              className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            {hasCustomLogo ? (
              <img
                src={storeLogoUrl}
                alt={storeName}
                referrerPolicy="no-referrer"
                onError={() => setLogoBroken(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <ShieldCodLogo size="lg" />
            )}
          </div>
          <h1 className="font-display mt-3 text-xl font-bold text-slate-900">
            {storeName} — {t.verifyHeading}
          </h1>
          {storeTagline && (
            <p className="mt-0.5 text-xs font-medium text-slate-500">
              {storeTagline}
            </p>
          )}
          <p className="mt-1.5 text-sm text-slate-600">
            #{order.externalOrderId} · {t.verifyCodLabel}:{' '}
            <strong className="font-mono tabular-nums text-slate-900">
              {formatMoney(order.amount, currency)}
            </strong>
          </p>
          {storeAbout && (
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-500">
              {storeAbout}
            </p>
          )}
        </div>

        <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          <div className="flex justify-between py-0.5">
            <span className="text-slate-500">{t.verifyCustomerLabel}</span>
            <span className="font-medium text-slate-900">
              {order.customerName}
            </span>
          </div>
          <div className="flex justify-between py-0.5">
            <span className="text-slate-500">{t.verifyPhoneLabel}</span>
            <span className="font-mono tabular-nums text-slate-900">
              {order.customerPhone}
            </span>
          </div>
          <div className="flex justify-between py-0.5">
            <span className="text-slate-500">{t.verifyItemsLabel}</span>
            <span className="tabular-nums text-slate-900">
              {order.itemsCount}
            </span>
          </div>
        </div>

        {isFinalized ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 flex flex-col items-center rounded-xl border border-slate-200 p-6 text-center"
          >
            {order.status === 'cancelled' ? (
              <>
                <motion.div
                  initial={{ scale: 0.75, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                >
                  <XCircle className="h-10 w-10 text-red-600" />
                </motion.div>
                <h2 className="font-display mt-3 text-lg font-bold text-slate-900">
                  {t.verifyCancelledTitle}
                </h2>
              </>
            ) : (
              <>
                <motion.div
                  initial={{ scale: 0.75, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                >
                  <CheckCircle2 className="h-10 w-10 text-emerald-600" />
                </motion.div>
                <h2 className="font-display mt-3 text-lg font-bold text-slate-900">
                  {t.verifyConfirmedTitle}
                </h2>
              </>
            )}
          </motion.div>
        ) : (
          <form onSubmit={handleConfirmSubmit} className="mt-5 space-y-4">
            {submitError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {submitError}
              </div>
            )}

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <strong>{t.verifySandboxNote}:</strong>{' '}
              <span className="font-mono font-bold">{order.demoOtp}</span>
            </div>

            <div>
              <label
                htmlFor="verify-address"
                className="block text-xs font-medium text-slate-700"
              >
                {t.verifyAddressLabel}
              </label>
              <input
                id="verify-address"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="verify-city"
                  className="block text-xs font-medium text-slate-700"
                >
                  {t.verifyCityLabel}
                </label>
                <input
                  id="verify-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="verify-otp"
                  className="block text-xs font-medium text-slate-700"
                >
                  {t.verifyOtpLabel}
                </label>
                <input
                  id="verify-otp"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="4821"
                  maxLength={4}
                  required
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2 sm:flex-row">
              <button
                type="submit"
                disabled={submitting}
                style={{ backgroundColor: accentColor }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {submitting ? '...' : t.verifyConfirmBtn}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitDecision('cancel')}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition-all hover:bg-red-50 active:scale-[0.98] disabled:opacity-60"
              >
                <XCircle className="h-4 w-4" />
                {t.verifyCancelBtn}
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-3">
            {storeSupportPhone && (
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Phone className="h-3 w-3" />
                {storeSupportPhone}
              </span>
            )}
            {hasSafeWebsite && (
              <a
                href={storeWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-slate-700 hover:underline"
              >
                <ExternalLink className="h-3 w-3" />
                Store Website
              </a>
            )}
          </div>
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <ShieldCodLogo size="sm" />
            <span>ShieldCOD</span>
          </span>
        </div>
      </motion.div>
    </div>
  );
}
