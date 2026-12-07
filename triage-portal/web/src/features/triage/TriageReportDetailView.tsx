import React, { useCallback, useEffect, useState } from 'react';
import { triageApi } from '../../api';
import { TriageReport, TriageComment, TriageQuality } from '../../types';
import { NavView, NavParams } from '../../nav';
import { Badge } from '../../components/common/Badge';
import { AdminPanel } from './AdminPanel';
import { Markdown } from '../../components/Markdown';
import {
  C,
  cardStyle,
  btnPrimary,
  btnGhost,
  inputStyle,
  labelStyle,
  statusBadge,
  scopeBadge,
  severityBadge,
  formatDate,
  statusLabel,
} from './triageShared';

interface Props {
  reportId?: string;
  onNavigate: (view: NavView, params?: NavParams) => void;
}

export const TriageReportDetailView: React.FC<Props> = ({ reportId, onNavigate }) => {
  const [report, setReport] = useState<TriageReport | null>(null);
  const [comments, setComments] = useState<TriageComment[]>([]);
  const [quality, setQuality] = useState<TriageQuality | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commentBody, setCommentBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [isAnalyst, setIsAnalyst] = useState(false);

  useEffect(() => {
    triageApi.me().then((r) => r.success && r.data && setIsAnalyst(r.data.isAnalyst));
  }, []);

  const load = useCallback(() => {
    if (!reportId) return;
    setLoading(true);
    triageApi
      .getReport(reportId)
      .then((res) => {
        if (res.success && res.data) {
          setReport(res.data.report);
          setComments(res.data.comments || []);
          setQuality(res.data.quality || null);
        } else if (res.error) {
          setError(res.error.message);
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [reportId]);

  useEffect(() => {
    load();
  }, [load]);

  const postComment = async () => {
    if (!reportId || !commentBody.trim()) return;
    setPosting(true);
    setError(null);
    try {
      const res = await triageApi.comment(reportId, commentBody);
      if (res.success) {
        setCommentBody('');
        load();
      } else if (res.error) {
        setError(res.error.message);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to post comment.');
    } finally {
      setPosting(false);
    }
  };

  if (loading) return <div style={{ padding: '2rem', color: C.muted }}>Loading report…</div>;
  if (error && !report) return <div style={{ padding: '2rem', color: '#c8102e' }}>{error}</div>;
  if (!report) return <div style={{ padding: '2rem', color: C.muted }}>Report not found.</div>;

  const section = (name: string, body: string) => (
    <section style={{ ...cardStyle, marginBottom: '1rem' }}>
      <h2 style={{ fontSize: '1rem', fontWeight: 700, color: C.text, marginTop: 0, marginBottom: '0.6rem' }}>
        {name}
      </h2>
      <div style={{ fontSize: '0.92rem', color: C.text }}>
        {body ? <Markdown text={body} /> : '—'}
      </div>
    </section>
  );

  return (
    <div style={{ padding: '1.75rem', maxWidth: '1100px', margin: '0 auto' }}>
      <button style={{ ...btnGhost, marginBottom: '1rem' }} onClick={() => onNavigate('triage-reports')}>
        ← Back to reports
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
            {statusBadge(report.status)}
            {scopeBadge(report.scope)}
            {report.published && <Badge variant="primary">In Hacktivity</Badge>}
            {severityBadge(report.ratedSeverity || report.claimedSeverity)}
            {report.ratedSeverity && (
              <Badge variant="default">rated from {report.claimedSeverity}</Badge>
            )}
            <Badge variant="success">{report.points} pts</Badge>
          </div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: C.text, margin: 0, lineHeight: 1.35 }}>
            {report.title}
          </h1>
          <div style={{ fontSize: '0.75rem', color: C.faint, marginTop: '0.4rem' }}>
            {report.id} · {report.reporterName} (@{report.reporterUsername}) · submitted {formatDate(report.submittedAt || report.createdAt)}
          </div>
        </div>
      </div>

      {error && (
        <div style={{ border: '1px solid #f6b9c0', backgroundColor: '#fdeef0', color: '#c8102e', borderRadius: '3px', padding: '0.7rem 0.9rem', fontSize: '0.8125rem', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {isAnalyst && (
        <section style={{ ...cardStyle, marginBottom: '1.25rem', borderColor: C.text }}>
          <h2 style={{ fontSize: '1.1rem', color: C.text, marginTop: 0, marginBottom: '0.9rem' }}>Analyst controls</h2>
          <AdminPanel key={report.id + report.status + String(report.published)} report={report} onSaved={(r) => setReport(r)} />
        </section>
      )}

      {report.autoFix && (
        <div style={{ border: `2px solid ${C.text}`, padding: '0.7rem 0.9rem', marginBottom: '1.25rem', fontSize: '0.9rem', color: C.text }}>
          <strong>CRM auto-fix: {report.autoFix.status === 'applied' ? 'applied' : report.autoFix.status === 'already' ? 'already applied' : report.autoFix.status === 'unmapped' ? 'not available' : 'failed'}.</strong>{' '}
          {report.autoFix.message}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)', gap: '1.25rem', alignItems: 'start' }}>
        <div>
          <section style={{ ...cardStyle, marginBottom: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem', fontSize: '0.8125rem' }}>
              <div>
                <div style={labelStyle}>Asset</div>
                <div style={{ color: C.text, wordBreak: 'break-all' }}>{report.assetUrl}</div>
              </div>
              <div>
                <div style={labelStyle}>Type</div>
                <div style={{ color: C.text }}>{report.assetType}</div>
              </div>
              <div>
                <div style={labelStyle}>Program</div>
                <div style={{ color: C.text }}>{report.programName || 'Bluemoon CRM'}</div>
              </div>
              <div>
                <div style={labelStyle}>PoC video</div>
                {report.pocUrl ? (
                  <a href={report.pocUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#c8102e', fontWeight: 600 }}>Watch on Google Drive</a>
                ) : (
                  <div style={{ color: C.faint }}>none attached</div>
                )}
              </div>
              <div>
                <div style={labelStyle}>Class</div>
                <div style={{ color: C.text }}>{report.vrtName || report.vrtId || '—'}</div>
              </div>
              <div>
                <div style={labelStyle}>Updated</div>
                <div style={{ color: C.text }}>{formatDate(report.updatedAt)}</div>
              </div>
            </div>
          </section>

          {section('Description', report.description)}
          {section('Steps to reproduce', report.steps)}
          {section('Impact', report.impact)}
          {section('Suggested remediation', report.remediation)}

          {/* Timeline */}
          <section style={{ ...cardStyle, marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, color: C.text, marginTop: 0, marginBottom: '0.75rem' }}>
              Timeline
            </h2>
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              {report.timeline.map((t, i) => (
                <div
                  key={`${t.at}-${i}`}
                  style={{
                    display: 'flex',
                    gap: '0.7rem',
                    alignItems: 'flex-start',
                    borderLeft: `2px solid ${C.border}`,
                    paddingLeft: '0.75rem',
                    paddingBottom: '0.5rem',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: C.faint, flexShrink: 0, minWidth: '130px' }}>
                    {formatDate(t.at)}
                  </div>
                  <div style={{ fontSize: '0.8125rem' }}>
                    <Badge variant={t.action.startsWith('TRIAGE') ? 'purple' : 'primary'}>
                      {t.action.replace('TRIAGE:', '')}
                    </Badge>
                    {t.note && (
                      <div style={{ color: C.muted, marginTop: '0.3rem', lineHeight: 1.5 }}>{t.note}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Comments */}
          <section style={cardStyle}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, color: C.text, marginTop: 0, marginBottom: '0.75rem' }}>
              Discussion
            </h2>
            {comments.length === 0 && (
              <div style={{ fontSize: '0.875rem', color: C.muted, marginBottom: '0.9rem' }}>
                No comments yet.
              </div>
            )}
            <div style={{ display: 'grid', gap: '0.6rem', marginBottom: '1rem' }}>
              {comments.map((c) => (
                <div
                  key={c.id}
                  style={{
                    border: `1px solid ${C.border}`,
                    borderRadius: '3px',
                    padding: '0.7rem 0.85rem',
                    backgroundColor: c.authorRole === 'super_admin' || c.authorRole === 'analyst' ? '#fdeef0' : '#ffffff',
                  }}
                >
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.3rem' }}>
                    <Badge variant={c.authorRole === 'super_admin' || c.authorRole === 'analyst' ? 'success' : 'default'}>
                      {c.authorRole}
                    </Badge>
                    <span style={{ fontSize: '0.7rem', color: C.faint }}>{formatDate(c.createdAt)}</span>
                  </div>
                  <div style={{ fontSize: '0.875rem', color: C.text, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                    <Markdown text={c.body} />
                  </div>
                </div>
              ))}
            </div>

            <label htmlFor="cbody" style={labelStyle}>
              Add a comment
            </label>
            <textarea
              id="cbody"
              rows={3}
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder="Ask a question or add clarification."
              style={{ ...inputStyle, resize: 'vertical', marginBottom: '0.6rem' }}
            />
            <button style={btnPrimary} disabled={posting || !commentBody.trim()} onClick={postComment}>
              {posting ? 'Posting…' : 'Post Comment'}
            </button>
          </section>
        </div>

        {/* Sidebar */}
        <aside style={{ position: 'sticky', top: '1rem' }}>
          {quality && (
            <section style={{ ...cardStyle, marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.7rem' }}>
                <h2 style={{ fontSize: '0.95rem', fontWeight: 700, color: C.text, margin: 0 }}>
                  Report quality
                </h2>
                <Badge variant={quality.score >= 80 ? 'success' : quality.score >= 50 ? 'warning' : 'danger'}>
                  {quality.score}%
                </Badge>
              </div>
              <div style={{ height: '8px', borderRadius: '4px', backgroundColor: '#f1cfd3', overflow: 'hidden', marginBottom: '0.75rem' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${quality.score}%`,
                    backgroundColor: quality.score >= 80 ? C.brand : quality.score >= 50 ? '#c8102e' : '#c8102e',
                  }}
                />
              </div>
              <div style={{ display: 'grid', gap: '0.4rem' }}>
                {quality.checks.map((c) => (
                  <div key={c.key} style={{ display: 'flex', gap: '0.45rem', fontSize: '0.75rem' }}>
                    <span style={{ color: c.pass ? C.brand : '#c8102e', fontWeight: 800 }}>{c.pass ? '✓' : '✗'}</span>
                    <span style={{ color: c.pass ? C.text : C.muted, lineHeight: 1.4 }}>{c.label}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section style={cardStyle}>
            <h2 style={{ fontSize: '0.95rem', fontWeight: 700, color: C.text, marginTop: 0, marginBottom: '0.6rem' }}>
              Status
            </h2>
            <div style={{ fontSize: '0.875rem', color: C.muted, lineHeight: 1.7 }}>
              <div>
                Current: <strong style={{ color: C.text }}>{statusLabel[report.status] || report.status}</strong>
              </div>
              <div>
                Claimed severity:{' '}
                <strong style={{ color: C.text }}>{report.claimedSeverity}</strong>
              </div>
              <div>
                Rated severity:{' '}
                <strong style={{ color: C.text }}>{report.ratedSeverity || 'not yet rated'}</strong>
              </div>
              <div>
                Scope: <strong style={{ color: C.text }}>{report.scope === 'in_scope' ? 'In scope' : report.scope === 'out_of_scope' ? 'Out of scope' : 'not set'}</strong>
              </div>
              <div>
                Points: <strong style={{ color: C.brand }}>{report.points}</strong>
              </div>
            </div>
            <div style={{ fontSize: '0.75rem', color: C.faint, marginTop: '0.75rem', lineHeight: 1.5 }}>
              Only an analyst can change status or severity. Client-supplied values for these fields
              are discarded by the server.
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
