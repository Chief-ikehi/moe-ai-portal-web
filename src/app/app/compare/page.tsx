'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { PageHead } from '@/components/page-head';
import { Icon } from '@/components/icon';
import { StudentMono } from '@/lib/portal-helpers';
import { api, type SchoolRow } from '@/lib/api-client';
import { CurrencySwitch } from '@/components/currency-switch';
import {
  convertUsd,
  formatMoney,
  formatSchoolFeeIn,
  type FeeCurrency,
} from '@/lib/fee-display';
import { clipText, hiddenFact, websiteHref } from '@/lib/school-profile';
import { PartnershipTag } from '@/components/admin-ui';

function programmeLabel(sch: SchoolRow, active: string) {
  const offered = sch.services ?? [];
  if (offered.includes(active)) return active;
  return offered[0] || '—';
}

const SVC = [
  ['Summer', 'sparkle'],
  ['K–12', 'layers'],
  ['Pathways', 'arrow'],
  ["Bachelor's", 'building'],
  ['Postgraduate', 'badge'],
] as const;

export default function ComparePage() {
  return (
    <Suspense fallback={<p className="mut">Loading…</p>}>
      <CompareInner />
    </Suspense>
  );
}

function CompareInner() {
  const presetIds = (useSearchParams().get('ids') ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 4);
  const [svc, setSvc] = useState<string>("Bachelor's");
  const [q, setQ] = useState('');
  const [budgetUsd, setBudgetUsd] = useState(60000);
  const [currency, setCurrency] = useState<FeeCurrency>('USD');
  const [picked, setPicked] = useState<string[]>(presetIds);

  useEffect(() => {
    if (presetIds.length) setPicked(presetIds);
    // presetIds is derived from the URL on each render; the string is the stable key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetIds.join(',')]);

  const { data, isLoading } = useQuery({
    queryKey: ['schools', q],
    queryFn: () => api.schools(q || undefined, { take: 1000 }),
  });

  const schools = useMemo(() => {
    const items = (data?.items ?? []) as SchoolRow[];
    return items.filter((s) => {
      if (!(s.services ?? []).includes(svc)) return false;
      const lo = s.feeUsdLo ?? 0;
      const hi = s.feeUsdHi ?? 999999;
      const mid = hi > 0 ? (lo + hi) / 2 : lo;
      if (lo === 0 && (s.feeUsdLo == null || s.feeUsdLo === 0)) return true;
      return mid <= budgetUsd || budgetUsd >= 60000;
    });
  }, [data, budgetUsd, svc]);

  const budgetShown = Math.round(convertUsd(budgetUsd, currency));

  const compareList = picked
    .map((id) => (data?.items ?? []).find((s) => s.id === id))
    .filter((s): s is SchoolRow => Boolean(s))
    .slice(0, 4);

  function toggle(id: string) {
    setPicked((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  }

  return (
    <>
      <PageHead
        title="Compare schools"
        subtitle="Search partner schools and compare up to four side by side."
        actions={<CurrencySwitch value={currency} onChange={setCurrency} />}
      />
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="f">
          <div>
            <label>Programme</label>
            <div className="svc">
              {SVC.map(([name, icon]) => (
                <button
                  key={name}
                  type="button"
                  className={name === svc ? 'on' : ''}
                  onClick={() => setSvc(name)}
                >
                  <span className="ico">
                    <Icon name={icon} className="s" />
                  </span>
                  <b style={{ fontWeight: 500 }}>{name}</b>
                </button>
              ))}
            </div>
          </div>
          <div className="grid" style={{ gridTemplateColumns: '1.4fr 1fr' }}>
            <div>
              <label>Search</label>
              <input
                placeholder="School, country or course"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <div>
              <label>
                Fees up to ·{' '}
                <b>
                  {budgetUsd >= 60000
                    ? 'Any'
                    : formatMoney(budgetShown, currency)}
                </b>
              </label>
              <input
                type="range"
                min={5000}
                max={60000}
                step={1000}
                value={budgetUsd}
                onChange={(e) => setBudgetUsd(Number(e.target.value))}
              />
            </div>
          </div>
        </div>
      </div>

      {compareList.length >= 2 ? (
        <div style={{ marginBottom: 26 }}>
          <h2 style={{ marginBottom: 12 }}>Comparison</h2>
          <div
            className="cmp card"
            style={{ padding: 0 }}
            tabIndex={0}
            role="region"
            aria-label="Comparison of schools"
          >
            <table>
              <thead>
                <tr>
                  <th />
                  {compareList.map((sch) => (
                    <th key={sch.id}>
                      <h3 style={{ color: 'var(--rm-text)', whiteSpace: 'normal' }}>{sch.name}</h3>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Level</td>
                  {compareList.map((sch) => (
                    <td key={sch.id}>{programmeLabel(sch, svc)}</td>
                  ))}
                </tr>
                <tr>
                  <td>Country and city</td>
                  {compareList.map((sch) => (
                    <td key={sch.id}>
                      {(sch.countries ?? []).join(' / ') || '—'}
                      {sch.location ? (
                        <>
                          <br />
                          <span className="sm mut">{sch.location}</span>
                        </>
                      ) : null}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Fee</td>
                  {compareList.map((sch) => (
                    <td key={sch.id}>
                      <b>{formatSchoolFeeIn(sch, currency)}</b>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Partnership</td>
                  {compareList.map((sch) => (
                    <td key={sch.id}>
                      <PartnershipTag partnership={sch.partnership} />
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Programmes</td>
                  {compareList.map((sch) => {
                    const courses = (sch.courses ?? []).slice(0, 3);
                    return (
                      <td key={sch.id}>
                        {courses.length ? (
                          courses.map((course) => (
                            <div key={course}>· {clipText(course, 90)}</div>
                          ))
                        ) : (
                          <span className="mut">—</span>
                        )}
                        {(sch.courses?.length ?? 0) > 3 ? (
                          <div className="sm mut">+{(sch.courses?.length ?? 0) - 3} more</div>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td>Overview</td>
                  {compareList.map((sch) => (
                    <td key={sch.id}>
                      {!hiddenFact(sch.overview) ? (
                        clipText(sch.overview ?? '', 180)
                      ) : (
                        <span className="mut">—</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Entry</td>
                  {compareList.map((sch) => (
                    <td key={sch.id}>
                      {!hiddenFact(sch.entryRequirements) ? (
                        clipText(sch.entryRequirements ?? '', 160)
                      ) : !hiddenFact(sch.intake) ? (
                        <>Intake: {clipText(sch.intake ?? '', 120)}</>
                      ) : (
                        <span className="mut">To be confirmed</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Website</td>
                  {compareList.map((sch) => {
                    const href = websiteHref(sch.verifyLink);
                    return (
                      <td key={sch.id}>
                        {href ? (
                          <a href={href} target="_blank" rel="noreferrer">
                            Website
                          </a>
                        ) : (
                          <span className="mut">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="sm mut" style={{ marginTop: 10 }}>
            Fees shown in {currency}, converted from each school&apos;s published currency.
          </p>
        </div>
      ) : null}

      <p className="sm mut" style={{ marginBottom: 12 }}>
        {isLoading ? 'Loading…' : `${schools.length} schools · ${picked.length}/4 selected`}
      </p>
      <div className="grid g3" id="cres">
        {schools.map((sch, k) => (
          <div
            key={sch.id}
            className="card gl"
            style={{ animation: `in .5s ${Math.min(k, 12) * 0.04}s both` }}
          >
            <div className="row sp" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
              <StudentMono name={sch.name} />
              <label className="sw">
                <input
                  type="checkbox"
                  checked={picked.includes(sch.id)}
                  onChange={() => toggle(sch.id)}
                  aria-label={`Compare ${sch.name}`}
                />
                <i />
              </label>
            </div>
            <h3 style={{ marginTop: 12 }}>{sch.name}</h3>
            <p className="sm mut">{sch.countries?.join(' / ')}</p>
            <p style={{ marginTop: 8 }}>
              <b>{formatSchoolFeeIn(sch, currency)}</b>
            </p>
            <div className="row" style={{ marginTop: 10, gap: 6 }}>
              <span className="tag d">{sch.partnership}</span>
              <span className="tag">{programmeLabel(sch, svc)}</span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}