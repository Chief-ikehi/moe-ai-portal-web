'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHead } from '@/components/page-head';
import { Icon } from '@/components/icon';
import { CoverPicker } from '@/components/cover-picker';
import { coverImageUrl } from '@/lib/covers';
import { api } from '@/lib/api-client';
import { clipText, hiddenFact } from '@/lib/school-profile';
import {
  convertUsd,
  FEE_CURRENCIES,
  formatMoney,
  type FeeCurrency,
} from '@/lib/fee-display';

type ProposalSchool = {
  id: string;
  name: string;
  partnership: string;
  countries: string[];
  location: string | null;
  feeUsdLo: number | null;
  feeUsdHi: number | null;
  tuitionPeriod: string | null;
  intake: string | null;
  entryRequirements: string | null;
  deadline: string | null;
  overview: string | null;
  courses: string[];
  scholarships: string | null;
  verifyLink: string | null;
  dataConfidence: string | null;
  confidenceScore: number;
};

type ProposalBrand = {
  name: string;
  title: string;
  whatsapp: string;
  email: string;
  agency: string;
  signOff: string;
  logoUrl: string | null;
};

type ProposalDetail = {
  id: string;
  title: string;
  message: string;
  status: string;
  coverKey: string;
  coverUrl?: string | null;
  schoolIds: string[];
  schools?: ProposalSchool[];
  branding?: ProposalBrand | null;
  openCount: number;
  student: {
    id: string;
    name: string;
    phone?: string | null;
    stage?: number;
    budgetCurrency?: string | null;
  };
  author?: { displayName: string; agency: string | null };
};

export default function ProposalEditorPage() {
  const { id } = useParams<{ id: string }>();
  const editQuery = useSearchParams().get('edit') === '1';
  const qc = useQueryClient();
  const [editing, setEditing] = useState(editQuery);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [cover, setCover] = useState('oxford-spires-dusk');
  const [uploadedCover, setUploadedCover] = useState<string | null>(null);
  const [schoolIds, setSchoolIds] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['proposal', id],
    queryFn: () => api.proposal(id) as Promise<ProposalDetail>,
  });
  useEffect(() => {
    if (!data) return;
    setTitle(data.title);
    setMessage(data.message);
    setCover(data.coverKey || 'oxford-spires-dusk');
    setUploadedCover(data.coverUrl ?? null);
    setSchoolIds(data.schoolIds ?? []);
  }, [data]);

  if (isLoading) return <p className="mut">Loading…</p>;
  if (!data) return <p className="mut">Proposal not found.</p>;

  const familyUrl = typeof window !== 'undefined' ? `${window.location.origin}/p/${id}` : `/p/${id}`;
  const named = (data.schools ?? []).filter((s) => schoolIds.includes(s.id));
  const brand = data.branding;
  const coverUrl = coverImageUrl(cover, uploadedCover);
  const first = data.student.name.split(' ')[0];

  async function save() {
    await api.updateProposal(id, { title, message, coverKey: cover, schoolIds, status: data!.status });
    await qc.invalidateQueries({ queryKey: ['proposal', id] });
    setEditing(false);
  }

  async function markSent() {
    if (!data || data.status !== 'Draft') return;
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
        <p style={{ marginTop: 10, maxWidth: 460 }}>{message}</p>
        <div className="agent" style={{ margin: '16px 0' }}>
          <div className="ph">
            {brand?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brand.logoUrl} alt="" />
            ) : (
              (brand?.name || data.author?.displayName || 'M')
                .split(' ')
                .map((part) => part[0])
                .slice(0, 2)
                .join('')
            )}
          </div>
          <div>
            <b>{brand?.name || data.author?.displayName}</b>
            <div className="sm" style={{ color: 'var(--rm-text-on-ink-muted)' }}>
              {brand?.title || 'Counsellor'}
              {' · '}
              {brand?.agency || 'Morgan Oxford Education'}
            </div>
            {brand?.whatsapp ? (
              <div className="sm" style={{ color: 'var(--rm-text-on-ink-muted)' }}>
                WhatsApp {brand.whatsapp}
              </div>
            ) : null}
          </div>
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
          <SchoolComparison
            schools={named}
            currency={
              FEE_CURRENCIES.includes(data.student.budgetCurrency as FeeCurrency)
                ? (data.student.budgetCurrency as FeeCurrency)
                : 'USD'
            }
          />
        </>
      )}
    </>
  );
}

function SchoolComparison({
  schools,
  currency,
}: {
  schools: ProposalSchool[];
  currency: FeeCurrency;
}) {
  if (!schools.length) return <p className="mut">No schools yet.</p>;
  const fees = schools.map((s) => s.feeUsdLo).filter((n): n is number => n != null && n > 0);
  const lowest = fees.length ? Math.min(...fees) : null;

  function money(usd: number) {
    return `${formatMoney(convertUsd(usd, currency), currency)} ${currency}`;
  }

  function feeCell(school: ProposalSchool) {
    if (!school.feeUsdLo) return <span className="mut">To confirm</span>;
    const hi = school.feeUsdHi && school.feeUsdHi !== school.feeUsdLo ? school.feeUsdHi : null;
    const text = hi ? `${money(school.feeUsdLo)} – ${money(hi)}` : money(school.feeUsdLo);
    return (
      <>
        <b>{text}</b>
        {school.feeUsdLo === lowest ? <span className="tag d"> Lowest</span> : null}
      </>
    );
  }

  const rows: { label: string; cell: (school: ProposalSchool) => ReactNode }[] = [
    {
      label: 'Country and location',
      cell: (s) => (
        <>
          {(s.countries ?? []).join(' / ') || '—'}
          <br />
          <span className="sm mut">{s.location || '—'}</span>
        </>
      ),
    },
    {
      label: 'Partnership',
      cell: (s) => <span className={`tag ${s.partnership === 'Direct' ? 'd' : ''}`}>{s.partnership}</span>,
    },
    { label: 'Yearly fee range', cell: feeCell },
    {
      label: 'Intake',
      cell: (s) =>
        hiddenFact(s.intake) ? <span className="mut">To be confirmed</span> : clipText(s.intake ?? '', 110),
    },
    {
      label: 'Entry requirements',
      cell: (s) =>
        hiddenFact(s.entryRequirements) ? (
          <span className="mut">To be confirmed</span>
        ) : (
          clipText(s.entryRequirements ?? '', 160)
        ),
    },
    {
      label: 'Application deadline',
      cell: (s) =>
        hiddenFact(s.deadline) ? <span className="mut">To be confirmed</span> : s.deadline,
    },
    {
      label: 'School history',
      cell: (s) =>
        hiddenFact(s.overview) ? <span className="mut">—</span> : clipText(s.overview ?? '', 190),
    },
    {
      label: 'Programme history',
      cell: (s) =>
        s.courses?.length ? (
          s.courses.slice(0, 3).map((course) => <div key={course}>· {clipText(course, 90)}</div>)
        ) : (
          <span className="mut">—</span>
        ),
    },
    {
      label: 'Scholarships',
      cell: (s) =>
        hiddenFact(s.scholarships) ? (
          <span className="mut">None found</span>
        ) : (
          clipText(s.scholarships ?? '', 130)
        ),
    },
    {
      label: 'Data check',
      cell: (s) => (
        <span className="tag">
          {s.verifyLink || (s.confidenceScore ?? 0) >= 90
            ? 'Official'
            : (s.confidenceScore ?? 0) >= 65
              ? 'Partly confirmed'
              : 'To confirm with the school'}
        </span>
      ),
    },
  ];

  return (
    <>
      <div className="cmp card" style={{ padding: 0 }} tabIndex={0} role="region" aria-label="Comparison of schools">
        <table>
          <thead>
            <tr>
              <th />
              {schools.map((school) => (
                <th key={school.id}>
                  <h3 style={{ color: 'var(--rm-text)', whiteSpace: 'normal' }}>{school.name}</h3>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <td>{row.label}</td>
                {schools.map((school) => (
                  <td key={school.id}>{row.cell(school)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="sm mut" style={{ marginTop: 10 }}>
        Fees shown in {currency}, converted from each school&apos;s published price.
      </p>
    </>
  );
}
