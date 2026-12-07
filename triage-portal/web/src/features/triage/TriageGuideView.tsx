import React, { useEffect, useState } from 'react';
import { triageApi } from '../../api';
import { TriageGuide } from '../../types';
import { NavView, NavParams } from '../../nav';
import { Badge } from '../../components/common/Badge';
import { C, cardStyle, btnPrimary, severityBadge } from './triageShared';

interface Props {
  onNavigate: (view: NavView, params?: NavParams) => void;
}

export const TriageGuideView: React.FC<Props> = ({ onNavigate }) => {
  const [guide, setGuide] = useState<TriageGuide | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    triageApi
      .guide()
      .then((res) => {
        if (res.success && res.data) setGuide(res.data);
        else if (res.error) setError(res.error.message);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return <div style={{ padding: '2rem', color: '#c8102e' }}>{error}</div>;
  }

  if (!guide) {
    return <div style={{ padding: '2rem', color: C.muted }}>Loading guide…</div>;
  }

  const strongBody = Array.isArray(guide.examples.strong.body)
    ? guide.examples.strong.body.join('\n')
    : guide.examples.strong.body;

  return (
    <div style={{ padding: '1.75rem', maxWidth: '1100px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: C.text, margin: 0 }}>
            How to Write a Report
          </h1>
          <p style={{ color: C.muted, fontSize: '0.9rem', margin: '0.4rem 0 0', maxWidth: '640px', lineHeight: 1.6 }}>
            A good report is reproducible by someone who has never seen your screen. Use this
            guide before you submit — triage returns anything an engineer cannot act on.
          </p>
        </div>
        <button style={btnPrimary} onClick={() => onNavigate('triage-submit')}>
          Start a Report
        </button>
      </div>

      {/* Template */}
      <section style={{ ...cardStyle, marginBottom: '1.25rem' }}>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: C.text, marginTop: 0 }}>
          Report structure
        </h2>
        <p style={{ fontSize: '0.8125rem', color: C.muted, marginTop: '-0.25rem', marginBottom: '1rem' }}>
          Recommended title pattern:{' '}
          <code style={{ backgroundColor: '#fdeef0', padding: '0.1rem 0.35rem', borderRadius: '4px' }}>
            {guide.template.title}
          </code>
        </p>
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {guide.template.sections.map((s) => (
            <div
              key={s.name}
              style={{
                border: `1px solid ${C.border}`,
                borderRadius: '3px',
                padding: '0.75rem 0.9rem',
                backgroundColor: '#fffafa',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.875rem', color: C.text }}>{s.name}</div>
              <div style={{ fontSize: '0.8125rem', color: C.muted, marginTop: '0.15rem', lineHeight: 1.5 }}>
                {s.hint}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Weak vs Strong */}
      <section style={{ ...cardStyle, marginBottom: '1.25rem' }}>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: C.text, marginTop: 0 }}>
          Weak vs. strong report
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
          {/* Weak */}
          <div style={{ border: '1px solid #f6b9c0', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ backgroundColor: '#fdeef0', padding: '0.6rem 0.9rem', fontWeight: 700, color: '#c8102e', fontSize: '0.8125rem' }}>
              Will be returned
            </div>
            <div style={{ padding: '0.9rem' }}>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: C.text, marginBottom: '0.5rem' }}>
                {guide.examples.weak.title}
              </div>
              <div style={{ fontSize: '0.8125rem', color: C.muted, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                {Array.isArray(guide.examples.weak.body)
                  ? guide.examples.weak.body.join('\n')
                  : guide.examples.weak.body}
              </div>
              <ul style={{ margin: '0.8rem 0 0', paddingLeft: '1.1rem' }}>
                {guide.examples.weak.why.map((w) => (
                  <li key={w} style={{ fontSize: '0.8125rem', color: '#c8102e', marginBottom: '0.25rem' }}>
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Strong */}
          <div style={{ border: '1px solid #f0b8be', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ backgroundColor: '#fdeef0', padding: '0.6rem 0.9rem', fontWeight: 700, color: '#8e0b1c', fontSize: '0.8125rem' }}>
              Acceptable as-is
            </div>
            <div style={{ padding: '0.9rem' }}>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: C.text, marginBottom: '0.5rem' }}>
                {guide.examples.strong.title}
              </div>
              <pre
                style={{
                  fontSize: '0.75rem',
                  color: C.muted,
                  whiteSpace: 'pre-wrap',
                  margin: 0,
                  lineHeight: 1.6,
                  fontFamily: 'inherit',
                  maxHeight: '260px',
                  overflow: 'auto',
                }}
              >
                {strongBody}
              </pre>
              <ul style={{ margin: '0.8rem 0 0', paddingLeft: '1.1rem' }}>
                {guide.examples.strong.why.map((w) => (
                  <li key={w} style={{ fontSize: '0.8125rem', color: '#8e0b1c', marginBottom: '0.25rem' }}>
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
        {/* Checklist */}
        <section style={cardStyle}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: C.text, marginTop: 0 }}>
            Pre-submission checklist
          </h2>
          <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
            {guide.checklist.map((item) => (
              <li key={item} style={{ fontSize: '0.875rem', color: C.text, marginBottom: '0.5rem', lineHeight: 1.5 }}>
                {item}
              </li>
            ))}
          </ul>
        </section>

        {/* Severity */}
        <section style={cardStyle}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: C.text, marginTop: 0 }}>
            Severity &amp; points
          </h2>
          <p style={{ fontSize: '0.8125rem', color: C.muted, marginTop: '-0.25rem', marginBottom: '0.9rem' }}>
            You claim a severity; the analyst assigns the final rating. Points follow the rated
            severity, never the claim.
          </p>
          <div style={{ display: 'grid', gap: '0.6rem' }}>
            {guide.severityGuide.map((s) => (
              <div
                key={s.severity}
                style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-start', border: `1px solid ${C.border}`, borderRadius: '3px', padding: '0.6rem 0.75rem' }}
              >
                <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '0.3rem', alignItems: 'flex-start' }}>
                  {severityBadge(s.severity)}
                  <Badge variant="success">{s.points} pts</Badge>
                </div>
                <div style={{ fontSize: '0.8125rem', color: C.muted, lineHeight: 1.5 }}>{s.definition}</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.75rem' }}>
        <button style={btnPrimary} onClick={() => onNavigate('triage-submit')}>
          Start a Report
        </button>
        <button style={btnPrimary} onClick={() => onNavigate('triage')}>
          Back to Triage Home
        </button>
      </div>
    </div>
  );
};
