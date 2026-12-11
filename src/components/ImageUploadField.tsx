import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { isSafeImageSource } from '../lib/validators.ts';

interface ImageUploadFieldProps {
  id: string;
  label: string;
  hint: string;
  value: string;
  onChange: (nextValue: string) => void;
  fallback: ReactNode;
  shape?: 'circle' | 'rounded';
}

function resizeImageToDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Empty image file.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const maxSide = 256;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const webp = canvas.toDataURL('image/webp', 0.88);
        const output = webp.startsWith('data:image/webp')
          ? webp
          : canvas.toDataURL('image/png');
        resolve(output);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function ImageUploadField({
  id,
  label,
  hint,
  value,
  onChange,
  fallback,
  shape = 'rounded',
}: ImageUploadFieldProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [imgBroken, setImgBroken] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const validSource = Boolean(value.trim()) && isSafeImageSource(value) && !imgBroken;
  const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-xl';

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError('');
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      setUploadError('Please upload a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Please choose an image smaller than 5 MB.');
      return;
    }

    try {
      const dataUri = await resizeImageToDataUri(file);
      if (!isSafeImageSource(dataUri)) {
        setUploadError('Processed image exceeded size limit. Try a smaller file.');
        return;
      }
      setImgBroken(false);
      onChange(dataUri);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed.');
    }
  }

  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-slate-700">
        {label}
      </label>
      <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div
          className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden border border-slate-200 bg-slate-50 ${radiusClass}`}
        >
          {validSource ? (
            <img
              src={value}
              alt={label}
              referrerPolicy="no-referrer"
              onError={() => setImgBroken(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            fallback
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileSelect}
              className="sr-only"
              aria-label={`Upload ${label}`}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Image
            </button>
            {value && (
              <button
                type="button"
                onClick={() => {
                  setImgBroken(false);
                  setUploadError('');
                  onChange('');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 whitespace-nowrap hover:border-red-200 hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            )}
          </div>

          <input
            id={id}
            type="url"
            value={value.startsWith('data:') ? '' : value}
            onChange={(e) => {
              setImgBroken(false);
              setUploadError('');
              onChange(e.target.value);
            }}
            placeholder={
              value.startsWith('data:')
                ? 'Custom image uploaded (or paste https:// URL to replace)'
                : 'https://example.com/logo.png'
            }
            className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
          />
          <p className="text-xs text-slate-500">{hint}</p>
          {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}
        </div>
      </div>
    </div>
  );
}
