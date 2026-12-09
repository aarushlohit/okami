import React, { useEffect, useState } from 'react';
import { triageApi } from '../../api';
import { TriageLeaderboardRow } from '../../types';
import { NavView, NavParams } from '../../nav';
import { Badge } from '../../components/common/Badge';
import { C, cardStyle, btnPrimary, btnGhost } from './triageShared';

interface Props {
  onNavigate: (view: NavView, params?: NavParams) => void;
}

const MEDALS = ['#c8102e', '#b0626d', '#8e0b1c'];

export const TriageLeaderboardView: React.FC<Props> = ({ onNavigate }) => {
  const [rows, setRows] = useState<TriageLeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    triageApi
      .leaderboard()
      .then((res) => {
        if (res.success && res.data) setRows(res.data.leaderboard);
        else if (res.error) setError(res.error.message);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ padding: '1.75rem', maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: C.text, margin: 0 }}>Leaderboard</h1>
          <p style={{ color: C.muted, fontSize: '0.9rem', margin: '0.4rem 0 0', maxWidth: '640px', lineHeight: 1.6 }}>
            Points come from accepted, in-scope reports at the analyst-rated severity. Each out-of-scope report takes one away. Select a name to see that researcher’s profile.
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

      {error && <div style={{ color: '#c8102e', marginBottom: '1rem' }}>{error}</div>}
      {loading && <div style={{ color: C.muted }}>Loading…</div>}

      {!loading && rows.length === 0 && (
        <section style={{ ...cardStyle, textAlign: 'center', padding: '2.5rem' }}>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: C.text }}>
            No accepted reports yet
          </div>
          <div style={{ fontSize: '0.875rem', color: C.muted, marginTop: '0.35rem' }}>
            Resolve a report to appear here.
          </div>
        </section>
      )}

      {!loading && rows.length > 0 && (
        <section style={{ ...cardStyle, padding: '0.5rem 0' }}>
          {rows.map((r, i) => (
            <div
              key={r.reporterId}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.9rem',
                padding: '0.8rem 1.1rem',
                borderBottom: i === rows.length - 1 ? 'none' : `1px solid ${C.border}`,
                backgroundColor: i < 3 ? '#fffafa' : 'transparent',
              }}
            >
              <div
                style={{
                  width: '2rem',
                  height: '2rem',
                  borderRadius: '50%',
                  backgroundColor: i < 3 ? MEDALS[i] : '#f1cfd3',
                  color: i < 3 ? '#ffffff' : C.muted,
                  fontWeight: 800,
                  fontSize: '0.875rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {r.rank}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <button className="link" style={{ fontSize: '1rem', textDecoration: 'none' }} onClick={() => onNavigate('triage-profile', { username: r.username })}>
                  {r.name}
                </button>
                <div style={{ fontSize: '0.8rem', color: C.faint }}>@{r.username} · {r.accepted} accepted report(s)</div>
              </div>
              <button style={{ ...btnGhost, padding: '0.3rem 0.7rem', fontSize: '0.8rem' }} onClick={() => onNavigate('triage-profile', { username: r.username })}>
                View profile
              </button>
              <Badge variant="success">{r.points} pts</Badge>
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
