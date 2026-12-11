const SAFE_RASTER_DATA_URI =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]{1,450000}$/;

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export function isSafeImageSource(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('data:')) {
    return SAFE_RASTER_DATA_URI.test(trimmed);
  }
  if (trimmed.length > 512) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeWebsiteUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.length > 300) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidHexColor(value: string): boolean {
  return HEX_COLOR_RE.test(value.trim());
}

export function normalizeBrandColor(value?: string | null): string {
  const trimmed = (value || '').trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed : '#0F172A';
}
