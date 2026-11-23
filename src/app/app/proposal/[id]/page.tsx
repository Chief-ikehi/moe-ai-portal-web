'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHead } from '@/components/page-head';
import { Icon } from '@/components/icon';
import { CoverPicker } from '@/components/cover-picker';
import { coverImageUrl, type CoverId } from '@/lib/covers';
import { api } from '@/lib/api-client';

type ProposalDetail = {
  id: string;
  title: string;
  message: string;
  status: string;
  coverKey: string;
  schoolIds: string[];
  openCount: number;
  student: { id: string; name: string; phone?: string | null; stage?: number };
  author?: { displayName: string; agency: string | null };
};

export default function ProposalEditorPage() {
  const { id } = useParams<{ id: string }>();
  const editQuery = useSearchParams().get('edit') === '1';
  const qc = useQueryClient();
  const [editing, setEditing] = useState(editQuery);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [cover, setCover] = useState<CoverId>('oxford-spires-dusk');
  const [schoolIds, setSchoolIds] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['proposal', id],
    queryFn: () => api.proposal(id) as Promise<ProposalDetail>,
  });
  const schools = useQuery({
    queryKey: ['schools', 'proposal'],
    queryFn: () => api.schools(),
    enabled: !!data,
  });

  useEffect(() => {
    if (!data) return;
    setTitle(data.title);
    setMessage(data.message);
    setCover((data.coverKey as CoverId) || 'oxford-spires-dusk');
    setSchoolIds(data.schoolIds ?? []);
  }, [data]);

  if (isLoading) return <p className="mut">Loading…</p>;
  if (!data) return <p className="mut">Proposal not found.</p>;

  const familyUrl = typeof window !== 'undefined' ? `${window.location.origin}/p/${id}` : `/p/${id}`;
  const named = (schools.data?.items ?? []).filter((s) => schoolIds.includes(s.id));
  const coverUrl = coverImageUrl(cover);
  const first = data.student.name.split(' ')[0];

  async function save() {
    await api.updateProposal(id, { title, message, coverKey: cover, schoolIds, status: data!.status });
    await qc.invalidateQueries({ queryKey: ['proposal', id] });
    setEditing(false);
  }

  async function markSent() {
    if (data.status !== 'Draft') return;
    await api.updateProposal(id, { status: 'Sent' });
    if ((data.student.stage ?? 0) < 4) {
      await api.updateStage(data.student.id, 4, 'Proposal shared with the family');
    }
    await qc.invalidateQueries({ queryKey: ['proposal', id] });
  }

  const preview = (
    <div className="pv">
      <div
        className="dk"
        style={{
          background: `linear-gradient(rgba(17,15,8,.62),rgba(17,15,8,.86)), url('${coverUrl}') center/cover`,
          padding: 28,
          borderRadius: 16,
          minHeight: 280,
        }}
      >
        <p className="eye" style={{ color: 'var(--rm-text-on-ink-muted)' }}>
          For {data.student.name}
        </p>
        <h1 className="gt">{title}</h1>
        <p>{message.slice(0, 160)}</p>
        <div style={{ margin: '14px 0' }}>
          <b>{data.author?.displayName}</b>
          <p className="sm mut">{data.author?.agency || 'Morgan Oxford Education'}</p>
        </div>
        <Link className="btn g s" href={`/p/${id}`} target="_blank">
          <Icon name="eye" />
          Family view
        </Link>
      </div>
      <div className="wa" style={{ display: 'flex', gap: 12, marginTop: 12, alignItems: 'center' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={coverUrl} alt="" width={72} height={48} style={{ objectFit: 'cover', borderRadius: 8 }} />
        <div>
          <b>{title}</b>
          <div className="sm mut">{familyUrl.replace(/^https?:\/\//, '')}</div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <PageHead
        title={data.title}
        subtitle={`${data.student.name} · ${schoolIds.length} schools · ${data.status}${data.openCount ? ` · opened ${data.openCount}×` : ''}`}
        actions={
          <>
            <Link className="btn o" href="/app/proposals">
              <Icon name="arrow-left" />
              Proposals
            </Link>
            <button
              type="button"
              className={`btn ${editing ? 'g' : ''}`}
              onClick={() => (editing ? void save() : setEditing(true))}
            >
              <Icon name={editing ? 'check' : 'edit'} />
              {editing ? 'Done' : 'Edit'}
            </button>
          </>
        }
      />

      {editing ? (
        <div className="grid g2">
          <div className="card">
            <div className="f">
              <div>
                <label>Title</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div>
                <label>Personal message</label>
                <textarea value={message} onChange={(e) => setMessage(e.target.value)} />
              </div>
              <div>
                <label>Cover image</label>
                <CoverPicker value={cover} onChange={setCover} />
              </div>
              <div>
                <label>Schools in this proposal</label>
                {named.map((s) => (
                  <div key={s.id} className="row sp" style={{ padding: '8px 0', borderBottom: '1px solid var(--rm-border-hairline)', flexWrap: 'nowrap' }}>
                    <span>
                      {s.name} <span className="tag d">{s.partnership}</span>
                    </span>
                    <button
                      type="button"
                      className="ib w"
                      aria-label="Remove"
                      onClick={() => setSchoolIds((ids) => ids.filter((x) => x !== s.id))}
                    >
                      <Icon name="trash" />
                    </button>
                  </div>
                ))}
                {!named.length ? <p className="sm mut">No schools yet.</p> : null}
                <Link className="sm" href={`/app/search/${data.student.id}`} style={{ display: 'inline-block', marginTop: 8 }}>
                  Add schools from the AI search
                </Link>
              </div>
              <p className="sm mut">
                Agent name, contact and logo come from <Link href="/app/brand">My branding</Link>.
              </p>
            </div>
          </div>
          <div>{preview}</div>
        </div>
      ) : (
        <>
          <div className="grid g2" style={{ marginBottom: 24 }}>
            <div>{preview}</div>
            <div className="card">
              <h3>Share</h3>
              <p className="sm mut" style={{ margin: '6px 0 16px' }}>
                Send it to {first}’s family. Sharing moves a draft to Sent.
              </p>
              <div className="row">
                <a
                  className="btn"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://wa.me/${(data.student.phone ?? '').replace(/\D/g, '')}?text=${encodeURIComponent(`${title} — ${familyUrl}`)}`}
                  onClick={() => void markSent()}
                >
                  <Icon name="chat" />
                  WhatsApp
                </a>
                <button
                  type="button"
                  className="btn o"
                  onClick={() => {
                    void navigator.clipboard.writeText(familyUrl);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                    void markSent();
                  }}
                >
                  <Icon name="link" />
                  {copied ? 'Copied' : 'Copy link'}
                </button>
                <a
                  className="btn o"
                  href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(familyUrl)}`}
                  onClick={() => void markSent()}
                >
                  <Icon name="mail" />
                  Email
                </a>
                <button
                  type="button"
                  className="btn o"
                  onClick={() => {
                    void markSent();
                    window.open(`/p/${id}`, '_blank');
                  }}
                >
                  <Icon name="download" />
                  PDF
                </button>
              </div>
            </div>
          </div>
          <div className="card">
            <h3>Schools</h3>
            {named.map((s) => (
              <div key={s.id} className="row sp" style={{ padding: '10px 0', borderBottom: '1px solid var(--rm-border-hairline)' }}>
                <b>{s.name}</b>
                <span className="sm mut">{s.partnership} · {(s.countries ?? []).join(', ')}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
