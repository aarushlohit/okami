import React, { useCallback, useEffect, useState } from 'react';
import { triageApi } from '../../api';
import { TriageReport } from '../../types';
import { AdminPanel } from './AdminPanel';
import { NavView, NavParams } from '../../nav';
import { Badge } from '../../components/common/Badge';
import {
  C,
  cardStyle,
  btnPrimary,
  btnGhost,
  statusBadge,
  scopeBadge,
  formatDate,
  statusLabel,
  STATUS_OPTIONS,
} from './triageShared';

interface Props {
  onNavigate: (view: NavView, params?: NavParams) => void;
}

export const TriageQueueView: React.FC<Props> = ({ onNavigate }) => {
  const [reports, setReports] = useState<TriageReport[]>([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<string>('SUBMITTED');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);

  const [selected, setSelected] = useState<TriageReport | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    triageApi
      .queue({ status: filter === 'ALL' ? 'ALL' : filter, page, limit: 20 })
      .then((res) => {
        if (res.success && res.data) {
          setReports(res.data.reports);
          setMeta(res.data.meta);
          setDenied(false);
        } else if (res.error) {
          // The API returns a structured code for auth failures; fall
          // back to the HTTP-prefixed shape used by the generic handler.
          if (res.error.code === 'HTTP_403' || res.error.code === 'INSUFFICIENT_PERMISSIONS') {
            setDenied(true);
          } else {
            setError(res.error.message);
          }
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [filter, page]);

  useEffect(() => {
    load();
  }, [load]);

  if (denied) {
    return (
      <div style={{ padding: '2rem', maxWidth: '640px', margin: '0 auto' }}>
        <section style={{ ...cardStyle, textAlign: 'center', padding: '2.5rem' }}>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: C.text, marginBottom: '0.5rem' }}>
            Analyst access required
          </div>
          <div style={{ fontSize: '0.875rem', color: C.muted, lineHeight: 1.6, marginBottom: '1rem' }}>
            The server rejected this request with 403 before any data was read. Role checks run on
            every triage route, not just the ones with an obvious button.
          </div>
          <button style={btnPrimary} onClick={() => onNavigate('triage')}>
            Back to Triage
          </button>
        </section>
      </div>
    );
  }

  return (
    <div style={{ padding: '1.75rem', maxWidth: '1100px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: C.text, margin: 0 }}>Triage Queue</h1>
          <p style={{ color: C.muted, fontSize: '0.9rem', margin: '0.4rem 0 0', maxWidth: '640px', lineHeight: 1.6 }}>
            Assign a final severity and a decision. Points are derived from the rated severity —
            any <code style={{ backgroundColor: '#fdeef0', padding: '0 0.3rem', borderRadius: '4px' }}>points</code>{' '}
            value sent by the client is ignored.
          </p>
        </div>
        <button style={btnGhost} onClick={() => onNavigate('triage')}>
          Home
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {['SUBMITTED', 'ALL', ...STATUS_OPTIONS.filter((s) => s !== 'SUBMITTED')].map((f) => (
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
      {loading && <div style={{ color: C.muted }}>Loading queue…</div>}

      {!loading && reports.length === 0 && (
        <section style={{ ...cardStyle, textAlign: 'center', padding: '2.5rem' }}>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: C.text }}>Queue is empty</div>
          <div style={{ fontSize: '0.875rem', color: C.muted, marginTop: '0.35rem' }}>
            {meta.total} report(s) match this filter.
          </div>
        </section>
      )}

      {!loading && reports.length > 0 && (
        <>
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {reports.map((r) => (
              <div key={r.id} style={{ ...cardStyle, padding: '1rem 1.1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                      {statusBadge(r.status)}
                      {scopeBadge(r.scope)}
                      {r.published && <Badge variant="primary">In Hacktivity</Badge>}
                      <Badge variant="default">claimed {r.claimedSeverity}</Badge>
                      <Badge variant={r.qualityScore >= 80 ? 'success' : 'warning'}>
                        quality {r.qualityScore}%
                      </Badge>
                    </div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: C.text, lineHeight: 1.4 }}>
                      {r.title}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: C.faint, marginTop: '0.3rem' }}>
                      {r.reporterName} (@{r.reporterUsername}) · {r.assetUrl} · submitted {formatDate(r.submittedAt || r.createdAt)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                    <button style={btnGhost} onClick={() => onNavigate('triage-report', { reportId: r.id })}>
                      View
                    </button>
                    <button
                      style={btnPrimary}
                      onClick={() => setSelected(r)}
                    >
                      Decide
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {meta.totalPages > 1 && (
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', justifyContent: 'center', marginTop: '1.25rem' }}>
              <button
                style={{ ...btnGhost, opacity: page <= 1 ? 0.5 : 1 }}
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span style={{ fontSize: '0.8125rem', color: C.muted }}>
                Page {meta.page} of {meta.totalPages} · {meta.total} total
              </span>
              <button
                style={{ ...btnGhost, opacity: page >= meta.totalPages ? 0.5 : 1 }}
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* Decision panel */}
      {selected && (
        <div
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(60, 0, 10, 0.45)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '4vh 1rem', zIndex: 60, overflowY: 'auto' }}
          onClick={() => setSelected(null)}
        >
          <div
            style={{ backgroundColor: '#ffffff', borderRadius: '3px', padding: '1.35rem', width: 'min(680px, 100%)', border: `1px solid ${C.border}` }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ fontSize: '1.2rem', color: C.text, marginTop: 0, marginBottom: '0.3rem' }}>Triage decision</h2>
            <div style={{ fontSize: '0.875rem', color: C.muted, marginBottom: '1rem', lineHeight: 1.5 }}>{selected.title}</div>
            <AdminPanel
              key={selected.id}
              report={selected}
              onSaved={(r) => { setSelected(r); load(); }}
              onCancel={() => setSelected(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
