'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { RmMark } from '@/components/rm-mark';
import { coverImageUrl } from '@/lib/covers';
import { api } from '@/lib/api-client';

export default function FamilyProposalPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-proposal', id],
    queryFn: () => api.publicProposal(id),
    retry: false,
  });

  if (isLoading) return <p className="mut pub">Loading proposal…</p>;
  if (isError || !data) {
    return (
      <div className="pub">
        <div className="card afm">
          <h2>This proposal is no longer available</h2>
          <p className="mut" style={{ marginTop: 8 }}>
            Ask your counsellor for an updated link.
          </p>
        </div>
      </div>
    );
  }

  const { proposal, schools } = data;
  const author = proposal.author;
  const family = proposal.student.name.split(' ').filter(Boolean).pop();
  const cover = coverImageUrl(proposal.coverKey);
  const countries = new Set(schools.flatMap((s) => s.countries ?? []));
  const fees = schools.map((s) => s.feeUsdLo).filter((n): n is number => n != null);
  const lowest = fees.length ? `$${Math.min(...fees).toLocaleString('en')}` : '—';

  return (
    <div className="fam">
      <section className="hero dk">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="c" src={cover} alt="" />
        <div className="wave">
          <i />
          <i />
          <i />
        </div>
        <div className="row" style={{ gap: 14, marginBottom: 26 }}>
          <RmMark size={54} variant="gold" />
          {author.agency ? (
            <span className="tag" style={{ background: 'rgba(250,249,244,.1)', color: 'var(--rm-text-on-ink)' }}>
              Presented by {author.agency}
            </span>
          ) : null}
        </div>
        <p className="eye" style={{ color: 'var(--rm-text-on-ink-muted)' }}>
          Prepared for the {family} family
        </p>
        <h1 className="gt">{proposal.title}</h1>
        <p>
          From {author.displayName}
          {author.agency
            ? `, ${author.agency}, in partnership with Morgan Oxford Education`
            : ', your counsellor at Morgan Oxford Education'}
          .
        </p>
        <a className="btn g" style={{ width: 'max-content' }} href="#options">
          See your options
        </a>
      </section>
      <section className="sec">
        <p className="quote">{proposal.message}</p>
        <div style={{ marginTop: 26 }}>
          <b>{author.displayName}</b>
          <p className="mut">{author.agency || 'Morgan Oxford Education'}</p>
          {author.branding?.signOff ? (
            <p className="mut" style={{ marginTop: 10 }}>
              {author.branding.signOff}
            </p>
          ) : null}
        </div>
      </section>
      <section className="sec dk" style={{ textAlign: 'center' }}>
        <div className="wave">
          <i />
          <i />
        </div>
        <p className="eye" style={{ color: 'var(--rm-text-on-ink-muted)' }}>
          At a glance
        </p>
        <div className="grid g3" style={{ marginTop: 30 }}>
          <div>
            <div className="big gt" style={{ margin: 'auto' }}>
              {schools.length}
            </div>
            <p style={{ color: 'var(--rm-text-on-ink-muted)' }}>schools chosen for you</p>
          </div>
          <div>
            <div className="big gt" style={{ margin: 'auto' }}>
              {lowest}
            </div>
            <p style={{ color: 'var(--rm-text-on-ink-muted)' }}>lowest yearly fee</p>
          </div>
          <div>
            <div className="big gt" style={{ margin: 'auto' }}>
              {countries.size}
            </div>
            <p style={{ color: 'var(--rm-text-on-ink-muted)' }}>countries</p>
          </div>
        </div>
      </section>
      <div id="options">
        {schools.map((s, k) => (
          <section key={s.id} className="sec">
            <p className="eye">
              {String(k + 1).padStart(2, '0')} · {(s.countries ?? []).join(' / ')}
            </p>
            <h2 className="big gtd" style={{ margin: '10px 0 18px' }}>
              {s.name}
            </h2>
            <p style={{ fontSize: 18 }}>{s.overview || s.partnership}</p>
            <p className="mut" style={{ marginTop: 12 }}>
              {s.intlFeeHeadline || 'Fee to confirm'} · {s.partnership}
            </p>
          </section>
        ))}
      </div>
      <button type="button" className="btn o" style={{ margin: '0 8vw 48px' }} onClick={() => window.print()}>
        Print or save as PDF
      </button>
    </div>
  );
}
