import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Globe,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  PackageCheck,
  Palette,
  PiggyBank,
  Plus,
  PlusCircle,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  Tag,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  SUPPORTED_CURRENCIES,
  convertMoney,
  formatMoney,
  getCurrencyMeta,
  resolveCurrencyThresholds,
} from '../lib/currencies.ts';
import { authFetch, logOut } from '../lib/firebase.ts';
import {
  SUPPORTED_LANGUAGES,
  formatVerificationWhatsAppPrompt,
  getLanguageDir,
  getTranslations,
  normalizeLanguage,
  type LanguageCode,
} from '../lib/i18n.ts';
import { SAAS_PLANS, type PlanId } from '../lib/plans.ts';
import {
  isSoundEnabled,
  playAlert,
  playCopy,
  playError,
  playSuccess,
  playTap,
  setSoundEnabled,
} from '../lib/sound.ts';
import { isSafeImageSource } from '../lib/validators.ts';
import type {
  DashboardPayload,
  OrderRecord,
  StoreRecord,
} from '../types/shieldcod.ts';
import { AnimatedNumber } from './AnimatedNumber.tsx';
import { OrderSimulatorModal } from './OrderSimulatorModal.tsx';
import { ProfileBrandingSection } from './ProfileBrandingSection.tsx';
import { ShieldCodLogo } from './ShieldCodLogo.tsx';

export type DashboardTab =
  | 'overview'
  | 'orders'
  | 'blacklist'
  | 'billing'
  | 'audit'
  | 'branding'
  | 'settings';

interface DashboardWorkspaceProps {
  user: User;
  activeTab: DashboardTab;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  onNavigate: (path: string) => void;
}

const STATUS_LABELS: Record<OrderRecord['status'], string> = {
  approved: 'Approved',
  confirmed: 'Buyer Confirmed',
  pending_verification: 'Pending Tap',
  flagged: 'Flagged High Risk',
  cancelled: 'Cancelled',
  rto: 'RTO Returned',
};

const QUICK_WORKFLOW_TAGS = ['VIP', 'Courier Hold', 'Call Required', 'Partial Prepaid'];

function statusStyle(status: OrderRecord['status']): string {
  switch (status) {
    case 'approved':
    case 'confirmed':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'pending_verification':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'flagged':
    case 'rto':
      return 'border-red-200 bg-red-50 text-red-800';
    case 'cancelled':
      return 'border-slate-200 bg-slate-100 text-slate-700';
  }
}

function riskStyle(level: OrderRecord['riskLevel']): string {
  switch (level) {
    case 'low':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'medium':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'high':
      return 'border-red-200 bg-red-50 text-red-800';
  }
}

export function DashboardWorkspace({
  user,
  activeTab,
  language,
  onLanguageChange,
  onNavigate,
}: DashboardWorkspaceProps) {
  const t = getTranslations(language);
  const dir = getLanguageDir(language);

  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [sidebarLogoBroken, setSidebarLogoBroken] = useState(false);
  const [sidebarAvatarBroken, setSidebarAvatarBroken] = useState(false);

  // Orders filter, tag filter & search
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [editingTagsOrderId, setEditingTagsOrderId] = useState<string | null>(
    null,
  );
  const [newTagInput, setNewTagInput] = useState('');

  // Blacklist form
  const [blPhone, setBlPhone] = useState('');
  const [blReason, setBlReason] = useState('');
  const [blSaving, setBlSaving] = useState(false);

  // Billing plan state
  const [planUpdating, setPlanUpdating] = useState<PlanId | null>(null);
  const [billingNotice, setBillingNotice] = useState('');

  // Settings form
  const [settingsForm, setSettingsForm] = useState<{
    name: string;
    currency: string;
    defaultLanguage: string;
    autoApproveBelow: string;
    autoHoldAbove: string;
    highValueThreshold: string;
    avgRtoCost: string;
  } | null>(null);
  const [settingsSaved, setSettingsSaved] = useState('');
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [currencySaving, setCurrencySaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());

  function handleToggleSound() {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
  }

  const syncSettingsForm = useCallback((store: StoreRecord) => {
    setSettingsForm({
      name: store.name,
      currency: store.currency,
      defaultLanguage: store.defaultLanguage || 'en',
      autoApproveBelow: String(store.autoApproveBelow),
      autoHoldAbove: String(store.autoHoldAbove),
      highValueThreshold: String(store.highValueThreshold),
      avgRtoCost: String(store.avgRtoCost),
    });
  }, []);

  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      const res = await authFetch('/api/dashboard');
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || 'Unable to load dashboard');
      }
      const payload = (await res.json()) as DashboardPayload;
      setData(payload);
      setSidebarLogoBroken(false);
      setSidebarAvatarBroken(false);
      syncSettingsForm(payload.store);
      if (
        typeof window !== 'undefined' &&
        !window.localStorage.getItem('shieldcod_lang') &&
        payload.store.defaultLanguage
      ) {
        onLanguageChange(normalizeLanguage(payload.store.defaultLanguage));
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load workspace data',
      );
    } finally {
      setLoading(false);
    }
  }, [onLanguageChange, syncSettingsForm]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleExportCsv() {
    try {
      const query =
        tagFilter && tagFilter !== 'all'
          ? `?tag=${encodeURIComponent(tagFilter)}`
          : '';
      const res = await authFetch(`/api/export${query}`);
      if (!res.ok) {
        throw new Error('Failed to export CSV');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'shieldcod-verified-orders.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      playSuccess();
      await loadDashboard();
    } catch (err) {
      playError();
      setError(err instanceof Error ? err.message : 'CSV export failed');
    }
  }

  async function handleUpdateOrderStatus(
    orderId: string,
    status: 'approved' | 'flagged' | 'cancelled' | 'rto',
  ) {
    setUpdatingOrderId(orderId);
    try {
      const res = await authFetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to update order status');
      }
      if (status === 'approved') {
        playSuccess();
      } else {
        playAlert();
      }
      await loadDashboard();
    } catch (err) {
      playError();
      setError(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setUpdatingOrderId(null);
    }
  }

  async function handleUpdateOrderTags(orderId: string, nextTags: string[]) {
    setUpdatingOrderId(orderId);
    try {
      const res = await authFetch(`/api/orders/${orderId}/tags`, {
        method: 'PATCH',
        body: JSON.stringify({ tags: nextTags }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to update order tags');
      }
      playTap();
      setNewTagInput('');
      setEditingTagsOrderId(null);
      await loadDashboard();
    } catch (err) {
      playError();
      setError(err instanceof Error ? err.message : 'Tag update failed');
    } finally {
      setUpdatingOrderId(null);
    }
  }

  async function handleAddBlacklist(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!blPhone.trim() || !blReason.trim()) return;
    setBlSaving(true);
    try {
      const res = await authFetch('/api/blacklist', {
        method: 'POST',
        body: JSON.stringify({ phone: blPhone, reason: blReason }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Could not add number to blacklist');
      }
      playAlert();
      setBlPhone('');
      setBlReason('');
      await loadDashboard();
    } catch (err) {
      playError();
      setError(err instanceof Error ? err.message : 'Failed to block number');
    } finally {
      setBlSaving(false);
    }
  }

  async function handleRemoveBlacklist(id: string) {
    try {
      const res = await authFetch(`/api/blacklist/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        throw new Error('Could not remove blacklist entry');
      }
      playTap();
      await loadDashboard();
    } catch (err) {
      playError();
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  async function handleSwitchPlan(planId: PlanId) {
    setPlanUpdating(planId);
    setBillingNotice('');
    try {
      const res = await authFetch('/api/store/plan', {
        method: 'POST',
        body: JSON.stringify({ plan: planId }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Could not switch plan');
      }
      playSuccess();
      await loadDashboard();
      setBillingNotice(
        `Switched workspace to ${SAAS_PLANS[planId].name} (${SAAS_PLANS[
          planId
        ].monthlyOrderQuota.toLocaleString()} scored orders/month).`,
      );
    } catch (err) {
      playError();
      setError(err instanceof Error ? err.message : 'Plan switch failed');
    } finally {
      setPlanUpdating(null);
    }
  }

  async function handleQuickCurrencyChange(nextCurrency: string) {
    if (!data || nextCurrency === data.store.currency) return;
    setCurrencySaving(true);
    setError('');
    try {
      const converted = resolveCurrencyThresholds(
        data.store.highValueThreshold,
        data.store.avgRtoCost,
        data.store.currency,
        nextCurrency,
      );
      const res = await authFetch('/api/store/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          name: data.store.name,
          currency: nextCurrency,
          defaultLanguage: data.store.defaultLanguage || language,
          autoApproveBelow: data.store.autoApproveBelow,
          autoHoldAbove: data.store.autoHoldAbove,
          highValueThreshold: converted.highValueThreshold,
          avgRtoCost: converted.avgRtoCost,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Failed to switch store currency');
      }
      playSuccess();
      await loadDashboard();
    } catch (err) {
      playError();
      setError(
        err instanceof Error ? err.message : 'Could not change store currency',
      );
    } finally {
      setCurrencySaving(false);
    }
  }

  async function handleSaveSettings(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!settingsForm) return;
    const prevCurrency = data?.store.currency ?? settingsForm.currency;
    setSettingsSaving(true);
    setSettingsSaved('');
    try {
      const res = await authFetch('/api/store/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          name: settingsForm.name,
          currency: settingsForm.currency,
          defaultLanguage: settingsForm.defaultLanguage,
          autoApproveBelow: Number(settingsForm.autoApproveBelow),
          autoHoldAbove: Number(settingsForm.autoHoldAbove),
          highValueThreshold: Number(settingsForm.highValueThreshold),
          avgRtoCost: Number(settingsForm.avgRtoCost),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Failed to save rules');
      }
      playSuccess();
      await loadDashboard();
      onLanguageChange(normalizeLanguage(settingsForm.defaultLanguage));
      setSettingsSaved(
        prevCurrency !== settingsForm.currency
          ? `Currency switched to ${settingsForm.currency}; thresholds and ${body.convertedOrders ?? 0} existing orders converted.`
          : 'Store rules and thresholds saved.',
      );
    } catch (err) {
      playError();
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSettingsSaving(false);
    }
  }

  async function handleRotateSecret() {
    try {
      const res = await authFetch('/api/store/rotate-secret', {
        method: 'POST',
      });
      if (!res.ok) {
        throw new Error('Failed to rotate webhook secret');
      }
      playSuccess();
      await loadDashboard();
      setSettingsSaved('Webhook secret rotated.');
    } catch (err) {
      playError();
      setError(err instanceof Error ? err.message : 'Rotate failed');
    }
  }

  function handleCopy(key: string, text: string) {
    navigator.clipboard.writeText(text);
    playCopy();
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  const metrics = useMemo(() => {
    const orders = data?.orders ?? [];
    const avgRtoCost = data?.store.avgRtoCost ?? 350;
    const total = orders.length;
    const readyCount = orders.filter((o) =>
      ['approved', 'confirmed'].includes(o.status),
    ).length;
    const blockedCount = orders.filter((o) =>
      ['flagged', 'cancelled', 'rto'].includes(o.status),
    ).length;
    const pendingCount = orders.filter(
      (o) => o.status === 'pending_verification',
    ).length;

    return {
      total,
      readyCount,
      blockedCount,
      pendingCount,
      estimatedSavings: blockedCount * avgRtoCost,
    };
  }, [data]);

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const order of data?.orders ?? []) {
      for (const tag of order.tags ?? []) {
        set.add(tag);
      }
    }
    return Array.from(set).sort();
  }, [data]);

  const filteredOrders = useMemo(() => {
    const orders = data?.orders ?? [];
    return orders.filter((o) => {
      const matchesStatus =
        orderFilter === 'all' ? true : o.status === orderFilter;
      const matchesTag =
        tagFilter === 'all' ? true : (o.tags ?? []).includes(tagFilter);
      const q = orderSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        o.externalOrderId.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q) ||
        (o.tags ?? []).some((t) => t.toLowerCase().includes(q));
      return matchesStatus && matchesTag && matchesQuery;
    });
  }, [data, orderFilter, tagFilter, orderSearch]);

  const usagePercent = useMemo(() => {
    if (!data?.usage.monthlyOrderQuota) return 0;
    return Math.min(
      100,
      Math.round(
        (data.usage.ordersUsedThisCycle / data.usage.monthlyOrderQuota) * 100,
      ),
    );
  }, [data]);

  const appOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  const navItems: {
    id: DashboardTab;
    path: string;
    label: string;
    icon: typeof LayoutDashboard;
  }[] = [
    { id: 'overview', path: '/dashboard', label: t.navOverview, icon: LayoutDashboard },
    { id: 'orders', path: '/dashboard/orders', label: t.navOrders, icon: PackageCheck },
    { id: 'blacklist', path: '/dashboard/blacklist', label: t.navBlacklist, icon: Ban },
    { id: 'billing', path: '/dashboard/billing', label: t.navBilling, icon: CreditCard },
    { id: 'audit', path: '/dashboard/audit', label: t.navAudit, icon: ClipboardList },
    { id: 'branding', path: '/dashboard/branding', label: t.navBranding, icon: Palette },
    { id: 'settings', path: '/dashboard/settings', label: t.navSettings, icon: Settings },
  ];

  const breadcrumbLabel =
    navItems.find((n) => n.id === activeTab)?.label ?? t.navOverview;

  const storeLogoUrl = data?.store.logoUrl ?? '';
  const hasStoreLogo =
    Boolean(storeLogoUrl) &&
    isSafeImageSource(storeLogoUrl) &&
    !sidebarLogoBroken;
  const avatarUrl = data?.profile?.avatarUrl || user.photoURL || '';
  const hasAvatar =
    Boolean(avatarUrl) && isSafeImageSource(avatarUrl) && !sidebarAvatarBroken;
  const displayName =
    data?.profile?.name || user.displayName || 'Merchant Account';
  const avatarInitials = displayName.trim().slice(0, 2).toUpperCase();

  return (
    <div
      dir={dir}
      className="flex min-h-screen flex-col bg-slate-50 text-slate-900 md:flex-row"
    >
      {/* Sidebar */}
      <aside className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-white md:w-64 md:border-r md:border-b-0">
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            {hasStoreLogo ? (
              <img
                src={storeLogoUrl}
                alt={data?.store.name ?? 'Store logo'}
                referrerPolicy="no-referrer"
                onError={() => setSidebarLogoBroken(true)}
                className="h-8 w-8 shrink-0 rounded-lg border border-slate-200 object-cover"
              />
            ) : (
              <ShieldCodLogo size="sm" />
            )}
            <div className="min-w-0">
              <p className="font-display text-sm font-bold leading-none text-slate-900">
                Shield<span className="text-emerald-700">COD</span>
              </p>
              <p className="mt-1 truncate text-xs text-slate-500 max-w-[150px]">
                {data?.store.name ?? 'Loading store...'}
              </p>
            </div>
          </button>
        </div>

        <nav className="flex gap-1 overflow-x-auto p-3 md:flex-1 md:flex-col">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playTap();
                  onNavigate(item.path);
                }}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-all active:scale-[0.98] ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-500'}`}
                />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Quota Meter + Account */}
        <div className="hidden border-t border-slate-200 p-4 md:block">
          {data && (
            <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">
                  {SAAS_PLANS[data.usage.plan]?.name ?? 'Starter Free'}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard/billing')}
                  className="font-medium text-slate-700 underline hover:text-slate-900"
                >
                  Upgrade
                </button>
              </div>
              <p className="mt-1.5 font-mono text-xs tabular-nums text-slate-600">
                {data.usage.ordersUsedThisCycle.toLocaleString()} /{' '}
                {data.usage.monthlyOrderQuota.toLocaleString()} orders
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-slate-200">
                <div
                  className={`h-full transition-all ${
                    usagePercent >= 90 ? 'bg-red-600' : 'bg-slate-900'
                  }`}
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => onNavigate('/dashboard/branding')}
            className="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-slate-50"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100">
              {hasAvatar ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setSidebarAvatarBroken(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-display text-xs font-bold text-slate-700">
                  {avatarInitials}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900">
                {displayName}
              </p>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {data?.profile?.jobTitle || user.email}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={async () => {
              await logOut();
              onNavigate('/');
            }}
            className="mt-2 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            {t.signOut}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 md:px-8">
          <div className="flex items-center gap-2 text-sm text-slate-500 min-w-0">
            <span className="font-medium text-slate-900 truncate">
              {data?.store.name ?? 'Workspace'}
            </span>
            <span aria-hidden="true">/</span>
            <span className="truncate">{breadcrumbLabel}</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={soundOn ? 'Mute UI sound effects' : 'Enable UI sound effects'}
              title={soundOn ? 'UI sounds on' : 'UI sounds muted'}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition-all hover:bg-slate-50 active:scale-[0.96]"
            >
              {soundOn ? (
                <Volume2 className="h-3.5 w-3.5 text-emerald-700" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-slate-400" />
              )}
            </button>
            {data && (
              <select
                aria-label="Store currency"
                value={data.store.currency}
                disabled={currencySaving}
                onChange={(e) => handleQuickCurrencyChange(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-700 focus:border-slate-900 focus:outline-none disabled:opacity-60"
              >
                {SUPPORTED_CURRENCIES.map((curr) => (
                  <option key={curr.code} value={curr.code}>
                    {curr.code} ({curr.symbol})
                  </option>
                ))}
              </select>
            )}
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
              <Globe className="h-3.5 w-3.5 text-slate-500" />
              <select
                aria-label="Workspace language"
                value={language}
                onChange={(e) => {
                  playTap();
                  onLanguageChange(normalizeLanguage(e.target.value));
                }}
                className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeLabel}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-all hover:bg-slate-50 active:scale-[0.98] sm:inline-flex"
            >
              <Download className="h-3.5 w-3.5" />
              {t.downloadCsv}
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                setSimulatorOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-all hover:bg-slate-800 active:scale-[0.98]"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              {t.simulateOrder}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8">
          {error && (
            <div
              role="alert"
              className="mb-6 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError('')}
                className="text-xs font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
                  />
                ))}
              </div>
              <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
            </div>
          ) : !data ? null : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                      {t.overviewTitle}
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                      Real-time risk scoring and verification savings for{' '}
                      {data.store.name}
                    </p>
                  </div>

                  {/* 4 KPI Cards */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">
                          {t.kpiSaved}
                        </span>
                        <PiggyBank className="h-4 w-4 text-emerald-600" />
                      </div>
                      <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-emerald-700">
                        <AnimatedNumber
                          value={metrics.estimatedSavings}
                          formatter={(v) => formatMoney(v, data.store.currency)}
                        />
                      </p>
                      <p className="mt-1 text-xs text-slate-500 tabular-nums">
                        {metrics.blockedCount} stopped ·{' '}
                        {formatMoney(data.store.avgRtoCost, data.store.currency)}{' '}
                        avg RTO
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">
                          {t.kpiReady}
                        </span>
                        <CheckCircle2 className="h-4 w-4 text-slate-700" />
                      </div>
                      <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-slate-900">
                        <AnimatedNumber value={metrics.readyCount} />
                      </p>
                      <p className="mt-1 text-xs text-slate-500 tabular-nums">
                        Out of {metrics.total} total COD orders
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">
                          {t.kpiPending}
                        </span>
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                      </div>
                      <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-slate-900">
                        <AnimatedNumber value={metrics.pendingCount} />
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Queued for 1-tap OTP confirmation
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">
                          {t.kpiHeld}
                        </span>
                        <ShieldAlert className="h-4 w-4 text-red-600" />
                      </div>
                      <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-slate-900">
                        <AnimatedNumber value={metrics.blockedCount} />
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Blocked before courier pickup
                      </p>
                    </div>
                  </div>

                  {/* Two-Column Overview Feeds */}
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="font-display text-base font-semibold text-slate-900">
                            {t.latestOrders}
                          </h2>
                          <p className="text-xs text-slate-500">
                            Most recent incoming COD checkouts
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('/dashboard/orders')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:underline"
                        >
                          View all
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {data.orders.length === 0 ? (
                        <div className="mt-5 rounded-lg border border-dashed border-slate-200 p-8 text-center">
                          <p className="text-sm font-medium text-slate-900">
                            No COD orders scored yet
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Run a simulated order to inspect risk scoring and
                            customer verification links.
                          </p>
                          <button
                            type="button"
                            onClick={() => setSimulatorOpen(true)}
                            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            Simulate First Order
                          </button>
                        </div>
                      ) : (
                        <div className="mt-4 divide-y divide-slate-100">
                          {data.orders.slice(0, 5).map((order) => (
                            <div
                              key={order.id}
                              className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-900">
                                  #{order.externalOrderId} · {order.customerName}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                                  {order.city || 'No city'} ·{' '}
                                  {formatMoney(order.amount, data.store.currency)}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span
                                  className={`rounded border px-2 py-0.5 font-mono text-xs font-medium tabular-nums ${riskStyle(
                                    order.riskLevel,
                                  )}`}
                                >
                                  {order.riskScore}/100
                                </span>
                                <span
                                  className={`rounded border px-2 py-0.5 text-xs font-medium ${statusStyle(
                                    order.status,
                                  )}`}
                                >
                                  {STATUS_LABELS[order.status]}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-6">
                      <div>
                        <h2 className="font-display text-base font-semibold text-slate-900">
                          {t.whatsappOutbox}
                        </h2>
                        <p className="text-xs text-slate-500">
                          Sandbox log of automated verification prompts sent to
                          medium &amp; high-risk buyers
                        </p>
                      </div>

                      {data.messages.length === 0 ? (
                        <div className="mt-5 rounded-lg border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                          Medium and high-risk orders automatically queue a 1-tap
                          buyer confirmation link here.
                        </div>
                      ) : (
                        <div className="mt-4 space-y-3">
                          {data.messages.slice(0, 4).map((msg) => {
                            const matchingOrder = data.orders.find(
                              (o) => o.id === msg.orderId,
                            );
                            return (
                              <div
                                key={msg.id}
                                className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <p className="font-mono text-xs font-semibold text-emerald-900">
                                    To: +{msg.recipient}
                                  </p>
                                  {matchingOrder && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onNavigate(
                                          `/verify/${matchingOrder.verificationToken}`,
                                        )
                                      }
                                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline"
                                    >
                                      Open Verify Link
                                      <ExternalLink className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                                <p className="mt-1.5 break-words text-xs leading-relaxed text-slate-700">
                                  {msg.body}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ORDERS & RISK QUEUE TAB */}
              {activeTab === 'orders' && (
                <div className="space-y-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                        {t.ordersTitle}
                      </h1>
                      <p className="mt-1 text-sm text-slate-600">
                        Inspect fraud signals, manage workflow tags, or export
                        tag-filtered courier manifests
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleExportCsv}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 whitespace-nowrap hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {tagFilter !== 'all'
                          ? `Export CSV (${tagFilter})`
                          : 'Export Ready CSV'}
                      </button>
                    </div>
                  </div>

                  {/* Filter Bar + Tag Select + Search */}
                  <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                    <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-1">
                      {[
                        { key: 'all', label: `All (${data.orders.length})` },
                        {
                          key: 'pending_verification',
                          label: `Pending (${
                            data.orders.filter(
                              (o) => o.status === 'pending_verification',
                            ).length
                          })`,
                        },
                        {
                          key: 'flagged',
                          label: `Flagged (${
                            data.orders.filter((o) => o.status === 'flagged')
                              .length
                          })`,
                        },
                        {
                          key: 'approved',
                          label: `Approved (${
                            data.orders.filter((o) => o.status === 'approved')
                              .length
                          })`,
                        },
                        {
                          key: 'confirmed',
                          label: `Confirmed (${
                            data.orders.filter((o) => o.status === 'confirmed')
                              .length
                          })`,
                        },
                        {
                          key: 'rto',
                          label: `RTO (${
                            data.orders.filter((o) => o.status === 'rto').length
                          })`,
                        },
                      ].map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => {
                            playTap();
                            setOrderFilter(tab.key);
                          }}
                          className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all active:scale-[0.98] ${
                            orderFilter === tab.key
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <select
                        aria-label="Filter by tag"
                        value={tagFilter}
                        onChange={(e) => setTagFilter(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
                      >
                        <option value="all">All Tags</option>
                        {availableTags.map((t) => (
                          <option key={t} value={t}>
                            Tag: {t}
                          </option>
                        ))}
                      </select>

                      <div className="relative w-full sm:w-64">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="search"
                          value={orderSearch}
                          onChange={(e) => setOrderSearch(e.target.value)}
                          placeholder="Search order #, buyer, tag..."
                          className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Orders List */}
                  {filteredOrders.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white py-12 text-center">
                      <p className="text-sm font-medium text-slate-900">
                        No orders match this filter
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Click Simulate COD Order to score a genuine, high-value,
                        or prank checkout.
                      </p>
                      <button
                        type="button"
                        onClick={() => setSimulatorOpen(true)}
                        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        Simulate COD Order
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredOrders.map((order) => {
                        const verifyPath = `/verify/${order.verificationToken}`;
                        const verifyUrl = `${appOrigin}${verifyPath}`;
                        const whatsappPrompt = formatVerificationWhatsAppPrompt({
                          language: data.store.defaultLanguage || language,
                          customerName: order.customerName,
                          externalOrderId: order.externalOrderId,
                          formattedAmount: formatMoney(
                            order.amount,
                            data.store.currency,
                          ),
                          storeName: data.store.name,
                          verifyUrl,
                          otpCode: order.otpCode,
                        });
                        const whatsappHref = `https://wa.me/${order.normalizedPhone}?text=${encodeURIComponent(
                          whatsappPrompt,
                        )}`;
                        const isBusy = updatingOrderId === order.id;
                        const orderTags = order.tags ?? [];
                        const isEditingTags = editingTagsOrderId === order.id;

                        return (
                          <div
                            key={order.id}
                            className="rounded-xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:border-slate-300"
                          >
                            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="font-display text-base font-semibold text-slate-900">
                                    #{order.externalOrderId} ·{' '}
                                    {order.customerName}
                                  </h3>
                                  <span
                                    className={`rounded border px-2 py-0.5 font-mono text-xs font-medium tabular-nums ${riskStyle(
                                      order.riskLevel,
                                    )}`}
                                  >
                                    Risk {order.riskScore}/100 ({order.riskLevel})
                                  </span>
                                  <span
                                    className={`rounded border px-2 py-0.5 text-xs font-medium ${statusStyle(
                                      order.status,
                                    )}`}
                                  >
                                    {STATUS_LABELS[order.status]}
                                  </span>
                                </div>

                                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
                                  <span className="font-mono tabular-nums">
                                    {order.customerPhone}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{order.city || 'City missing'}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                                    {formatMoney(order.amount, data.store.currency)}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">
                                    {order.itemsCount} item
                                    {order.itemsCount > 1 ? 's' : ''}
                                  </span>
                                </div>

                                <p className="mt-1 text-xs text-slate-500">
                                  Address: {order.shippingAddress}
                                </p>

                                {/* Order Workflow & Risk Tags */}
                                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                  <Tag className="mr-0.5 h-3.5 w-3.5 text-slate-400" />
                                  {orderTags.map((tag) => (
                                    <span
                                      key={tag}
                                      className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700"
                                    >
                                      <span>{tag}</span>
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() =>
                                          handleUpdateOrderTags(
                                            order.id,
                                            orderTags.filter((t) => t !== tag),
                                          )
                                        }
                                        aria-label={`Remove tag ${tag}`}
                                        className="text-slate-400 hover:text-red-600"
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    </span>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingTagsOrderId(
                                        isEditingTags ? null : order.id,
                                      );
                                      setNewTagInput('');
                                    }}
                                    className="inline-flex items-center gap-1 rounded border border-dashed border-slate-300 px-2 py-0.5 text-xs font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900"
                                  >
                                    <Plus className="h-3 w-3" />
                                    {t.addTag}
                                  </button>
                                </div>

                                {isEditingTags && (
                                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                    <form
                                      onSubmit={(e) => {
                                        e.preventDefault();
                                        const clean = newTagInput.trim();
                                        if (!clean) return;
                                        handleUpdateOrderTags(order.id, [
                                          ...orderTags,
                                          clean,
                                        ]);
                                      }}
                                      className="flex items-center gap-1.5"
                                    >
                                      <input
                                        value={newTagInput}
                                        onChange={(e) =>
                                          setNewTagInput(e.target.value)
                                        }
                                        placeholder="Custom tag..."
                                        maxLength={32}
                                        className="w-36 rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                                      />
                                      <button
                                        type="submit"
                                        disabled={isBusy}
                                        className="rounded bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800"
                                      >
                                        Save
                                      </button>
                                    </form>
                                    {QUICK_WORKFLOW_TAGS.filter(
                                      (qt) => !orderTags.includes(qt),
                                    ).map((qt) => (
                                      <button
                                        key={qt}
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() =>
                                          handleUpdateOrderTags(order.id, [
                                            ...orderTags,
                                            qt,
                                          ])
                                        }
                                        className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                      >
                                        + {qt}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Actions */}
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onNavigate(verifyPath)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                  {t.verifyPortal}
                                </button>
                                <a
                                  href={whatsappHref}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50"
                                >
                                  <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                                  WhatsApp
                                </a>

                                {order.status !== 'approved' &&
                                  order.status !== 'confirmed' && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        handleUpdateOrderStatus(
                                          order.id,
                                          'approved',
                                        )
                                      }
                                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-slate-800 disabled:opacity-60"
                                    >
                                      {t.approve}
                                    </button>
                                  )}

                                {order.status !== 'rto' && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      handleUpdateOrderStatus(order.id, 'rto')
                                    }
                                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 whitespace-nowrap hover:bg-red-100 disabled:opacity-60"
                                  >
                                    {t.markRto}
                                  </button>
                                )}
                              </div>
                            </div>

                            {order.riskReasons.length > 0 && (
                              <div className="mt-4 border-t border-slate-100 pt-3">
                                <p className="mb-2 text-xs font-semibold text-slate-500">
                                  Risk Engine Breakdown
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {order.riskReasons.map((reason, idx) => (
                                    <span
                                      key={`${order.id}-${reason.code}-${idx}`}
                                      className={`rounded border px-2.5 py-1 text-xs font-medium tabular-nums ${
                                        reason.points > 0
                                          ? 'border-red-200 bg-red-50 text-red-800'
                                          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                      }`}
                                    >
                                      {reason.points > 0
                                        ? `+${reason.points}`
                                        : reason.points}{' '}
                                      pts · {reason.label}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* RTO BLACKLIST TAB */}
              {activeTab === 'blacklist' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                      {t.blacklistTitle}
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                      Numbers listed here automatically receive +60 risk points
                      on future COD checkouts
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      {t.blockNumber}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Add repeat parcel-refusers or fake-order phone numbers
                    </p>

                    <form
                      onSubmit={handleAddBlacklist}
                      className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
                    >
                      <div className="flex-1">
                        <label
                          htmlFor="bl-phone"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Phone Number
                        </label>
                        <input
                          id="bl-phone"
                          value={blPhone}
                          onChange={(e) => setBlPhone(e.target.value)}
                          placeholder="03001234567"
                          required
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                      <div className="flex-1">
                        <label
                          htmlFor="bl-reason"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Reason
                        </label>
                        <input
                          id="bl-reason"
                          value={blReason}
                          onChange={(e) => setBlReason(e.target.value)}
                          placeholder="Refused parcel at doorstep"
                          required
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={blSaving}
                        className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap hover:bg-slate-800 disabled:opacity-60"
                      >
                        {blSaving ? 'Adding...' : t.addToBlacklist}
                      </button>
                    </form>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      Blocked Numbers ({data.blacklist.length})
                    </h2>

                    {data.blacklist.length === 0 ? (
                      <p className="mt-4 text-sm text-slate-500">
                        No blacklisted phone numbers yet.
                      </p>
                    ) : (
                      <div className="mt-4 divide-y divide-slate-100">
                        {data.blacklist.map((entry) => (
                          <div
                            key={entry.id}
                            className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                          >
                            <div>
                              <p className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                                +{entry.normalizedPhone}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                                {entry.reason} · {entry.rtoCount} RTO(s)
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveBlacklist(entry.id)}
                              aria-label={`Remove ${entry.normalizedPhone} from blacklist`}
                              className="rounded-md p-2 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* BILLING & USAGE TAB */}
              {activeTab === 'billing' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                      {t.billingTitle}
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                      Track your monthly scored COD order usage and manage your
                      subscription tier
                    </p>
                  </div>

                  {billingNotice && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                      {billingNotice}
                    </div>
                  )}

                  {/* Current Usage Summary */}
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          {t.currentPlan}
                        </p>
                        <h2 className="font-display mt-1 text-xl font-bold text-slate-900">
                          {SAAS_PLANS[data.usage.plan]?.name ?? 'Starter Free'}
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Cycle started{' '}
                          {new Date(
                            data.usage.billingCycleStart,
                          ).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                          {data.usage.ordersUsedThisCycle.toLocaleString()} /{' '}
                          {data.usage.monthlyOrderQuota.toLocaleString()}
                        </p>
                        <p className="text-xs text-slate-500">
                          Scored orders used this cycle ({usagePercent}%)
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 h-2.5 w-full overflow-hidden rounded bg-slate-100">
                      <div
                        className={`h-full transition-all ${
                          usagePercent >= 90 ? 'bg-red-600' : 'bg-slate-900'
                        }`}
                        style={{ width: `${usagePercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Plan Comparison Cards */}
                  <div className="grid gap-6 lg:grid-cols-3">
                    {(['free', 'growth', 'scale'] as PlanId[]).map((pid) => {
                      const plan = SAAS_PLANS[pid];
                      const isCurrent = data.usage.plan === pid;
                      const isUpdating = planUpdating === pid;

                      return (
                        <div
                          key={plan.id}
                          className={`flex flex-col justify-between rounded-xl border bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 ${
                            isCurrent ? 'border-slate-900' : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div>
                            <p className="text-xs font-medium text-slate-500">
                              {plan.targetAudience}
                            </p>
                            <h3 className="font-display mt-1 text-lg font-bold text-slate-900">
                              {plan.name}
                            </h3>
                            <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-slate-900">
                              ${plan.monthlyPriceUsd}
                              <span className="font-sans text-xs font-normal text-slate-500">
                                {' '}
                                / month
                              </span>
                            </p>
                            <p className="mt-2 text-xs leading-relaxed text-slate-600">
                              {plan.summary}
                            </p>

                            <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-700">
                              {plan.features.map((feat) => (
                                <li key={feat} className="flex items-start gap-2">
                                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                  <span>{feat}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <button
                            type="button"
                            disabled={isCurrent || Boolean(planUpdating)}
                            onClick={() => handleSwitchPlan(plan.id)}
                            className={`mt-6 w-full rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                              isCurrent
                                ? 'border border-slate-200 bg-slate-100 text-slate-600'
                                : 'bg-slate-900 text-white hover:bg-slate-800'
                            } disabled:opacity-70`}
                          >
                            {isCurrent
                              ? t.activePlan
                              : isUpdating
                              ? 'Updating...'
                              : `Switch to ${plan.name}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* AUDIT LOG TAB */}
              {activeTab === 'audit' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                      {t.auditTitle}
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                      Chronological record of order approvals, RTO blacklists,
                      tag edits, and store rule updates
                    </p>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    {data.auditLogs.length === 0 ? (
                      <div className="p-8 text-center text-sm text-slate-500">
                        No merchant actions logged yet. Approve an order, add a
                        tag, or update store rules to see events here.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                            <tr>
                              <th className="px-4 py-3">Timestamp</th>
                              <th className="px-4 py-3">Actor</th>
                              <th className="px-4 py-3">Action</th>
                              <th className="px-4 py-3">Target</th>
                              <th className="px-4 py-3">Details</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {data.auditLogs.map((log) => (
                              <tr key={log.id} className="hover:bg-slate-50/60">
                                <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                                  {new Date(log.createdAt).toLocaleString()}
                                </td>
                                <td className="px-4 py-3 text-xs text-slate-700">
                                  {log.actorEmail}
                                </td>
                                <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900">
                                  {log.action}
                                </td>
                                <td className="px-4 py-3 text-xs font-semibold text-slate-900">
                                  {log.target}
                                </td>
                                <td className="px-4 py-3 text-xs text-slate-600">
                                  {log.details}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STORE & RULES SETTINGS TAB */}
              {activeTab === 'settings' && settingsForm && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                      {t.settingsTitle}
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                      Connect Shopify, WooCommerce, or custom checkouts via
                      webhook and tune automated scoring thresholds
                    </p>
                  </div>

                  {settingsSaved && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                      {settingsSaved}
                    </div>
                  )}

                  {/* Webhook Credentials */}
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      Order Ingestion Webhook
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      POST new COD checkout payloads to this endpoint to score
                      orders in real time
                    </p>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Endpoint URL
                        </label>
                        <div className="mt-1 flex gap-2">
                          <input
                            readOnly
                            value={`${appOrigin}/api/webhooks/orders`}
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(
                                'url',
                                `${appOrigin}/api/webhooks/orders`,
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            {copiedKey === 'url' ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Header: x-webhook-secret
                        </label>
                        <div className="mt-1 flex gap-2">
                          <input
                            readOnly
                            value={data.store.webhookSecret}
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy('secret', data.store.webhookSecret)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            {copiedKey === 'secret' ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={handleRotateSecret}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Rotate
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-medium text-slate-700">
                          Test with cURL
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              'curl',
                              `curl -X POST ${appOrigin}/api/webhooks/orders \\\n  -H "Content-Type: application/json" \\\n  -H "x-webhook-secret: ${data.store.webhookSecret}" \\\n  -d '{"externalOrderId":"SHOP-9912","customerName":"Hamza Raza","customerPhone":"03001112233","shippingAddress":"House 22 Street 4 Model Town","city":"Lahore","amount":${convertMoney(5400, 'PKR', data.store.currency)},"itemsCount":2}'`,
                            )
                          }
                          className="text-xs font-medium text-slate-600 hover:text-slate-900"
                        >
                          {copiedKey === 'curl' ? 'Copied' : 'Copy snippet'}
                        </button>
                      </div>
                      <pre className="mt-1.5 overflow-x-auto rounded-lg bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
{`curl -X POST ${appOrigin}/api/webhooks/orders \\
  -H "Content-Type: application/json" \\
  -H "x-webhook-secret: ${data.store.webhookSecret}" \\
  -d '{
    "externalOrderId": "SHOP-9912",
    "customerName": "Hamza Raza",
    "customerPhone": "03001112233",
    "shippingAddress": "House 22 Street 4 Model Town",
    "city": "Lahore",
    "amount": ${convertMoney(5400, 'PKR', data.store.currency)},
    "itemsCount": 2
  }'`}
                      </pre>
                    </div>
                  </div>

                  {/* Risk Thresholds & ROI Cost */}
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      Automated Scoring Rules &amp; ROI Cost
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Customize how ShieldCOD routes low, medium, and high-risk
                      orders
                    </p>

                    <form
                      onSubmit={handleSaveSettings}
                      className="mt-5 space-y-4"
                    >
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="store-name"
                            className="block text-xs font-medium text-slate-700"
                          >
                            Store Name
                          </label>
                          <input
                            id="store-name"
                            value={settingsForm.name}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                name: e.target.value,
                              })
                            }
                            required
                            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="store-currency"
                            className="block text-xs font-medium text-slate-700"
                          >
                            {t.storeCurrencyLabel}
                          </label>
                          <select
                            id="store-currency"
                            value={settingsForm.currency}
                            onChange={(e) => {
                              const nextCurrency = e.target.value;
                              const converted = resolveCurrencyThresholds(
                                Number(settingsForm.highValueThreshold) ||
                                  data.store.highValueThreshold,
                                Number(settingsForm.avgRtoCost) ||
                                  data.store.avgRtoCost,
                                settingsForm.currency,
                                nextCurrency,
                              );
                              setSettingsForm({
                                ...settingsForm,
                                currency: nextCurrency,
                                highValueThreshold: String(
                                  converted.highValueThreshold,
                                ),
                                avgRtoCost: String(converted.avgRtoCost),
                              });
                            }}
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                          >
                            {SUPPORTED_CURRENCIES.map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.code} ({c.symbol}) — {c.name} · {c.region}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              const meta = getCurrencyMeta(settingsForm.currency);
                              setSettingsForm({
                                ...settingsForm,
                                highValueThreshold: String(
                                  meta.recommendedHighValue,
                                ),
                                avgRtoCost: String(meta.recommendedAvgRtoCost),
                              });
                            }}
                            className="mt-1.5 text-xs font-medium text-slate-600 underline hover:text-slate-900"
                          >
                            {t.applyRegionalDefaults}
                          </button>
                        </div>

                        <div>
                          <label
                            htmlFor="store-language"
                            className="block text-xs font-medium text-slate-700"
                          >
                            {t.storeLanguageLabel}
                          </label>
                          <select
                            id="store-language"
                            value={settingsForm.defaultLanguage}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                defaultLanguage: e.target.value,
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                          >
                            {SUPPORTED_LANGUAGES.map((lang) => (
                              <option key={lang.code} value={lang.code}>
                                {lang.nativeLabel} ({lang.label})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="auto-approve"
                            className="block text-xs font-medium text-slate-700"
                          >
                            Auto-Approve Score Below (0–90)
                          </label>
                          <input
                            id="auto-approve"
                            type="number"
                            min={0}
                            max={90}
                            value={settingsForm.autoApproveBelow}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                autoApproveBelow: e.target.value,
                              })
                            }
                            required
                            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="auto-hold"
                            className="block text-xs font-medium text-slate-700"
                          >
                            Auto-Flag High Risk Above (10–100)
                          </label>
                          <input
                            id="auto-hold"
                            type="number"
                            min={10}
                            max={100}
                            value={settingsForm.autoHoldAbove}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                autoHoldAbove: e.target.value,
                              })
                            }
                            required
                            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="high-value"
                            className="block text-xs font-medium text-slate-700"
                          >
                            High-Value First-Order Limit (
                            {getCurrencyMeta(settingsForm.currency).code})
                          </label>
                          <input
                            id="high-value"
                            type="number"
                            min={1}
                            value={settingsForm.highValueThreshold}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                highValueThreshold: e.target.value,
                              })
                            }
                            required
                            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="avg-rto"
                            className="block text-xs font-medium text-slate-700"
                          >
                            Average Failed Delivery / RTO Cost (
                            {getCurrencyMeta(settingsForm.currency).code})
                          </label>
                          <input
                            id="avg-rto"
                            type="number"
                            min={1}
                            value={settingsForm.avgRtoCost}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                avgRtoCost: e.target.value,
                              })
                            }
                            required
                            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={settingsSaving}
                        className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                      >
                        {settingsSaving ? 'Saving...' : t.saveRules}
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* PROFILE & BRANDING TAB */}
              {activeTab === 'branding' && data.profile && (
                <ProfileBrandingSection
                  title={t.brandingTitle}
                  profile={data.profile}
                  store={data.store}
                  googlePhotoUrl={user.photoURL}
                  onUpdated={loadDashboard}
                />
              )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      <OrderSimulatorModal
        open={simulatorOpen}
        currency={data?.store.currency ?? 'PKR'}
        onClose={() => setSimulatorOpen(false)}
        onCreated={loadDashboard}
      />
    </div>
  );
}
