'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PageHead } from '@/components/page-head';
import { Icon } from '@/components/icon';
import { api, type ProposalRow, type StudentRow } from '@/lib/api-client';
import { stageLabel } from '@/lib/stages';

export default function ProposalsPage() {
  const [open, setOpen] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ['proposals'],
    queryFn: () => api.proposals(),
  });
  const students = useQuery({
    queryKey: ['students'],
    queryFn: () => api.students(),
    enabled: open,
  });

  const groups = useMemo(() => {
    const map = new Map<string, { student: ProposalRow['student']; items: ProposalRow[] }>();
    for (const p of data?.items ?? []) {
      const cur = map.get(p.student.id) ?? { student: p.student, items: [] };
      cur.items.push(p);
      map.set(p.student.id, cur);
    }
    return [...map.values()];
  }, [data?.items]);

  const ready = (students.data?.items ?? []).filter((s) => s.consultationDone);

  return (
    <>
      <PageHead
        title="Proposals"
        subtitle="Proposals by student or family. Your branding and cover appear on each one."
        actions={
          <button type="button" className="btn" onClick={() => setOpen(true)}>
            <Icon name="plus" />
            Create proposal
          </button>
        }
      />
      {isLoading ? <p className="mut">Loading…</p> : null}
      {!isLoading && !groups.length ? (
        <div className="card">
          <p className="mut">No proposals yet.</p>
        </div>
      ) : null}
      {groups.map((g) => (
        <div key={g.student.id} className="card" style={{ marginBottom: 18 }}>
          <div className="row sp">
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <div className="mono">{initials(g.student.name)}</div>
              <div>
                <h3>{g.student.name}</h3>
                <p className="sm mut">
                  {g.student.stage != null ? stageLabel(g.student.stage) : g.student.service}
                </p>
              </div>
            </div>
            <Link className="btn o s" href={`/app/student/${g.student.id}`}>
              Student <Icon name="arrow" className="ar" />
            </Link>
          </div>
          <table className="rt" style={{ marginTop: 12 }}>
            <tbody>
              {g.items.map((p) => (
                <tr key={p.id} className="hv">
                  <td data-l="Proposal">
                    <Link href={`/app/proposal/${p.id}`}>
                      <b>{p.title}</b>
                    </Link>
                    <br />
                    <span className="sm mut">
                      {p.createdAt
                        ? new Date(p.createdAt).toLocaleDateString('en-GB')
                        : ''}{' '}
                      · {(p.schoolIds ?? []).length} schools
                    </span>
                  </td>
                  <td data-l="Status">
                    <span className={`tag ${p.status === 'Viewed' ? 'd' : ''}`}>{p.status}</span>
                    {p.openCount ? (
                      <>
                        <br />
                        <span className="sm mut">Opened {p.openCount}×</span>
                      </>
                    ) : null}
                  </td>
                  <td className="act" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <Link className="ib w" href={`/app/proposal/${p.id}?edit=1`} aria-label="Edit">
                      <Icon name="edit" />
                    </Link>{' '}
                    <Link className="ib" href={`/app/proposal/${p.id}`} aria-label="Open">
                      <Icon name="arrow" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      {open ? (
        <CreateModal
          students={ready}
          loading={students.isLoading}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

function CreateModal({
  students,
  loading,
  onClose,
}: {
  students: StudentRow[];
  loading: boolean;
  onClose: () => void;
}) {
  return (
    <>
      <button type="button" className="ov open" aria-label="Close" onClick={onClose} style={{ border: 0 }} />
      <div className="mdl mdl-center open" role="dialog">
        <div className="row sp">
          <h2>Create proposal</h2>
          <button type="button" className="ib w" aria-label="Close" onClick={onClose}>
            <Icon name="x" />
          </button>
        </div>
        <p className="mut" style={{ margin: '8px 0 16px' }}>
          Choose a student. Their latest AI shortlist is used.
        </p>
        {loading ? <p className="mut">Loading…</p> : null}
        {!loading && !students.length ? (
          <p className="mut">Finish a consultation before creating a proposal.</p>
        ) : null}
        {students.map((s) => (
          <button
            key={s.id}
            type="button"
            className="card gl"
            style={{
              display: 'flex',
              width: '100%',
              textAlign: 'left',
              gap: 12,
              alignItems: 'center',
              marginBottom: 10,
              padding: 14,
              cursor: 'pointer',
            }}
            onClick={async () => {
              const created = (await api.createProposal({ studentId: s.id })) as { id: string };
              window.location.href = `/app/proposal/${created.id}?edit=1`;
            }}
          >
            <div className="mono">{initials(s.name)}</div>
            <div>
              <b>{s.name}</b>
              <p className="sm mut">{s.service}</p>
            </div>
          </button>
        ))}
      </div>
    </>
  );
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}
