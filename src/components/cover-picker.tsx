import { useState } from 'react';
import Image from 'next/image';
import { Icon } from './icon';
import { COVER_LIBRARY, CoverId } from '@/lib/covers';
import { api } from '@/lib/api-client';

type Props = {
  value: string;
  uploadedUrl?: string | null;
  onChange?: (id: string) => void;
  onUploaded?: (cover: { coverKey: string; coverUrl: string }) => void;
};

export function CoverPicker({ value, uploadedUrl, onChange, onUploaded }: Props) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const custom = value.startsWith('r2:');

  async function upload(file: File) {
    setBusy(true);
    setError('');
    try {
      const contentBase64 = await readFile(file);
      const saved = await api.uploadCover({
        contentBase64,
        mimeType: file.type || 'image/jpeg',
      });
      onUploaded?.(saved);
      onChange?.(saved.coverKey);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cover upload failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="covers">
        {custom && uploadedUrl ? (
          <button
            type="button"
            className="on"
            aria-label="Uploaded cover"
            onClick={() => onChange?.(value)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={uploadedUrl} alt="" />
          </button>
        ) : null}
        {COVER_LIBRARY.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={value === id ? 'on' : ''}
            aria-label={label}
            onClick={() => onChange?.(id)}
          >
            <Image
              src={`/assets/img/${id}-1600.webp`}
              alt=""
              width={160}
              height={100}
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />
          </button>
        ))}
        <label
          className="covers up"
          style={{
            borderRadius: 14,
            cursor: 'pointer',
            aspectRatio: '16/10',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <Icon name="upload" />
          <span>{busy ? 'Uploading…' : 'Upload cover'}</span>
          <input
            className="sr"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void upload(file);
            }}
          />
        </label>
      </div>
      {error ? (
        <p className="sm" style={{ color: '#8a3b2b', marginTop: 8 }}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

function readFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read that image.'));
    reader.readAsDataURL(file);
  });
}

export type { CoverId };
