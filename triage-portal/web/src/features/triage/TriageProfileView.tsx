import React, { useEffect, useState } from 'react';
import { triageApi } from '../../api';
import { UserProfile } from '../../types';
import { NavView, NavParams } from '../../nav';
import { Badge } from '../../components/common/Badge';
import { C, cardStyle, btnGhost, severityBadge, formatDate } from './triageShared';

interface Props {
  username?: string;
  onNavigate: (view: NavView, params?: NavParams) => void;
}

export const TriageProfileView: React.FC<Props> = ({ username, onNavigate }) => {
  const [p, setP] = useState<UserProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!username) return;
    setP(null);
    setError(null);
    triageApi.profile(username).then((r) => {
      if (r.success && r.data) setP(r.data.profile);
      else setError(r.error?.code === 'NOT_FOUND' ? 'There is no user with that username.' : r.error?.message || 'Could not load the profile.');
    });
  }, [username]);

  if (error) {
    return (
      <div style={{ padding: '2rem', maxWidth: '700px', margin: '0 auto' }}>
        <div style={{ color: '#c8102e', marginBottom: '1rem' }}>{error}</div>
        <button style={btnGhost} onClick={() => onNavigate('triage-leaderboard')}>Back to leaderboard</button>
      </div>
    );
  }
  if (!p) return <div style={{ padding: '2rem', color: C.muted }}>Loading…</div>;

  const tile = (label: string, value: React.ReactNode) => (
    <div style={{ ...cardStyle, padding: '0.9rem 1rem' }}>
      <div style={{ fontFamily: 'var(--display)', fontSize: '1.8rem', color: C.brand, lineHeight: 1.1 }}>{value}</div>
      <div style={{ fontSize: '0.8rem', color: C.muted, marginTop: '0.2rem' }}>{label}</div>
    </div>
  );

  return (
    <div style={{ padding: '1.75rem', maxWidth: '900px', margin: '0 auto' }}>
      <button className="link" style={{ fontSize: '0.85rem', marginBottom: '0.9rem' }} onClick={() => onNavigate('triage-leaderboard')}>Back to leaderboard</button>

      <div style={{ display: 'flex', gap: '1.1rem', alignItems: 'center', marginBottom: '1.4rem', flexWrap: 'wrap' }}>
        <div style={{ width: 72, height: 72, background: C.brand, color: '#fff', fontFamily: 'var(--display)', fontSize: '2.2rem', display: 'grid', placeItems: 'center', borderRadius: 3, border: `2px solid ${C.text}` }}>
          {p.name[0]?.toUpperCase() || '?'}
        </div>
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontSize: '2rem', color: C.text, margin: 0 }}>{p.name}</h1>
          <div style={{ color: C.muted, marginTop: '0.2rem' }}>
            @{p.username} · {p.role === 'analyst' ? 'Analyst' : 'Researcher'}
            {p.joinedAt ? ` · joined ${formatDate(p.joinedAt)}` : ''}
          </div>
          <div style={{ marginTop: '0.5rem' }}>
            {p.hallOfFame ? <Badge variant="success">Hall of Fame</Badge> : <Badge variant="default">Not in the Hall of Fame yet</Badge>}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.8rem', marginBottom: '1.4rem' }}>
        {tile('Points', p.points)}
        {tile('Rank', p.rank ? `#${p.rank}` : 'Unranked')}
        {tile('Reports filed', p.reportsFiled)}
        {tile('Accepted', p.reportsAccepted)}
      </div>

      <section style={{ ...cardStyle, marginBottom: '1.2rem' }}>
        <h2 style={{ fontSize: '1.2rem', color: C.text, marginTop: 0 }}>Hall of Fame</h2>
        {p.findings.length === 0 && <div style={{ color: C.muted }}>No accepted in-scope reports yet.</div>}
        {p.findings.map((f, i) => (
          <div key={i} style={{ display: 'flex', gap: '0.8rem', alignItems: 'center', padding: '0.7rem 0', borderTop: `1px dotted ${C.muted}`, flexWrap: 'wrap' }}>
            {severityBadge(f.severity)}
            <div style={{ flex: 1, minWidth: 180 }}>
              {f.hacktivityId ? (
                <button className="link" onClick={() => onNavigate('triage-hacktivity-report', { reportId: f.hacktivityId! })}>{f.title}</button>
              ) : (
                <span style={{ fontWeight: 600, color: C.text }}>{f.vrtName}</span>
              )}
              <div style={{ fontSize: '0.8rem', color: C.muted }}>{f.program} · {formatDate(f.at)}</div>
            </div>
            <strong style={{ color: C.text }}>{f.points} pts</strong>
          </div>
        ))}
      </section>

      {Object.keys(p.bySeverity).length > 0 && (
        <section style={{ ...cardStyle, marginBottom: '1.2rem' }}>
          <h2 style={{ fontSize: '1.2rem', color: C.text, marginTop: 0 }}>Accepted by severity</h2>
          <div style={{ display: 'flex', gap: '1.2rem', flexWrap: 'wrap' }}>
            {Object.entries(p.bySeverity).map(([sev, n]) => (
              <div key={sev} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                {severityBadge(sev as 'critical')}
                <strong style={{ color: C.text }}>{n}</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      {p.published.length > 0 && (
        <section style={cardStyle}>
          <h2 style={{ fontSize: '1.2rem', color: C.text, marginTop: 0 }}>Published reports</h2>
          {p.published.map((r) => (
            <div key={r.id} style={{ padding: '0.65rem 0', borderTop: `1px dotted ${C.muted}`, display: 'flex', gap: '0.8rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {severityBadge(r.severity)}
              <button className="link" style={{ flex: 1, textAlign: 'left', minWidth: 180 }} onClick={() => onNavigate('triage-hacktivity-report', { reportId: r.id })}>{r.title}</button>
              <span style={{ fontSize: '0.8rem', color: C.muted }}>{formatDate(r.publishedAt)}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
