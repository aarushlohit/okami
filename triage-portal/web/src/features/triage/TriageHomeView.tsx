import React, { useEffect, useState } from 'react';
import { triageApi } from '../../api';
import { TriageMe, TriageStats, ProgramSummary } from '../../types';
import { NavView, NavParams } from '../../nav';
import { Badge } from '../../components/common/Badge';
import { C, cardStyle, btnPrimary, btnGhost, statusLabel, formatDate } from './triageShared';

interface Props {
  onNavigate: (view: NavView, params?: NavParams) => void;
}

const STATUS_FLOW: Array<{ status: string; meaning: string }> = [
  { status: 'SUBMITTED', meaning: 'Waiting in the triage queue.' },
  { status: 'TRIAGE_IN_PROGRESS', meaning: 'An analyst is actively reviewing it.' },
  { status: 'NEEDS_MORE_INFO', meaning: 'Returned to you — respond to move it forward.' },
  { status: 'TRIAGED', meaning: 'Confirmed as valid by an analyst. Points awarded.' },
  { status: 'RESOLVED', meaning: 'Accepted and fixed. Points awarded at the rated severity.' },
  { status: 'CLOSED', meaning: 'Finished. An analyst can publish it to Hacktivity.' },
  { status: 'INFORMATIVE', meaning: 'Valid observation, no security impact.' },
  { status: 'DUPLICATE', meaning: 'Already reported. No points.' },
  { status: 'NOT_APPLICABLE', meaning: 'Out of scope or not reproducible.' },
];

export const TriageHomeView: React.FC<Props> = ({ onNavigate }) => {
  const [me, setMe] = useState<TriageMe | null>(null);
  const [stats, setStats] = useState<TriageStats | null>(null);
  const [programs, setPrograms] = useState<ProgramSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([triageApi.me(), triageApi.stats(), triageApi.programs()])
      .then(([meRes, statsRes, progRes]) => {
        if (meRes.success && meRes.data) setMe(meRes.data);
        else if (meRes.error) setError(meRes.error.message);
        if (statsRes.success && statsRes.data) setStats(statsRes.data);
        if (progRes.success && progRes.data) setPrograms(progRes.data.programs);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <div style={{ padding: '2rem', color: '#c8102e' }}>{error}</div>;
  if (!me || !stats) return <div style={{ padding: '2rem', color: C.muted }}>Loading triage…</div>;

  const statTile = (label: string, value: string | number, accent: string) => (
    <div style={{ ...cardStyle, padding: '1rem 1.1rem' }}>
      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: accent, lineHeight: 1.1 }}>
        {value}
      </div>
      <div
        style={{
          fontSize: '0.7rem',
          fontWeight: 700,
          color: C.muted,
          marginTop: '0.35rem',
        }}
      >
        {label}
      </div>
    </div>
  );

  return (
    <div style={{ padding: '1.75rem', maxWidth: '1100px', margin: '0 auto' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '1rem',
          marginBottom: '1.25rem',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: C.text, margin: 0 }}>
              Your triage workspace
            </h1>
          </div>
          <p
            style={{
              color: C.muted,
              fontSize: '0.9rem',
              margin: '0.4rem 0 0',
              maxWidth: '640px',
              lineHeight: 1.6,
            }}
          >
            {me.isAnalyst
              ? 'You have analyst access. Work the queue, assign severities, and leave decisions the reporter can act on.'
              : 'Pick a program, find what is broken and write it up the way real programs expect. An analyst rates it and scores you.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button style={btnGhost} onClick={() => onNavigate('triage-guide')}>
            Writing Guide
          </button>
          <button style={btnPrimary} onClick={() => onNavigate('triage-submit')}>
            New Report
          </button>
        </div>
      </div>

      {/* Stats */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '0.85rem',
          marginBottom: '1.25rem',
        }}
      >
        {statTile('My reports', stats.myReports, C.text)}
        {statTile('Points earned', stats.myPoints, C.brand)}
        {!me.isAnalyst && statTile('Out-of-scope strikes', `${stats.strikes} / ${stats.strikeLimit}`, stats.strikes > 0 ? '#8a0a1f' : C.muted)}
        {me.isAnalyst ? statTile('Queue depth', stats.queueDepth, C.amber) : null}
        {statTile('Total in system', stats.totalReports, C.blue)}
      </div>

      {/* Status breakdown */}
      {Object.keys(stats.byStatus).length > 0 && (
        <section style={{ ...cardStyle, marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: C.text, marginTop: 0 }}>
            Your reports by status
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {Object.entries(stats.byStatus).map(([status, count]) => (
              <div
                key={status}
                style={{
                  border: `1px solid ${C.border}`,
                  borderRadius: '3px',
                  padding: '0.45rem 0.7rem',
                  fontSize: '0.8125rem',
                  color: C.text,
                  display: 'flex',
                  gap: '0.45rem',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontWeight: 600 }}>
                  {statusLabel[status as keyof typeof statusLabel] || status}
                </span>
                <Badge variant="primary">{count}</Badge>
              </div>
            ))}
          </div>
        </section>
      )}

      <section style={{ marginBottom: '1.25rem' }}>
        <h2 style={{ fontSize: '1.25rem', color: C.text, margin: '0 0 0.75rem' }}>Programs</h2>
        {programs.map((p) => (
          <article key={p.id} style={{ ...cardStyle, display: 'flex', gap: '1.25rem', alignItems: 'center', flexWrap: 'wrap', borderColor: C.text }}>
            <div style={{ flex: '1 1 320px', minWidth: 0 }}>
              <div style={{ fontFamily: 'var(--display)', fontSize: '1.45rem', color: C.text }}>{p.name}</div>
              <div style={{ color: C.muted, fontSize: '0.9rem', marginTop: '0.2rem', lineHeight: 1.5 }}>{p.tagline}</div>
              <div style={{ display: 'flex', gap: '1.4rem', marginTop: '0.8rem', flexWrap: 'wrap', fontSize: '0.85rem', color: C.muted }}>
                <span><strong style={{ color: C.text }}>{p.reports}</strong> {p.reports === 1 ? 'report' : 'reports'}</span>
                <span><strong style={{ color: C.text }}>{p.accepted}</strong> accepted</span>
                <span><strong style={{ color: C.text }}>{p.researchers}</strong> {p.researchers === 1 ? 'researcher' : 'researchers'}</span>
                <span><strong style={{ color: C.text }}>{p.pointsAwarded}</strong> points awarded</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button style={btnGhost} onClick={() => onNavigate('triage-program', { programId: p.id })}>Scope and Hall of Fame</button>
              <button style={btnPrimary} onClick={() => onNavigate('triage-submit')}>File a report</button>
            </div>
          </article>
        ))}
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 560px)', gap: '1.25rem', alignItems: 'start' }}>
        <section style={cardStyle}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: C.text, marginTop: 0 }}>
            Report lifecycle
          </h2>
          <p style={{ fontSize: '0.8125rem', color: C.muted, marginTop: '-0.25rem', marginBottom: '0.9rem' }}>
            Transitions are enforced server-side. You cannot skip a state or approve your own report.
          </p>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {STATUS_FLOW.map((s, i) => (
              <div key={s.status} style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start' }}>
                <div
                  style={{
                    width: '1.4rem',
                    height: '1.4rem',
                    borderRadius: '50%',
                    backgroundColor: C.brandSoft,
                    color: C.brandDark,
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    border: '1px solid #f0b8be',
                  }}
                >
                  {i + 1}
                </div>
                <div style={{ fontSize: '0.8125rem', lineHeight: 1.5 }}>
                  <span style={{ fontWeight: 700, color: C.text }}>
                    {statusLabel[s.status as keyof typeof statusLabel] || s.status}
                  </span>
                  <span style={{ color: C.muted }}> — {s.meaning}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

      </div>

      {/* Quick links */}
      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
        <button style={btnPrimary} onClick={() => onNavigate('triage-reports')}>
          My Reports
        </button>
        <button style={btnGhost} onClick={() => onNavigate('triage-leaderboard')}>
          Leaderboard
        </button>
        {me.isAnalyst && (
          <button style={btnGhost} onClick={() => onNavigate('triage-queue')}>
            Triage Queue
          </button>
        )}
      </div>

      <p style={{ fontSize: '0.75rem', color: C.faint, marginTop: '1.5rem' }}>
        Session: {me.email} · role {me.role} · permissions {me.permissions.join(', ')} · loaded{' '}
        {formatDate(new Date().toISOString())}
      </p>
    </div>
  );
};
