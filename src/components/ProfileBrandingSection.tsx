import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Globe, Phone, Store, UserRound } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { playError, playSuccess, playTap } from '../lib/sound.ts';
import {
  isSafeWebsiteUrl,
  isValidHexColor,
  normalizeBrandColor,
} from '../lib/validators.ts';
import type { MerchantProfile, StoreRecord } from '../types/shieldcod.ts';
import { ImageUploadField } from './ImageUploadField.tsx';
import { ShieldCodLogo } from './ShieldCodLogo.tsx';

interface ProfileBrandingSectionProps {
  title: string;
  profile: MerchantProfile;
  store: StoreRecord;
  googlePhotoUrl?: string | null;
  onUpdated: () => Promise<void>;
}

const BRAND_SWATCHES = [
  { hex: '#0F172A', label: 'Obsidian Slate' },
  { hex: '#065F46', label: 'Emerald Trust' },
  { hex: '#1E3A8A', label: 'Cobalt Commerce' },
  { hex: '#7C2D12', label: 'Copper Heritage' },
  { hex: '#4C1D95', label: 'Royal Violet' },
  { hex: '#111827', label: 'Carbon Black' },
];

export function ProfileBrandingSection({
  title,
  profile,
  store,
  googlePhotoUrl,
  onUpdated,
}: ProfileBrandingSectionProps) {
  const [profileForm, setProfileForm] = useState({
    name: profile.name || '',
    avatarUrl: profile.avatarUrl || '',
    jobTitle: profile.jobTitle || '',
    phone: profile.phone || '',
    bio: profile.bio || '',
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');
  const [profileError, setProfileError] = useState('');

  const [brandForm, setBrandForm] = useState({
    name: store.name || '',
    logoUrl: store.logoUrl || '',
    tagline: store.tagline || '',
    about: store.about || '',
    supportPhone: store.supportPhone || '',
    supportEmail: store.supportEmail || '',
    websiteUrl: store.websiteUrl || '',
    brandColor: normalizeBrandColor(store.brandColor),
  });
  const [brandSaving, setBrandSaving] = useState(false);
  const [brandNotice, setBrandNotice] = useState('');
  const [brandError, setBrandError] = useState('');
  const [previewLogoBroken, setPreviewLogoBroken] = useState(false);

  useEffect(() => {
    setProfileForm({
      name: profile.name || '',
      avatarUrl: profile.avatarUrl || '',
      jobTitle: profile.jobTitle || '',
      phone: profile.phone || '',
      bio: profile.bio || '',
    });
  }, [profile]);

  useEffect(() => {
    setBrandForm({
      name: store.name || '',
      logoUrl: store.logoUrl || '',
      tagline: store.tagline || '',
      about: store.about || '',
      supportPhone: store.supportPhone || '',
      supportEmail: store.supportEmail || '',
      websiteUrl: store.websiteUrl || '',
      brandColor: normalizeBrandColor(store.brandColor),
    });
    setPreviewLogoBroken(false);
  }, [store]);

  async function handleSaveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setProfileError('');
    setProfileNotice('');
    setProfileSaving(true);
    try {
      const res = await authFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify(profileForm),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Could not save merchant profile');
      }
      await onUpdated();
      playSuccess();
      setProfileNotice('Your merchant profile and display picture were updated.');
    } catch (err) {
      playError();
      setProfileError(
        err instanceof Error ? err.message : 'Profile update failed',
      );
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleSaveBranding(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBrandError('');
    setBrandNotice('');
    if (!isValidHexColor(brandForm.brandColor)) {
      playError();
      setBrandError('Please choose a valid 6-digit hex color like #0F172A.');
      return;
    }
    if (brandForm.websiteUrl && !isSafeWebsiteUrl(brandForm.websiteUrl)) {
      playError();
      setBrandError('Website URL must start with https:// or http://');
      return;
    }

    setBrandSaving(true);
    try {
      const res = await authFetch('/api/store/branding', {
        method: 'PATCH',
        body: JSON.stringify(brandForm),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Could not save store branding');
      }
      await onUpdated();
      playSuccess();
      setBrandNotice(
        'Store branding saved. Your 1-Tap Customer Verification Portal now reflects this identity.',
      );
    } catch (err) {
      playError();
      setBrandError(
        err instanceof Error ? err.message : 'Branding update failed',
      );
    } finally {
      setBrandSaving(false);
    }
  }

  const previewColor = normalizeBrandColor(brandForm.brandColor);
  const avatarInitials = (profileForm.name || profile.email || 'M')
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Personalize your merchant display picture and customize your store&apos;s
          logo, story, and buyer portal branding
        </p>
      </div>

      {/* Live Branded Customer Verification Preview */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Live Buyer Verification Portal Preview
            </p>
            <h2 className="font-display mt-0.5 text-base font-semibold text-slate-900">
              How customers see your brand on 1-tap OTP links
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-500">
            Accent: {previewColor}
          </span>
        </div>

        <div className="mt-5 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              {brandForm.logoUrl && !previewLogoBroken ? (
                <img
                  src={brandForm.logoUrl}
                  alt={brandForm.name || 'Store logo'}
                  referrerPolicy="no-referrer"
                  onError={() => setPreviewLogoBroken(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ShieldCodLogo size="lg" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-display text-lg font-bold text-slate-900">
                {brandForm.name || 'Your Store Name'}
              </p>
              <p className="text-sm text-slate-600">
                {brandForm.tagline ||
                  'Verified Cash-on-Delivery Checkout Confirmation'}
              </p>
              {brandForm.about && (
                <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-500">
                  {brandForm.about}
                </p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                {brandForm.supportPhone && (
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Phone className="h-3 w-3" />
                    {brandForm.supportPhone}
                  </span>
                )}
                {brandForm.websiteUrl && (
                  <span className="inline-flex items-center gap-1">
                    <Globe className="h-3 w-3" />
                    {brandForm.websiteUrl}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="shrink-0">
            <span
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-white whitespace-nowrap"
              style={{ backgroundColor: previewColor }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Confirm COD Order
            </span>
          </div>
        </div>
      </div>

      {/* Two-Column Profile + Store Branding Editors */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* User Profile & Display Picture */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <UserRound className="h-4 w-4 text-slate-700" />
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Your Profile &amp; Display Picture
              </h2>
              <p className="text-xs text-slate-500">
                Shown in your workspace sidebar and audit activity log
              </p>
            </div>
          </div>

          {profileNotice && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              {profileNotice}
            </div>
          )}
          {profileError && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {profileError}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <ImageUploadField
              id="profile-avatar"
              label="Display Picture (DP)"
              hint="Upload PNG/JPG/WebP (auto-resized to 256px) or paste an https:// photo URL"
              value={profileForm.avatarUrl}
              onChange={(nextUrl) =>
                setProfileForm((prev) => ({ ...prev, avatarUrl: nextUrl }))
              }
              shape="circle"
              fallback={
                googlePhotoUrl ? (
                  <img
                    src={googlePhotoUrl}
                    alt={profileForm.name || 'Google profile'}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-display text-sm font-bold text-slate-700">
                    {avatarInitials}
                  </span>
                )
              }
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-medium text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="profile-name"
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, name: e.target.value })
                  }
                  required
                  maxLength={100}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-title"
                  className="block text-xs font-medium text-slate-700"
                >
                  Role / Title
                </label>
                <input
                  id="profile-title"
                  value={profileForm.jobTitle}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, jobTitle: e.target.value })
                  }
                  placeholder="Founder & Ops Lead"
                  maxLength={100}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-xs font-medium text-slate-700"
                >
                  Account Email
                </label>
                <input
                  id="profile-email"
                  value={profile.email}
                  readOnly
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-xs font-medium text-slate-700"
                >
                  Direct Phone / WhatsApp
                </label>
                <input
                  id="profile-phone"
                  value={profileForm.phone}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, phone: e.target.value })
                  }
                  placeholder="+92 300 1234567"
                  maxLength={32}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-bio"
                className="block text-xs font-medium text-slate-700"
              >
                About You
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                value={profileForm.bio}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, bio: e.target.value })
                }
                placeholder="Managing daily COD dispatch, courier manifests, and buyer verification."
                maxLength={400}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98] disabled:opacity-60"
            >
              {profileSaving ? 'Saving Profile...' : 'Save Profile'}
            </button>
          </form>
        </div>

        {/* Store Logo, Name, About & Brand Identity */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <Store className="h-4 w-4 text-slate-700" />
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Store Logo, About &amp; Branding
              </h2>
              <p className="text-xs text-slate-500">
                Displayed on your workspace and 1-tap customer verification
                pages
              </p>
            </div>
          </div>

          {brandNotice && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              {brandNotice}
            </div>
          )}
          {brandError && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {brandError}
            </div>
          )}

          <form onSubmit={handleSaveBranding} className="mt-5 space-y-4">
            <ImageUploadField
              id="store-logo"
              label="Store Brand Logo"
              hint="Square PNG/JPG/WebP logo or https:// URL shown to buyers during checkout confirmation"
              value={brandForm.logoUrl}
              onChange={(nextUrl) => {
                setPreviewLogoBroken(false);
                setBrandForm((prev) => ({ ...prev, logoUrl: nextUrl }));
              }}
              shape="rounded"
              fallback={<ShieldCodLogo size="lg" />}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="brand-store-name"
                  className="block text-xs font-medium text-slate-700"
                >
                  Store / Brand Name
                </label>
                <input
                  id="brand-store-name"
                  value={brandForm.name}
                  onChange={(e) =>
                    setBrandForm({ ...brandForm, name: e.target.value })
                  }
                  required
                  maxLength={120}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="brand-tagline"
                  className="block text-xs font-medium text-slate-700"
                >
                  Brand Tagline
                </label>
                <input
                  id="brand-tagline"
                  value={brandForm.tagline}
                  onChange={(e) =>
                    setBrandForm({ ...brandForm, tagline: e.target.value })
                  }
                  placeholder="24-Hour Nationwide COD Dispatch"
                  maxLength={140}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="brand-about"
                className="block text-xs font-medium text-slate-700"
              >
                About Store / Trust Note for Buyers
              </label>
              <textarea
                id="brand-about"
                rows={3}
                value={brandForm.about}
                onChange={(e) =>
                  setBrandForm({ ...brandForm, about: e.target.value })
                }
                placeholder="Thank you for shopping with us. Please confirm your street address and 4-digit OTP below so our courier dispatches your parcel today."
                maxLength={800}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="brand-support-phone"
                  className="block text-xs font-medium text-slate-700"
                >
                  Support WhatsApp / Phone
                </label>
                <input
                  id="brand-support-phone"
                  value={brandForm.supportPhone}
                  onChange={(e) =>
                    setBrandForm({ ...brandForm, supportPhone: e.target.value })
                  }
                  placeholder="+92 321 0000000"
                  maxLength={32}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="brand-support-email"
                  className="block text-xs font-medium text-slate-700"
                >
                  Support Email
                </label>
                <input
                  id="brand-support-email"
                  type="email"
                  value={brandForm.supportEmail}
                  onChange={(e) =>
                    setBrandForm({ ...brandForm, supportEmail: e.target.value })
                  }
                  placeholder="support@yourstore.com"
                  maxLength={120}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="brand-website"
                  className="block text-xs font-medium text-slate-700"
                >
                  Store Website
                </label>
                <input
                  id="brand-website"
                  type="url"
                  value={brandForm.websiteUrl}
                  onChange={(e) =>
                    setBrandForm({ ...brandForm, websiteUrl: e.target.value })
                  }
                  placeholder="https://yourstore.com"
                  maxLength={300}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700">
                Portal Accent Color
              </span>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {BRAND_SWATCHES.map((swatch) => {
                  const selected =
                    brandForm.brandColor.toUpperCase() === swatch.hex;
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.label}
                      aria-label={`Select ${swatch.label}`}
                      onClick={() => {
                        playTap();
                        setBrandForm({ ...brandForm, brandColor: swatch.hex });
                      }}
                      className={`h-8 w-8 rounded-lg border transition-transform ${
                        selected
                          ? 'scale-105 border-slate-900 ring-2 ring-slate-900 ring-offset-1'
                          : 'border-slate-200 hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
                <input
                  aria-label="Custom brand hex color"
                  value={brandForm.brandColor}
                  onChange={(e) =>
                    setBrandForm({ ...brandForm, brandColor: e.target.value })
                  }
                  maxLength={7}
                  className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={brandSaving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98] disabled:opacity-60"
            >
              {brandSaving ? 'Saving Branding...' : 'Save Store Branding'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
