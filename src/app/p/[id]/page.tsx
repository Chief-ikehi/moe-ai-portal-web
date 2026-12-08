'use client';

import type { ReactNode } from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { RmMark } from '@/components/rm-mark';
import { IcefBadge } from '@/components/icef-badge';
import { Icon } from '@/components/icon';
import { coverImageUrl } from '@/lib/covers';
import { api, type SchoolRow } from '@/lib/api-client';
import { clipText, hiddenFact } from '@/lib/school-profile';
import {
  convertUsd,
  FEE_CURRENCIES,
  formatMoney,
  type FeeCurrency,
} from '@/lib/fee-display';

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
  const brand = author.branding;
  const family = proposal.student.name.split(' ').filter(Boolean).pop();
  const cover = coverImageUrl(proposal.coverKey, proposal.coverUrl);
  const currency = FEE_CURRENCIES.includes(proposal.student.budgetCurrency as FeeCurrency)
    ? (proposal.student.budgetCurrency as FeeCurrency)
    : 'USD';
  const countries = new Set(schools.flatMap((s) => s.countries ?? []));
  const fees = schools.map((s) => s.feeUsdLo).filter((n): n is number => n != null && n > 0);
  const lowest = fees.length
    ? `${formatMoney(convertUsd(Math.min(...fees), currency), currency)} ${currency}`
    : '—';
  const blurbs = proposal.schoolBlurbs ?? {};
  const wa = (brand?.whatsapp ?? '').replace(/\D/g, '');
  const first = (author.displayName || '').split(' ')[0];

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
          {brand?.agency || author.agency ? (
            <span
              className="tag"
              style={{ background: 'rgba(250,249,244,.1)', color: 'var(--rm-text-on-ink)' }}
            >
              Presented by {brand?.agency || author.agency}
            </span>
          ) : null}
        </div>
        <p className="eye" style={{ color: 'var(--rm-text-on-ink-muted)' }}>
          Prepared for the {family} family
        </p>
        <h1 className="gt">{proposal.title}</h1>
        <p>
          From {author.displayName}
          {brand?.agency || author.agency
            ? `, ${brand?.agency || author.agency}, in partnership with Morgan Oxford Education`
            : ', your counsellor at Morgan Oxford Education'}
          .
        </p>
        <a className="btn g" style={{ width: 'max-content' }} href="#cmp">
          See your options <Icon name="arrow" className="ar" />
        </a>
      </section>

      <section className="sec">
        <p className="quote">{proposal.message}</p>
        <div className="agent" style={{ marginTop: 26 }}>
          <div className="ph">
            {brand?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brand.logoUrl} alt="" />
            ) : (
              (author.displayName || 'M')
                .split(' ')
                .map((part) => part[0])
                .slice(0, 2)
                .join('')
            )}
          </div>
          <div>
            <b>{author.displayName}</b>
            <div className="sm mut">
              {brand?.title || 'Counsellor'}
              {' · '}
              {brand?.agency || author.agency || 'Morgan Oxford Education'}
            </div>
            {brand?.whatsapp ? <div className="sm mut">WhatsApp {brand.whatsapp}</div> : null}
          </div>
        </div>
        {brand?.signOff ? (
          <p className="mut" style={{ marginTop: 10 }}>
            {brand.signOff}
          </p>
        ) : null}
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

      {schools.map((school, index) => (
        <section key={school.id} className="sec">
          <div className="grid g2" style={{ alignItems: 'center' }}>
            <div>
              <p className="eye">
                {String(index + 1).padStart(2, '0')} · {(school.countries ?? []).join(' / ')}
              </p>
              <h2 className="big gtd" style={{ margin: '10px 0 18px' }}>
                {school.name}
              </h2>
              <p style={{ fontSize: 18 }}>
                {blurbs[school.id] ||
                  clipText(
                    (school.courses ?? []).slice(0, 3).join('. ') ||
                      school.overview ||
                      `${school.name} is one of the schools chosen for this family.`,
                    320,
                  )}
              </p>
              {(school.courses ?? []).length ? (
                <p className="mut" style={{ marginTop: 14 }}>
                  {school.courses!.slice(0, 3).map((course) => clipText(course, 80)).join(' · ')}
                </p>
              ) : null}
            </div>
            <div className="card" style={{ textAlign: 'center' }}>
              <span className="sm mut">Yearly fee</span>
              <div style={{ font: '500 30px var(--rm-font-display)', margin: '6px 0' }}>
                {school.feeUsdLo
                  ? `${formatMoney(convertUsd(school.feeUsdLo, currency), currency)} ${currency}`
                  : 'To confirm'}
              </div>
              <div className="row" style={{ justifyContent: 'center', marginTop: 14 }}>
                <span className="tag">{school.location || school.partnership}</span>
              </div>
            </div>
          </div>
        </section>
      ))}

      <section className="sec" id="cmp">
        <h2 className="big gtd">Side by side.</h2>
        <div style={{ marginTop: 28 }}>
          <FamilyComparison schools={schools} currency={currency} />
        </div>
      </section>

      <section className="sec dk" style={{ textAlign: 'center' }}>
        <div className="wave">
          <i />
          <i />
          <i />
        </div>
        <h2 className="big gt" style={{ margin: '0 auto 26px' }}>
          Ready to talk it through?
        </h2>
        <div className="row" style={{ justifyContent: 'center' }}>
          {wa ? (
            <a
              className="btn g"
              target="_blank"
              rel="noreferrer"
              href={`https://wa.me/${wa}?text=${encodeURIComponent('I would like to reserve a conversation about our proposal.')}`}
            >
              Reserve a conversation <Icon name="arrow" className="ar" />
            </a>
          ) : null}
          {wa ? (
            <a
              className="btn od"
              target="_blank"
              rel="noreferrer"
              href={`https://wa.me/${wa}?text=${encodeURIComponent('Hello, I have a question about our proposal.')}`}
            >
              <Icon name="chat" /> WhatsApp {first}
            </a>
          ) : null}
        </div>
      </section>

      <footer className="foot">
        <div className="foot-split">
          <div>
            <RmMark size={34} variant="gold" />
            <p style={{ marginTop: 16 }}>
              Morgan Oxford Education, part of RM Group. Judged separately. Trusted together.
            </p>
            <p>Fees in {currency}. Shared only with your family.</p>
          </div>
          <div className="foot-accred">
            <p className="eye" style={{ color: 'var(--rm-text-on-ink-muted)', marginBottom: 14 }}>
              Accredited
            </p>
            <IcefBadge />
            <p style={{ marginTop: 14, maxWidth: 360, lineHeight: 1.5 }}>
              ICEF-accredited agency — independently verified for quality education agency standards.
            </p>
            <ul className="foot-members">
              <li>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="zoom" src="/memberships/studytravel.jpeg" alt="StudyTravel" />
              </li>
              <li>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/memberships/yedab.jpeg" alt="YEDAB — Association of Study Abroad Counselors" />
              </li>
              <li>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/memberships/net24.jpeg" alt="NET24 Global — Study Anywhere" />
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FamilyComparison({
  schools,
  currency,
}: {
  schools: SchoolRow[];
  currency: FeeCurrency;
}) {
  if (!schools.length) return <p className="mut">No schools yet.</p>;
  const priced = schools.map((s) => s.feeUsdLo).filter((n): n is number => n != null && n > 0);
  const lowest = priced.length ? Math.min(...priced) : null;
  const money = (usd: number) =>
    `${formatMoney(convertUsd(usd, currency), currency)} ${currency}`;

  const rows: { label: string; cell: (school: SchoolRow) => ReactNode }[] = [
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
      cell: (s) => (
        <span className={`tag ${s.partnership === 'Direct' ? 'd' : ''}`}>{s.partnership}</span>
      ),
    },
    {
      label: 'Yearly fee range',
      cell: (s) => {
        if (!s.feeUsdLo) return <span className="mut">To confirm</span>;
        const hi = s.feeUsdHi && s.feeUsdHi !== s.feeUsdLo ? s.feeUsdHi : null;
        return (
          <>
            <b>{hi ? `${money(s.feeUsdLo)} – ${money(hi)}` : money(s.feeUsdLo)}</b>
            {s.feeUsdLo === lowest ? <span className="tag d"> Lowest</span> : null}
          </>
        );
      },
    },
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
