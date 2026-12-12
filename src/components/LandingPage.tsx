import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  Globe,
  PackageCheck,
  Play,
  ShieldCheck,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { SUPPORTED_CURRENCIES } from '../lib/currencies.ts';
import {
  getLanguageDir,
  getTranslations,
  SUPPORTED_LANGUAGES,
  type LanguageCode,
} from '../lib/i18n.ts';
import { isSoundEnabled, playTap, setSoundEnabled } from '../lib/sound.ts';
import { AnimatedNumber } from './AnimatedNumber.tsx';
import {
  PromoVideoSection,
  type PromoVideoHandle,
} from './PromoVideoSection.tsx';
import { ShieldCodLogo } from './ShieldCodLogo.tsx';

interface LandingPageProps {
  isAuthenticated: boolean;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  onNavigate: (path: string) => void;
}

export function LandingPage({
  isAuthenticated,
  language,
  onLanguageChange,
  onNavigate,
}: LandingPageProps) {
  const promoRef = useRef<PromoVideoHandle>(null);
  const [imgError, setImgError] = useState(false);
  const [previewCurrency, setPreviewCurrency] = useState('PKR');
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const t = getTranslations(language);
  const dir = getLanguageDir(language);

  const selectedCurr =
    SUPPORTED_CURRENCIES.find((c) => c.code === previewCurrency) ??
    SUPPORTED_CURRENCIES[0];

  function handleToggleSound() {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
  }

  return (
    <div dir={dir} className="min-h-screen bg-white text-slate-900">
      {/* Top Bar Contract: [Brand] — [4 nav links] — [1 primary CTA] */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center whitespace-nowrap shrink-0"
          >
            <ShieldCodLogo size="sm" showWordmark />
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a
              href="#risk-engine"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 hover:underline underline-offset-4"
            >
              {t.navRiskEngine}
            </a>
            <a
              href="#verification"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 hover:underline underline-offset-4"
            >
              {t.navVerification}
            </a>
            <a
              href="#workflow"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 hover:underline underline-offset-4"
            >
              {t.navDispatch}
            </a>
            <a
              href="#webhooks"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 hover:underline underline-offset-4"
            >
              {t.navWebhooks}
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                playTap();
                onNavigate(isAuthenticated ? '/dashboard' : '/login');
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-all hover:bg-slate-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              {isAuthenticated ? t.openDashboard : t.signIn}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Asymmetric Hero Split */}
        <section className="mx-auto max-w-6xl px-6 py-14 lg:py-20">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col justify-center lg:col-span-6"
            >
              <p className="text-xs font-semibold tracking-wide text-emerald-700">
                {t.heroKicker}
              </p>
              <h1
                className="font-display mt-3 font-bold tracking-tight text-slate-900 text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', lineHeight: 1.08 }}
              >
                {t.heroTitle}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
                {t.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onNavigate(isAuthenticated ? '/dashboard' : '/login');
                  }}
                  className="group inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-all hover:bg-slate-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                  {isAuthenticated ? t.openDashboard : t.heroPrimaryCta}
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    promoRef.current?.scrollAndPlay();
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 whitespace-nowrap shrink-0 transition-all hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]"
                >
                  <Play className="h-3.5 w-3.5 fill-slate-800 text-slate-800" />
                  <span>Watch 65s Demo</span>
                </button>
              </div>

              {/* Interactive Language, Currency & Sound Preview Toolbar */}
              <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-slate-500" />
                  <select
                    aria-label="Select interface language"
                    value={language}
                    onChange={(e) => {
                      playTap();
                      onLanguageChange(e.target.value as LanguageCode);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:border-slate-300 focus:border-slate-900 focus:outline-none"
                  >
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.nativeLabel} ({lang.label})
                      </option>
                    ))}
                  </select>
                </div>

                <select
                  aria-label="Preview COD currency"
                  value={previewCurrency}
                  onChange={(e) => {
                    playTap();
                    setPreviewCurrency(e.target.value);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-medium text-slate-800 transition-colors hover:border-slate-300 focus:border-slate-900 focus:outline-none"
                >
                  {SUPPORTED_CURRENCIES.map((curr) => (
                    <option key={curr.code} value={curr.code}>
                      {curr.code} ({curr.symbol}) · {curr.region}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleToggleSound}
                  aria-label={soundOn ? 'Mute UI sounds' : 'Enable UI sounds'}
                  title={soundOn ? 'Sound effects on' : 'Sound effects muted'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.97]"
                >
                  {soundOn ? (
                    <Volume2 className="h-3.5 w-3.5 text-emerald-700" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  <span>{soundOn ? 'Sound On' : 'Muted'}</span>
                </button>

                <span className="font-mono text-xs text-slate-600 tabular-nums">
                  Avg RTO: {selectedCurr.symbol}{' '}
                  <AnimatedNumber value={selectedCurr.recommendedAvgRtoCost} /> ·
                  High-value limit: {selectedCurr.symbol}{' '}
                  <AnimatedNumber value={selectedCurr.recommendedHighValue} /> · 10
                  stopped = {selectedCurr.symbol}{' '}
                  <AnimatedNumber value={selectedCurr.recommendedAvgRtoCost * 10} />{' '}
                  saved
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.28, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="h-full min-h-[300px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                {!imgError ? (
                  <img
                    src="/src/assets/images/hero_cod_logistics_1797021155925.jpg"
                    alt="E-commerce fulfillment studio with packed parcels and barcode verification scanner"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
                  />
                ) : (
                  <div className="flex h-full min-h-[300px] flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 p-8 text-center">
                    <PackageCheck className="h-10 w-10 text-slate-700" />
                    <p className="mt-3 font-display text-base font-semibold text-slate-900">
                      COD Fulfillment &amp; Risk Gate
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      Automated parcel verification before courier pickup
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          {/* 4-Column Proof Strip */}
          <div className="mt-12 grid gap-4 border-t border-slate-200 pt-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300">
              <p className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                16 Currencies
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                Regional COD Thresholds
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                PKR, AED, SAR, INR, BDT, EGP, IDR, USD, EUR &amp; more
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300">
              <p className="font-mono text-2xl font-bold tabular-nums text-emerald-700">
                10 Languages
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                LTR &amp; RTL Localization
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                English, Urdu, Arabic, Hindi, Bengali, Turkish &amp; more
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300">
              <p className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                1-Tap OTP
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                Self-Serve Address Fix
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Buyers repair missing street/house numbers online
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300">
              <p className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                1-Click CSV
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                Courier Manifest Export
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Exports only approved and buyer-confirmed parcels
              </p>
            </div>
          </div>
        </section>

        <PromoVideoSection ref={promoRef} />

        {/* Core Capabilities Bento Grid */}
        <section
          id="risk-engine"
          className="border-t border-slate-200 bg-slate-50/60 py-16"
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Three automated gates between checkout and your courier bag
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Route trusted repeat customers straight to dispatch while
                holding suspicious prank orders for confirmation.
              </p>
            </div>

            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 lg:col-span-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    01. Explainable Scoring Engine
                  </span>
                  <Zap className="h-4 w-4 text-slate-700" />
                </div>
                <h3 className="font-display mt-3 text-xl font-semibold text-slate-900">
                  Catch dummy digits, gibberish addresses, and 24-hour spam bursts
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Every incoming checkout is checked against your store&apos;s
                  RTO phone blacklist, 24-hour order velocity, address structure
                  quality, first-time high-value limits, and historical buyer
                  trust.
                </p>
                <div className="mt-6 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3">
                  <div>
                    <p className="font-mono text-sm font-semibold text-red-700 tabular-nums">
                      +60 pts
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Prior RTO Blacklist Match
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-semibold text-amber-700 tabular-nums">
                      +25 pts
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                      First Order &gt; {selectedCurr.symbol}{' '}
                      <AnimatedNumber value={selectedCurr.recommendedHighValue} />
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                      -25 pts
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Prior Confirmed Delivery
                    </p>
                  </div>
                </div>
              </div>

              <div
                id="verification"
                className="rounded-xl border border-slate-200 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    02. 1-Tap Buyer Portal
                  </span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </div>
                <h3 className="font-display mt-3 text-xl font-semibold text-slate-900">
                  OTP + Address Repair in 10 Languages
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Buyers receive localized WhatsApp prompts and can verify their
                  order and fix missing street numbers in Urdu, Arabic, English,
                  Hindi, Bengali, Turkish, and more.
                </p>
              </div>

              <div
                id="workflow"
                className="rounded-xl border border-slate-200 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    03. Courier CSV Export
                  </span>
                  <FileSpreadsheet className="h-4 w-4 text-slate-700" />
                </div>
                <h3 className="font-display mt-3 text-xl font-semibold text-slate-900">
                  Zero Unverified Parcels
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Download a clean courier manifest containing only
                  auto-approved and buyer-confirmed orders, filtered by workflow
                  tags and formatted in your store&apos;s currency.
                </p>
              </div>

              <div
                id="webhooks"
                className="rounded-xl border border-slate-200 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 lg:col-span-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    04. Real-Time Webhook &amp; Order Simulator
                  </span>
                  <ShieldCheck className="h-4 w-4 text-slate-700" />
                </div>
                <h3 className="font-display mt-3 text-xl font-semibold text-slate-900">
                  Connect Shopify, WooCommerce, or test right inside the dashboard
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Post JSON payloads to your store&apos;s authenticated webhook
                  endpoint or use the built-in COD Order Simulator with instant
                  presets to watch risk scoring, localized WhatsApp messages,
                  and customer verification links in action.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-xs text-slate-500 sm:flex-row">
          <div className="flex flex-wrap items-center gap-3">
            <ShieldCodLogo size="sm" showWordmark />
            <span aria-hidden="true" className="hidden text-slate-300 sm:inline">
              ·
            </span>
            <span className="hidden text-slate-500 sm:inline">
              Cash-on-Delivery Risk Firewall &amp; Buyer Verification
            </span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="hover:text-slate-900"
            >
              {t.signIn}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="hover:text-slate-900"
            >
              {t.openDashboard}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
