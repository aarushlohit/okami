import React, { useEffect, useMemo, useRef, useState } from 'react';
import { triageApi } from '../../api';
import { TriageSeverity, ProgramSummary } from '../../types';
import { MarkdownField } from '../../components/MarkdownField';
import { NavView, NavParams } from '../../nav';
import { Badge } from '../../components/common/Badge';
import {
  C,
  cardStyle,
  btnPrimary,
  btnGhost,
  inputStyle,
  labelStyle,
  hintStyle,
  scoreLocally,
  SEVERITY_OPTIONS,
  ASSET_OPTIONS,
} from './triageShared';

interface Props {
  onNavigate: (view: NavView, params?: NavParams) => void;
}

const VRT_PRESETS = [
  { id: 'injection-sqli', name: 'SQL Injection' },
  { id: 'injection-cmd', name: 'Command Injection' },
  { id: 'injection-xss', name: 'Cross-Site Scripting' },
  { id: 'injection-path', name: 'Path Traversal' },
  { id: 'auth-broken-access', name: 'Broken Access Control' },
  { id: 'auth-idor', name: 'IDOR / BOLA' },
  { id: 'auth-session', name: 'Session Management' },
  { id: 'crypto-broken', name: 'Broken Cryptography' },
  { id: 'misconfig-security', name: 'Security Misconfiguration' },
  { id: 'sensitive-data', name: 'Sensitive Data Exposure' },
  { id: 'logic-business', name: 'Business Logic Flaw' },
  { id: 'ssrf', name: 'Server-Side Request Forgery' },
  { id: 'deserialization', name: 'Insecure Deserialization' },
];

// The only link shapes the server accepts for the PoC video.
const DRIVE_LINK = /^https:\/\/drive\.google\.com\/(file\/d\/[A-Za-z0-9_-]{10,100}(\/[a-z]*)?|(open|uc)\?([^#]*&)?id=[A-Za-z0-9_-]{10,100})/;

export const TriageSubmitView: React.FC<Props> = ({ onNavigate }) => {
  const [programs, setPrograms] = useState<ProgramSummary[]>([]);
  const [programId, setProgramId] = useState('');
  const [pocUrl, setPocUrl] = useState('');
  const [title, setTitle] = useState('');
  const [vrtId, setVrtId] = useState('');
  const [vrtName, setVrtName] = useState('');
  const [claimedSeverity, setClaimedSeverity] = useState<TriageSeverity>('medium');
  const [assetType, setAssetType] = useState<'web' | 'api' | 'mobile' | 'network' | 'other'>('api');
  const [assetUrl, setAssetUrl] = useState('');
  const [description, setDescription] = useState('');
  const [steps, setSteps] = useState('');
  const [impact, setImpact] = useState('');
  const [remediation, setRemediation] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  // The Submit button sits at the bottom of a long form; bring the message into view.
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [error]);

  useEffect(() => {
    triageApi.programs().then((r) => r.success && r.data && setPrograms(r.data.programs));
  }, []);

  const pocState: 'empty' | 'ok' | 'bad' = !pocUrl.trim() ? 'empty' : DRIVE_LINK.test(pocUrl.trim()) ? 'ok' : 'bad';

  const quality = useMemo(
    () => scoreLocally({ title, description, steps, impact, remediation, assetUrl }),
    [title, description, steps, impact, remediation, assetUrl],
  );

  const submit = async (status: 'DRAFT' | 'SUBMITTED') => {
    setError(null);
    if (!programId) return setError('Choose the program this report is for.');
    if (status === 'SUBMITTED' && pocState === 'empty') return setError('A proof-of-concept video is required. Upload a screen recording to Google Drive, share it with "Anyone with the link" and paste the link.');
    if (pocState === 'bad') return setError('The PoC link must be a Google Drive file link, like https://drive.google.com/file/d/…/view');
    setSaving(true);
    try {
      const res = await triageApi.createReport({
        programId,
        pocUrl: pocUrl.trim(),
        title,
        vrtId,
        vrtName,
        claimedSeverity,
        assetType,
        assetUrl,
        description,
        steps,
        impact,
        remediation,
        status,
      });
      if (res.success && res.data) {
        onNavigate('triage-report', { reportId: res.data.report.id });
      } else if (res.error) {
        setError(res.error.message);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Submission failed.');
    } finally {
      setSaving(false);
    }
  };

  const field = (
    id: string,
    label: string,
    value: string,
    onChange: (v: string) => void,
    opts: { type?: string; required?: boolean; min?: number; placeholder?: string; rows?: number },
  ) => (
    <div style={{ marginBottom: '0.9rem' }}>
      <label htmlFor={id} style={labelStyle}>
        {label}
        {opts.required && <span style={{ color: '#c8102e' }}> *</span>}
      </label>
      {opts.rows ? (
        <textarea
          id={id}
          rows={opts.rows}
          value={value}
          placeholder={opts.placeholder}
          onChange={(e) => onChange(e.target.value)}
          style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }}
        />
      ) : (
        <input
          id={id}
          type={opts.type || 'text'}
          value={value}
          placeholder={opts.placeholder}
          onChange={(e) => onChange(e.target.value)}
          style={inputStyle}
        />
      )}
      {opts.min !== undefined && (
        <div style={hintStyle}>
          {value.length}/{opts.min} characters minimum for full credit
        </div>
      )}
    </div>
  );

  return (
    <div style={{ padding: '1.75rem', maxWidth: '1100px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: C.text, margin: 0 }}>
            Submit a Report
          </h1>
          <p style={{ color: C.muted, fontSize: '0.9rem', margin: '0.4rem 0 0', maxWidth: '640px', lineHeight: 1.6 }}>
            Fields are validated server-side: types are coerced, lengths capped, URL schemes
            restricted, and only allowlisted keys are ever written to the record.
          </p>
        </div>
        <button style={btnGhost} onClick={() => onNavigate('triage-guide')}>
          Writing Guide
        </button>
      </div>

      <div className="cols-main">
        {/* Form */}
        <div>
          {error && (
            <div
              ref={errorRef}
              role="alert"
              style={{
                border: '1px solid #f6b9c0',
                backgroundColor: '#fdeef0',
                color: '#c8102e',
                borderRadius: '3px',
                padding: '0.7rem 0.9rem',
                fontSize: '0.8125rem',
                marginBottom: '1rem',
              }}
            >
              {error}
            </div>
          )}

          <section style={{ ...cardStyle, marginBottom: '1rem', borderColor: C.text }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, color: C.text, marginTop: 0, marginBottom: '0.9rem' }}>
              Program
            </h2>
            <label htmlFor="program" style={labelStyle}>
              Select program<span style={{ color: '#c8102e' }}> *</span>
            </label>
            <select id="program" value={programId} onChange={(e) => setProgramId(e.target.value)} style={inputStyle}>
              <option value="">Select a program…</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <div style={hintStyle}>
              {programId ? (
                <>
                  Only report what is in scope.{' '}
                  <button type="button" className="link" style={{ fontSize: '0.75rem' }} onClick={() => onNavigate('triage-program', { programId })}>Read the program scope</button>
                </>
              ) : (
                'Every report belongs to one program. Pick the one you tested.'
              )}
            </div>
          </section>

          <section style={{ ...cardStyle, marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, color: C.text, marginTop: 0, marginBottom: '0.9rem' }}>
              Classification
            </h2>

            {field('title', 'Title', title, setTitle, {
              required: true,
              min: 20,
              placeholder: 'Blind SQL injection in /api/v1/leads search allows full database read',
            })}

            <div className="cols-even">
              <div style={{ marginBottom: '0.9rem' }}>
                <label htmlFor="vrt" style={labelStyle}>
                  Vulnerability class
                </label>
                <select
                  id="vrt"
                  value={vrtId}
                  onChange={(e) => {
                    const found = VRT_PRESETS.find((p) => p.id === e.target.value);
                    setVrtId(e.target.value);
                    setVrtName(found ? found.name : '');
                  }}
                  style={inputStyle}
                >
                  <option value="">— select —</option>
                  {VRT_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '0.9rem' }}>
                <label htmlFor="sev" style={labelStyle}>
                  Claimed severity
                </label>
                <select
                  id="sev"
                  value={claimedSeverity}
                  onChange={(e) => setClaimedSeverity(e.target.value as TriageSeverity)}
                  style={inputStyle}
                >
                  {SEVERITY_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <div style={hintStyle}>The analyst assigns the final rating.</div>
              </div>
            </div>

            <div className="cols-side">
              <div style={{ marginBottom: '0.9rem' }}>
                <label htmlFor="atype" style={labelStyle}>
                  Asset type
                </label>
                <select
                  id="atype"
                  value={assetType}
                  onChange={(e) => setAssetType(e.target.value as typeof assetType)}
                  style={inputStyle}
                >
                  {ASSET_OPTIONS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              {field('aurl', 'Affected asset URL', assetUrl, setAssetUrl, {
                required: true,
                placeholder: 'Full URL of the affected endpoint or page',
              })}
            </div>
          </section>

          <section style={{ ...cardStyle, marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, color: C.text, marginTop: 0, marginBottom: '0.9rem' }}>
              Evidence
            </h2>

            <MarkdownField id="desc" label="Description" value={description} onChange={setDescription} required rows={6} minChars={80}
              placeholder={'What is wrong, where, and what an attacker gains.\n\nUse **Markdown**, `code` and screenshots.'} />
            <MarkdownField id="steps" label="Steps to reproduce" value={steps} onChange={setSteps} required rows={8} minChars={80}
              placeholder={'1. Authenticate with a valid account\n2. Send the request below\n3. Observe the response\n\n```http\nGET /api/v1/leads?search=...\n```'} />
            <MarkdownField id="impact" label="Impact" value={impact} onChange={setImpact} required rows={4} minChars={50}
              placeholder="What data or functionality is exposed, and to whom." />
            <MarkdownField id="rem" label="Suggested remediation" value={remediation} onChange={setRemediation} rows={4} minChars={30}
              placeholder="The fix you would apply, or the control that is missing." />

            <div style={{ marginTop: '0.4rem', paddingTop: '1rem', borderTop: `1px dotted ${C.muted}` }}>
              <label htmlFor="poc" style={labelStyle}>
                Proof-of-concept video (Google Drive link)<span style={{ color: '#c8102e' }}> *</span>
              </label>
              <input
                id="poc"
                type="url"
                value={pocUrl}
                onChange={(e) => setPocUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/…/view?usp=sharing"
                aria-invalid={pocState === 'bad'}
                style={{ ...inputStyle, borderColor: pocState === 'bad' ? '#c8102e' : undefined }}
              />
              <div style={{ ...hintStyle, color: pocState === 'bad' ? '#c8102e' : pocState === 'ok' ? C.text : C.muted, fontWeight: pocState === 'empty' ? 400 : 600 }}>
                {pocState === 'ok' && 'Looks like a Drive file link. We check that it is public when you submit.'}
                {pocState === 'bad' && 'That is not a Google Drive file link. It should start with https://drive.google.com/file/d/'}
                {pocState === 'empty' && 'Required. Record the exploit working, upload the video to Google Drive, open Share, set General access to “Anyone with the link”, then paste the link here.'}
              </div>
            </div>
          </section>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button style={btnPrimary} disabled={saving} onClick={() => submit('SUBMITTED')}>
              {saving ? 'Submitting…' : 'Submit for Triage'}
            </button>
            <button style={btnGhost} disabled={saving} onClick={() => submit('DRAFT')}>
              Save as Draft
            </button>
            <button style={btnGhost} onClick={() => onNavigate('triage-reports')}>
              Cancel
            </button>
          </div>
        </div>

        {/* Live quality meter */}
        <aside style={{ position: 'sticky', top: '1rem' }}>
          <section style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h2 style={{ fontSize: '0.95rem', fontWeight: 700, color: C.text, margin: 0 }}>
                Report quality
              </h2>
              <Badge variant={quality.score >= 80 ? 'success' : quality.score >= 50 ? 'warning' : 'danger'}>
                {quality.score}%
              </Badge>
            </div>

            <div
              style={{
                height: '8px',
                borderRadius: '4px',
                backgroundColor: '#f1cfd3',
                overflow: 'hidden',
                marginBottom: '0.9rem',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${quality.score}%`,
                  backgroundColor:
                    quality.score >= 80 ? C.brand : quality.score >= 50 ? '#c8102e' : '#c8102e',
                  transition: 'width 0.25s ease',
                }}
              />
            </div>

            <div style={{ display: 'grid', gap: '0.45rem' }}>
              {quality.checks.map((c) => (
                <div key={c.key} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', fontSize: '0.8125rem' }}>
                  <span style={{ color: c.pass ? C.brand : '#c8102e', fontWeight: 800, width: '0.9rem', flexShrink: 0 }}>
                    {c.pass ? '✓' : '✗'}
                  </span>
                  <span style={{ color: c.pass ? C.text : C.muted, lineHeight: 1.45 }}>{c.label}</span>
                </div>
              ))}
            </div>

            <div style={{ fontSize: '0.75rem', color: C.faint, marginTop: '0.9rem', lineHeight: 1.5 }}>
              The same scoring runs on the server at submission time, so the stored quality score
              cannot be manipulated from the client.
            </div>
          </section>

          <section style={{ ...cardStyle, marginTop: '1rem' }}>
            <h2 style={{ fontSize: '0.95rem', fontWeight: 700, color: C.text, marginTop: 0, marginBottom: '0.6rem' }}>
              Severity reference
            </h2>
            <div style={{ display: 'grid', gap: '0.4rem', fontSize: '0.8125rem', color: C.muted }}>
              <div><strong style={{ color: C.text }}>critical</strong> — 100 pts · full compromise</div>
              <div><strong style={{ color: C.text }}>high</strong> — 50 pts · significant access</div>
              <div><strong style={{ color: C.text }}>medium</strong> — 25 pts · limited exposure</div>
              <div><strong style={{ color: C.text }}>low</strong> — 10 pts · minor issue</div>
              <div><strong style={{ color: C.text }}>informative</strong> — 5 pts · no impact</div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
