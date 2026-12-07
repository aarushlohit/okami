import React, { useEffect, useState } from 'react';
import { triageApi } from '../../api';
import { PublicReport } from '../../types';
import { NavView, NavParams } from '../../nav';
import { Badge } from '../../components/common/Badge';
import { Markdown } from '../../components/Markdown';
import { C, cardStyle, btnGhost, severityBadge, scopeBadge, formatDate } from './triageShared';

interface ListProps {
  onNavigate: (view: NavView, params?: NavParams) => void;
}

export const TriageHacktivityView: React.FC<ListProps> = ({ onNavigate }) => {
  const [reports, setReports] = useState<PublicReport[]>([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    triageApi.hacktivity(page).then((r) => {
      if (r.success && r.data) {
        setReports(r.data.reports);
        setMeta(r.data.meta);
      } else setError(r.error?.message || 'Could not load Hacktivity.');
      setLoading(false);
    });
  }, [page]);

  return (
    <div style={{ padding: '1.75rem', maxWidth: '900px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '2rem', color: C.text, margin: 0 }}>Hacktivity</h1>
      <p style={{ color: C.muted, margin: '0.5rem 0 1.4rem', maxWidth: '40rem', lineHeight: 1.6 }}>
        Closed reports that an analyst chose to publish. Read how real findings were written, rated and fixed.
      </p>
      {error && <div style={{ color: '#c8102e', marginBottom: '1rem' }}>{error}</div>}
      {loading && <div style={{ color: C.muted }}>Loading…</div>}
      {!loading && reports.length === 0 && (
        <section style={{ ...cardStyle, textAlign: 'center', padding: '2.5rem' }}>
          <div style={{ fontWeight: 700, color: C.text }}>Nothing published yet</div>
          <div style={{ color: C.muted, marginTop: '0.3rem', fontSize: '0.9rem' }}>When an analyst closes a report and publishes it, it appears here.</div>
        </section>
      )}
      <div style={{ display: 'grid', gap: '0.8rem' }}>
        {reports.map((r) => (
          <article key={r.id} style={{ ...cardStyle, cursor: 'pointer' }} onClick={() => onNavigate('triage-hacktivity-report', { reportId: r.id })}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
              {severityBadge(r.ratedSeverity)}
              {scopeBadge(r.scope)}
              {r.fixed && <Badge variant="success">Fixed in CRM</Badge>}
              <Badge variant="default">{r.vrtName}</Badge>
            </div>
            <button
              className="link"
              style={{ fontFamily: 'var(--display)', fontSize: '1.2rem', textDecoration: 'none', textAlign: 'left', lineHeight: 1.3 }}
              onClick={(e) => { e.stopPropagation(); onNavigate('triage-hacktivity-report', { reportId: r.id }); }}
            >
              {r.title}
            </button>
            <div style={{ fontSize: '0.85rem', color: C.muted, marginTop: '0.45rem' }}>
              {r.programName} · by{' '}
              <button className="link" style={{ fontSize: '0.85rem' }} onClick={(e) => { e.stopPropagation(); onNavigate('triage-profile', { username: r.reporterUsername }); }}>
                {r.reporterName}
              </button>{' '}
              (@{r.reporterUsername}) · published {formatDate(r.publishedAt)} · {r.points} pts
            </div>
          </article>
        ))}
      </div>
      {meta.totalPages > 1 && (
        <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center', alignItems: 'center', marginTop: '1.2rem' }}>
          <button style={btnGhost} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span style={{ fontSize: '0.85rem', color: C.muted }}>Page {meta.page} of {meta.totalPages}</span>
          <button style={btnGhost} disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}
    </div>
  );
};

interface ReadProps {
  reportId?: string;
  onNavigate: (view: NavView, params?: NavParams) => void;
}

export const TriageHacktivityReportView: React.FC<ReadProps> = ({ reportId, onNavigate }) => {
  const [r, setR] = useState<PublicReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!reportId) return;
    triageApi.hacktivityReport(reportId).then((res) => {
      if (res.success && res.data) setR(res.data.report);
      else setError(res.error?.code === 'NOT_FOUND' ? 'This report is not published, or was withdrawn.' : res.error?.message || 'Could not load the report.');
    });
  }, [reportId]);

  if (error) {
    return (
      <div style={{ padding: '2rem', maxWidth: '700px', margin: '0 auto' }}>
        <div style={{ color: '#c8102e', marginBottom: '1rem' }}>{error}</div>
        <button style={btnGhost} onClick={() => onNavigate('triage-hacktivity')}>Back to Hacktivity</button>
      </div>
    );
  }
  if (!r) return <div style={{ padding: '2rem', color: C.muted }}>Loading…</div>;

  const section = (title: string, body: string) => (
    <section style={{ ...cardStyle, marginBottom: '1rem' }}>
      <h2 style={{ fontSize: '1.1rem', color: C.text, marginTop: 0, marginBottom: '0.5rem' }}>{title}</h2>
      <div style={{ fontSize: '0.95rem', color: C.text }}><Markdown text={body} /></div>
    </section>
  );

  return (
    <div style={{ padding: '1.75rem', maxWidth: '860px', margin: '0 auto' }}>
      <button className="link" style={{ fontSize: '0.85rem', marginBottom: '0.8rem' }} onClick={() => onNavigate('triage-hacktivity')}>Back to Hacktivity</button>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
        {severityBadge(r.ratedSeverity)}
        {scopeBadge(r.scope)}
        <Badge variant="danger">Closed</Badge>
        {r.fixed && <Badge variant="success">Fixed in CRM</Badge>}
        <Badge variant="success">{r.points} pts</Badge>
      </div>
      <h1 style={{ fontSize: '1.9rem', color: C.text, margin: 0, lineHeight: 1.2 }}>{r.title}</h1>
      <div style={{ fontSize: '0.9rem', color: C.muted, margin: '0.6rem 0 1.4rem' }}>
        Reported by{' '}
        <button className="link" style={{ fontSize: '0.9rem' }} onClick={() => onNavigate('triage-profile', { username: r.reporterUsername })}>{r.reporterName}</button>{' '}
        (@{r.reporterUsername}) to {r.programName} · submitted {formatDate(r.submittedAt)} · published {formatDate(r.publishedAt)}
      </div>
      <section style={{ ...cardStyle, marginBottom: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.8rem', fontSize: '0.875rem' }}>
        <div><div style={{ color: C.muted, fontSize: '0.8rem' }}>Asset</div><div style={{ wordBreak: 'break-all' }}>{r.assetUrl}</div></div>
        <div><div style={{ color: C.muted, fontSize: '0.8rem' }}>Type</div><div>{r.assetType}</div></div>
        <div><div style={{ color: C.muted, fontSize: '0.8rem' }}>Class</div><div>{r.vrtName}</div></div>
        <div>
          <div style={{ color: C.muted, fontSize: '0.8rem' }}>PoC video</div>
          {r.pocUrl ? <a href={r.pocUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#c8102e', fontWeight: 600 }}>Watch on Google Drive</a> : <div>none</div>}
        </div>
        <div><div style={{ color: C.muted, fontSize: '0.8rem' }}>Claimed, then rated</div><div>{r.claimedSeverity} → {r.ratedSeverity || 'not rated'}</div></div>
      </section>
      {section('Description', r.description)}
      {section('Steps to reproduce', r.steps)}
      {section('Impact', r.impact)}
      {section('Suggested remediation', r.remediation)}
    </div>
  );
};
