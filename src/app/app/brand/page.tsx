'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { PageHead } from '@/components/page-head';
import { Icon } from '@/components/icon';
import { CoverPicker } from '@/components/cover-picker';
import { coverImageUrl } from '@/lib/covers';
import { useAuth } from '@/components/auth-provider';
import { api } from '@/lib/api-client';
import { LogoCropper } from '@/components/logo-cropper';

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read the logo.'));
    reader.readAsDataURL(blob);
  });
}

function withNigeriaCode(value: string) {
  const rest = value.trim().replace(/^\+?234\s*/, '');
  return rest ? `+234 ${rest}` : '+234';
}

export default function BrandingPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['branding'],
    queryFn: () => api.branding(),
  });

  const [title, setTitle] = useState('');
  const [whatsapp, setWhatsapp] = useState('+234');
  const [email, setEmail] = useState('');
  const [agency, setAgency] = useState('');
  const [signOff, setSignOff] = useState('');
  const [cover, setCover] = useState('oxford-spires-dusk');
  const [uploadedCover, setUploadedCover] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [logoError, setLogoError] = useState('');
  const [editor, setEditor] = useState<{ src: string; original: string; mime: string } | null>(
    null,
  );
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data) {
      setTitle(data.title ?? '');
      setWhatsapp(withNigeriaCode(data.whatsapp ?? ''));
      setEmail(data.email ?? user?.email ?? '');
      setAgency(data.agency ?? user?.agency ?? '');
      setSignOff(data.signOff ?? '');
      if (data.defaultCover) setCover(data.defaultCover);
      setUploadedCover(data.coverUrl ?? null);
      setLogoUrl(data.logoUrl ?? null);
    } else if (user) {
      setEmail(user.email);
      setAgency(user.agency ?? '');
    }
  }, [data, user]);

  const save = useMutation({
    mutationFn: () =>
      api.updateBranding({
        title,
        whatsapp,
        email,
        agency,
        signOff,
        defaultCover: cover,
      }),
    onSuccess: () => {
      setSaved(true);
      qc.invalidateQueries({ queryKey: ['branding'] });
      setTimeout(() => setSaved(false), 2500);
    },
  });

  const uploadLogo = useMutation({
    mutationFn: (body: {
      contentBase64: string;
      mimeType: string;
      originalBase64?: string;
      originalMimeType?: string;
    }) => api.uploadLogo(body),
    onSuccess: (row) => {
      setLogoUrl(row.logoUrl ?? null);
      setLogoError('');
      setEditor(null);
    },
    onError: (err: Error) => setLogoError(err.message || 'Logo upload failed.'),
  });

  function openFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const original = String(reader.result ?? '');
      setLogoError('');
      setEditor({ src: original, original, mime: file.type || 'image/jpeg' });
    };
    reader.readAsDataURL(file);
  }

  async function openSavedLogo() {
    try {
      const blob = await api.logoOriginalBlob();
      const original = await blobToDataUrl(blob);
      setLogoError('');
      setEditor({ src: original, original, mime: blob.type || 'image/png' });
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Could not open the logo.');
    }
  }

  const coverUrl = coverImageUrl(cover, uploadedCover);
  const displayName = user?.displayName ?? '';

  return (
    <>
      <PageHead
        title="My branding"
        subtitle="Your name, contact, logo and default cover appear on every proposal you send."
        actions={
          <button
            type="button"
            className="btn"
            disabled={save.isPending || isLoading}
            onClick={() => save.mutate()}
          >
            {saved ? 'Saved' : 'Save branding'}
          </button>
        }
      />
      <div className="grid g2">
        <div className="card">
          <div className="f">
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <div>
                <label>Name on proposals</label>
                <input value={displayName} readOnly />
              </div>
              <div>
                <label>Title</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
            </div>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <div>
                <label>WhatsApp number</label>
                <div style={{ display: 'flex', alignItems: 'stretch' }}>
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: '0 14px',
                      border: '1px solid var(--rm-border-interactive)',
                      borderRight: 0,
                      borderRadius: '12px 0 0 12px',
                      background: 'var(--rm-surface-sunken)',
                      flex: 'none',
                    }}
                  >
                    +234
                  </span>
                  <input
                    type="tel"
                    value={whatsapp.replace(/^\+234\s*/, '')}
                    onChange={(e) => setWhatsapp(withNigeriaCode(e.target.value))}
                    placeholder="801 234 5678"
                    style={{
                      width: 0,
                      flex: 1,
                      borderRadius: '0 12px 12px 0',
                    }}
                  />
                </div>
              </div>
              <div>
                <label>Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label>Agency name (agents only)</label>
              <input
                value={agency}
                onChange={(e) => setAgency(e.target.value)}
                placeholder="Leave empty for Morgan Oxford Education"
              />
            </div>
            <div>
              <label>Sign-off</label>
              <input
                value={signOff}
                onChange={(e) => setSignOff(e.target.value)}
                placeholder="Warm regards, …"
              />
            </div>
            <div>
              <label>Photo or agency logo</label>
              <label className="drop" style={{ padding: 18 }}>
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoUrl}
                    alt="Your logo"
                    style={{ maxHeight: 72, maxWidth: 180, objectFit: 'contain' }}
                  />
                ) : (
                  <Icon name="upload" />
                )}
                <span className="sm mut">
                  {uploadLogo.isPending
                    ? 'Uploading…'
                    : 'This logo appears on the proposals you send. JPG or PNG, up to 2 MB.'}
                </span>
                <input
                  className="sr"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  disabled={uploadLogo.isPending}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) openFile(file);
                  }}
                />
              </label>
              {logoError ? (
                <p className="sm" style={{ color: '#8a3b2b', marginTop: 8 }}>
                  {logoError}
                </p>
              ) : null}
            </div>
            <div>
              <label>Default cover for new proposals</label>
              <CoverPicker
                value={cover}
                uploadedUrl={uploadedCover}
                onChange={setCover}
                onUploaded={(saved) => {
                  setCover(saved.coverKey);
                  setUploadedCover(saved.coverUrl);
                }}
              />
            </div>
          </div>
        </div>
        <div>
          <p className="eye" style={{ marginBottom: 10 }}>
            Preview
          </p>
          <div className="pv">
            <div
              className="dk"
              style={{
                background: `linear-gradient(rgba(17,15,8,.55),rgba(17,15,8,.82)), url('${coverUrl}') center/cover`,
                padding: 28,
                borderRadius: 16,
                minHeight: 340,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <p className="eye" style={{ color: 'var(--rm-text-on-ink-muted)' }}>
                Morgan Oxford Education
              </p>
              <h2
                className="gt"
                style={{ fontSize: 32, lineHeight: 1.15, marginTop: 12, maxWidth: 420 }}
              >
                University options for your family
              </h2>
              <div
                style={{
                  marginTop: 'auto',
                  paddingTop: 28,
                  display: 'flex',
                  gap: 16,
                  alignItems: 'center',
                }}
              >
                {logoUrl ? (
                  <button
                    type="button"
                    onClick={() => void openSavedLogo()}
                    aria-label="Reposition logo"
                    style={{
                      padding: 0,
                      border: 0,
                      background: 'transparent',
                      cursor: 'pointer',
                      flex: 'none',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={logoUrl}
                      alt=""
                      style={{
                        width: 64,
                        height: 64,
                        objectFit: 'contain',
                        borderRadius: 14,
                        background: '#fff',
                        padding: 6,
                        display: 'block',
                      }}
                    />
                  </button>
                ) : null}
                <div style={{ display: 'grid', gap: 2, minWidth: 0 }}>
                  <b style={{ fontSize: 18, lineHeight: 1.25 }}>{displayName}</b>
                  <span style={{ color: 'var(--rm-text-on-ink-muted)', fontSize: 14 }}>
                    {title || user?.role}
                  </span>
                  <span
                    style={{
                      color: 'var(--rm-text-on-ink)',
                      fontSize: 14,
                      marginTop: 6,
                    }}
                  >
                    {whatsapp}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {editor ? (
        <LogoCropper
          src={editor.src}
          busy={uploadLogo.isPending}
          onCancel={() => {
            if (!uploadLogo.isPending) setEditor(null);
          }}
          onUse={(png) =>
            uploadLogo.mutate({
              contentBase64: png,
              mimeType: 'image/png',
              originalBase64: editor.original,
              originalMimeType: editor.mime,
            })
          }
        />
      ) : null}
    </>
  );
}