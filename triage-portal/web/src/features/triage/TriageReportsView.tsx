import React, { useEffect, useState } from 'react';
import { triageApi } from '../../api';
import { TriageReport, TriageListResponse } from '../../types';
import { NavView, NavParams } from '../../nav';
import { Badge } from '../../components/common/Badge';
import {
  C,
  cardStyle,
  btnPrimary,
  btnGhost,
  statusBadge,
  severityBadge,
  formatDate,
  statusLabel,
} from './triageShared';

interface Props {
  onNavigate: (view: NavView, params?: NavParams) => void;
}

const FILTERS = ['ALL', 'DRAFT', 'SUBMITTED', 'NEEDS_MORE_INFO', 'TRIAGE_IN_PROGRESS', 'RESOLVED', 'INFORMATIVE'];

export const TriageReportsView: React.FC<Props> = ({ onNavigate }) => {
  const [data, setData] = useState<TriageListResponse | null>(null);
  const [filter, setFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    triageApi
      .listReports({ status: filter === 'ALL' ? undefined : filter, page, limit: 20 })
      .then((res) => {
        if (res.success && res.data) setData(res.data);
        else if (res.error) setError(res.error.message);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [filter, page]);

  return (
    <div style={{ padding: '1.75rem', maxWidth: '1100px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: C.text, margin: 0 }}>My Reports</h1>
          <p style={{ color: C.muted, fontSize: '0.9rem', margin: '0.4rem 0 0', lineHeight: 1.6 }}>
            Scoped to your account by the server — there is no parameter that widens this list.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button style={btnGhost} onClick={() => onNavigate('triage')}>
            Home
          </button>
          <button style={btnPrimary} onClick={() => onNavigate('triage-submit')}>
            New Report
          </button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => {
              setFilter(f);
              setPage(1);
            }}
            style={{
              border: `1px solid ${filter === f ? C.brand : C.border}`,
              backgroundColor: filter === f ? C.brandSoft : '#ffffff',
              color: filter === f ? C.brandDark : C.muted,
              borderRadius: '3px',
              padding: '0.3rem 0.75rem',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {f === 'ALL' ? 'All' : statusLabel[f as keyof typeof statusLabel] || f}
          </button>
        ))}
      </div>

      {error && <div style={{ color: '#c8102e', marginBottom: '1rem' }}>{error}</div>}
      {loading && <div style={{ color: C.muted }}>Loading…</div>}

      {!loading && data && data.reports.length === 0 && (
        <section style={{ ...cardStyle, textAlign: 'center', padding: '2.5rem' }}>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: C.text, marginBottom: '0.4rem' }}>
            No reports yet
          </div>
          <div style={{ fontSize: '0.875rem', color: C.muted, marginBottom: '1rem' }}>
            Read the writing guide, then submit your first finding.
          </div>
          <button style={btnPrimary} onClick={() => onNavigate('triage-guide')}>
            Open Writing Guide
          </button>
        </section>
      )}

      {!loading && data && data.reports.length > 0 && (
        <>
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {data.reports.map((r: TriageReport) => (
              <button
                key={r.id}
                onClick={() => onNavigate('triage-report', { reportId: r.id })}
                style={{
                  ...cardStyle,
                  padding: '1rem 1.1rem',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'block',
                  width: '100%',
                  font: 'inherit',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                      {statusBadge(r.status)}
                      {severityBadge(r.ratedSeverity || r.claimedSeverity)}
                      {r.qualityScore > 0 && (
                        <Badge variant={r.qualityScore >= 80 ? 'success' : 'warning'}>
                          quality {r.qualityScore}%
                        </Badge>
                      )}
                    </div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: C.text, lineHeight: 1.4 }}>
                      {r.title}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: C.faint, marginTop: '0.3rem' }}>
                      {r.id} · {r.vrtName || r.vrtId || 'unclassified'} · {r.assetType} · created{' '}
                      {formatDate(r.createdAt)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: r.points > 0 ? C.brand : C.faint }}>
                      {r.points}
                    </div>
                    <div style={{ fontSize: '0.65rem', fontWeight: 700, color: C.faint }}>
                      points
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {data.meta.totalPages > 1 && (
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', justifyContent: 'center', marginTop: '1.25rem' }}>
              <button
                style={{ ...btnGhost, opacity: page <= 1 ? 0.5 : 1 }}
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span style={{ fontSize: '0.8125rem', color: C.muted }}>
                Page {data.meta.page} of {data.meta.totalPages} · {data.meta.total} total
              </span>
              <button
                style={{ ...btnGhost, opacity: page >= data.meta.totalPages ? 0.5 : 1 }}
                disabled={page >= data.meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
