import React, { useCallback, useEffect, useState } from 'react';
import { triageApi } from '../../api';
import { ProgramDetail } from '../../types';
import { NavView, NavParams } from '../../nav';
import { C, cardStyle, btnPrimary, btnGhost, severityBadge, formatDate, hintStyle } from './triageShared';

interface Props {
  programId?: string;
  onNavigate: (view: NavView, params?: NavParams) => void;
}

type Tab = 'scope' | 'rewards' | 'fame';

const TABS: { id: Tab; label: string }[] = [
  { id: 'scope', label: 'Scope' },
  { id: 'rewards', label: 'Rewards' },
  { id: 'fame', label: 'Hall of Fame' },
];

const ScopeList: React.FC<{ title: string; label: string; items: { asset: string; note: string }[]; tone: 'in' | 'out' }> = ({ title, label, items, tone }) => (
  <section style={{ ...cardStyle, marginBottom: '1rem', borderColor: tone === 'in' ? C.text : C.border }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.5rem' }}>
      <h2 style={{ fontSize: '1.15rem', color: C.text, margin: 0 }}>{title}</h2>
      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: tone === 'in' ? C.text : '#c8102e' }}>{label}</span>
    </div>
    {items.map((it) => (
      <div key={it.asset} style={{ padding: '0.7rem 0', borderTop: `1px dotted ${C.muted}` }}>
        <div style={{ fontWeight: 600, color: C.text, wordBreak: 'break-word' }}>{it.asset}</div>
        <div style={{ fontSize: '0.85rem', color: C.muted, marginTop: '0.1rem' }}>{it.note}</div>
      </div>
    ))}
  </section>
);

export const TriageProgramView: React.FC<Props> = ({ programId = 'bluemoon-crm', onNavigate }) => {
  const [data, setData] = useState<ProgramDetail | null>(null);
  const [tab, setTab] = useState<Tab>('scope');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    triageApi.program(programId).then((r) => {
      if (r.success && r.data) setData(r.data);
      else setError(r.error?.message || 'Could not load the program.');
    });
  }, [programId]);
  useEffect(() => load(), [load]);

  const toggleFix = async () => {
    if (!data?.settings) return;
    setSaving(true);
    const r = await triageApi.setAutoFix(programId, !data.settings.autoFix);
    setSaving(false);
    if (r.success) load();
    else setError(r.error?.message || 'Could not change the setting.');
  };

  if (error) return <div style={{ padding: '2rem', color: '#c8102e' }}>{error}</div>;
  if (!data) return <div style={{ padding: '2rem', color: C.muted }}>Loading…</div>;
  const p = data.program;

  return (
    <div style={{ padding: '1.75rem', maxWidth: '1000px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: '1.2rem' }}>
        <div style={{ minWidth: 0, flex: '1 1 420px' }}>
          <button className="link" style={{ fontSize: '0.85rem', marginBottom: '0.5rem' }} onClick={() => onNavigate('triage')}>Back to overview</button>
          <h1 style={{ fontSize: '2rem', color: C.text, margin: 0 }}>{p.name}</h1>
          <p style={{ color: C.muted, margin: '0.5rem 0 0', maxWidth: '40rem', lineHeight: 1.6 }}>{p.description}</p>
        </div>
        <button style={btnPrimary} onClick={() => onNavigate('triage-submit')}>File a report</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.8rem', marginBottom: '1.4rem' }}>
        {[['Reports', p.reports], ['Accepted', p.accepted], ['Researchers', p.researchers], ['Points awarded', p.pointsAwarded]].map(([k, v]) => (
          <div key={String(k)} style={{ ...cardStyle, padding: '0.9rem 1rem' }}>
            <div style={{ fontFamily: 'var(--display)', fontSize: '1.7rem', color: C.brand, lineHeight: 1.1 }}>{v}</div>
            <div style={{ fontSize: '0.8rem', color: C.muted, marginTop: '0.2rem' }}>{k}</div>
          </div>
        ))}
      </div>

      <div role="tablist" style={{ display: 'flex', gap: '0.2rem', borderBottom: `2px solid ${C.text}`, marginBottom: '1.2rem' }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            style={{ background: tab === t.id ? C.text : 'transparent', color: tab === t.id ? '#fff' : C.text, border: 0, padding: '0.55rem 1.1rem', fontWeight: 600, fontSize: '0.95rem', borderRadius: '3px 3px 0 0' }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'scope' && (
        <>
          <ScopeList title="In scope" label="Reports here can earn points" items={p.inScope} tone="in" />
          <ScopeList title="Out of scope" label="Reports here cost you a point" items={p.outOfScope} tone="out" />
          <p style={hintStyle}>An analyst marks each report In scope or Out of scope when they triage it. Each out-of-scope report costs 1 point, and five of them ban your account until an admin restores it.</p>
        </>
      )}

      {tab === 'rewards' && (
        <section style={cardStyle}>
          <h2 style={{ fontSize: '1.15rem', color: C.text, marginTop: 0 }}>Points by rated severity</h2>
          {data.rewards.map((r) => (
            <div key={r.severity} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.7rem 0', borderTop: `1px dotted ${C.muted}` }}>
              {severityBadge(r.severity)}
              <span style={{ fontFamily: 'var(--display)', fontSize: '1.2rem', color: C.text }}>{r.points} pts</span>
            </div>
          ))}
          <p style={hintStyle}>The analyst sets the rated severity. Claiming a higher one earns nothing.</p>
        </section>
      )}

      {tab === 'fame' && (
        <section style={cardStyle}>
          <h2 style={{ fontSize: '1.15rem', color: C.text, marginTop: 0, marginBottom: '0.2rem' }}>Hall of Fame</h2>
          <p style={{ ...hintStyle, marginTop: 0, marginBottom: '0.8rem' }}>Researchers with at least one in-scope report an analyst has accepted (Triaged, Resolved or Closed).</p>
          {data.hallOfFame.length === 0 && (
            <div style={{ padding: '1.5rem 0', color: C.muted }}>Nobody is here yet. The first accepted report takes rank 1.</div>
          )}
          {data.hallOfFame.map((h) => (
            <div key={h.username} style={{ padding: '0.9rem 0', borderTop: `1px dotted ${C.muted}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'var(--display)', fontSize: '1.5rem', color: C.brand, width: '2.2rem' }}>{h.rank}</span>
                <div style={{ flex: 1, minWidth: 160 }}>
                  <button className="link" style={{ fontSize: '1rem' }} onClick={() => onNavigate('triage-profile', { username: h.username })}>{h.name}</button>
                  <span style={{ color: C.muted, fontSize: '0.85rem' }}> @{h.username}</span>
                </div>
                {severityBadge(h.topSeverity)}
                <span style={{ fontSize: '0.85rem', color: C.muted }}>{h.accepted} accepted</span>
                <strong style={{ color: C.text, minWidth: '4.5rem', textAlign: 'right' }}>{h.points} pts</strong>
              </div>
              <ul style={{ margin: '0.5rem 0 0 3.1rem', padding: 0, listStyle: 'none', fontSize: '0.85rem', color: C.muted }}>
                {h.findings.map((f, i) => (
                  <li key={i} style={{ padding: '0.12rem 0' }}>
                    {f.hacktivityId ? (
                      <button className="link" style={{ fontSize: '0.85rem' }} onClick={() => onNavigate('triage-hacktivity-report', { reportId: f.hacktivityId! })}>{f.title}</button>
                    ) : (
                      <span style={{ color: C.text }}>{f.vrtName}</span>
                    )}
                    {' '}· {f.severity || 'unrated'} · {formatDate(f.at)}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {data.settings && (
        <section style={{ ...cardStyle, marginTop: '1.5rem', borderStyle: 'dashed', borderColor: C.text }}>
          <h2 style={{ fontSize: '1.05rem', color: C.text, marginTop: 0 }}>Advanced: fix the CRM when a report is triaged</h2>
          <p style={{ color: C.muted, fontSize: '0.9rem', lineHeight: 1.55, margin: '0 0 0.8rem', maxWidth: '40rem' }}>
            When on, saving a report as <strong>Triaged</strong> patches the matching vulnerability in the Bluemoon CRM automatically, so the exploit stops working.
            You can still turn it off for a single report in the decision panel.
          </p>
          <button style={data.settings.autoFix ? btnPrimary : btnGhost} disabled={saving} onClick={toggleFix} aria-pressed={data.settings.autoFix}>
            {data.settings.autoFix ? 'Auto-fix is on. Turn off' : 'Auto-fix is off. Turn on'}
          </button>
        </section>
      )}
    </div>
  );
};
