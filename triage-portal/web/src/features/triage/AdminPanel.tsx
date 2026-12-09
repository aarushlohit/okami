import React, { useEffect, useState } from 'react';
import { triageApi } from '../../api';
import { TriageReport, TriageScope, TriageSeverity, TriageStatus } from '../../types';
import {
  C, btnGhost, btnPrimary, inputStyle, labelStyle, hintStyle,
  statusLabel, SCOPE_LABEL, SCOPE_OPTIONS, SEVERITY_OPTIONS, DECISION_ACTIONS,
} from './triageShared';

interface Props {
  report: TriageReport;
  onSaved: (r: TriageReport) => void;
  onCancel?: () => void;
}

// Analyst controls: change the label, mark scope, optionally fix the CRM bug,
// and publish a closed report to Hacktivity.
export const AdminPanel: React.FC<Props> = ({ report, onSaved, onCancel }) => {
  const [action, setAction] = useState<TriageStatus>(
    DECISION_ACTIONS.includes(report.status) ? report.status : 'TRIAGED',
  );
  const [severity, setSeverity] = useState<TriageSeverity>(report.ratedSeverity || report.claimedSeverity || 'medium');
  const [scope, setScope] = useState<TriageScope>(
    // An undecided scope would still score points, so start from In scope and let the analyst change it.
    report.scope && report.scope !== 'unassigned' ? report.scope : 'in_scope',
  );
  const [note, setNote] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [autoFix, setAutoFix] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    triageApi.program('bluemoon-crm').then((r) => {
      if (r.success && r.data?.settings) setAutoFix(r.data.settings.autoFix);
    });
  }, []);

  const save = async () => {
    setSaving(true);
    setMessage(null);
    const res = await triageApi.decide(report.id, {
      action,
      ratedSeverity: severity,
      scope,
      autoFix: action === 'TRIAGED' ? autoFix : undefined,
      note: note || undefined,
      internalNote: internalNote || undefined,
    });
    setSaving(false);
    if (res.success && res.data) {
      const fx = res.data.report.autoFix;
      setNote('');
      setInternalNote('');
      const d = res.data;
      const strikeNote =
        scope !== 'out_of_scope'
          ? ''
          : d.reporterBanned
            ? ` Reporter reached ${d.strikeLimit} out-of-scope reports and is now banned. An admin can restore the account on the Users tab.`
            : ` Reporter loses 1 point: strike ${d.reporterStrikes} of ${d.strikeLimit}.`;
      setMessage({
        ok: true,
        text:
          strikeNote ? `Saved as ${statusLabel[action]}.${strikeNote}` :
          action === 'TRIAGED' && fx
            ? fx.status === 'applied' || fx.status === 'already'
              ? `Saved as Triaged. CRM: ${fx.message}`
              : `Saved as Triaged. CRM: ${fx.message}`
            : `Saved as ${statusLabel[action]}.`,
      });
      onSaved(res.data.report);
    } else {
      setMessage({ ok: false, text: res.error?.message || 'Could not save the decision.' });
    }
  };

  const togglePublish = async () => {
    setSaving(true);
    setMessage(null);
    const res = report.published ? await triageApi.unpublish(report.id) : await triageApi.publish(report.id);
    setSaving(false);
    if (res.success && res.data) {
      setMessage({ ok: true, text: res.data.report.published ? 'Published to Hacktivity.' : 'Removed from Hacktivity.' });
      onSaved(res.data.report);
    } else {
      setMessage({ ok: false, text: res.error?.message || 'Could not change publishing.' });
    }
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem', marginBottom: '0.9rem' }}>
        <div>
          <label htmlFor="ap-act" style={labelStyle}>Status label</label>
          <select id="ap-act" value={action} onChange={(e) => setAction(e.target.value as TriageStatus)} style={inputStyle}>
            {DECISION_ACTIONS.map((a) => (
              <option key={a} value={a}>{statusLabel[a]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ap-sev" style={labelStyle}>Rated severity</label>
          <select id="ap-sev" value={severity} onChange={(e) => setSeverity(e.target.value as TriageSeverity)} style={inputStyle}>
            {SEVERITY_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ap-scope" style={labelStyle}>Scope</label>
          <select id="ap-scope" value={scope} onChange={(e) => setScope(e.target.value as TriageScope)} style={inputStyle}>
            {SCOPE_OPTIONS.map((s) => (
              <option key={s} value={s}>{SCOPE_LABEL[s]}</option>
            ))}
          </select>
        </div>
      </div>
      {scope === 'out_of_scope' && (
        <div style={{ ...hintStyle, color: '#c8102e', marginTop: '-0.3rem', marginBottom: '0.8rem' }}>
          Out of scope costs the reporter 1 point and counts as a strike. Five strikes ban the account until an admin restores it.
        </div>
      )}

      {action === 'TRIAGED' && (
        <div style={{ border: `1px dashed ${C.border}`, padding: '0.75rem 0.9rem', marginBottom: '0.9rem', background: C.brandSoft }}>
          <div style={{ fontWeight: 700, fontSize: '0.85rem', color: C.text, marginBottom: '0.35rem' }}>Advanced</div>
          <label style={{ display: 'flex', gap: '0.55rem', alignItems: 'flex-start', fontSize: '0.875rem', color: C.text, cursor: 'pointer', marginBottom: 0 }}>
            <input
              type="checkbox"
              checked={autoFix}
              onChange={(e) => setAutoFix(e.target.checked)}
              style={{ marginTop: '0.2rem', accentColor: '#c8102e' }}
            />
            <span>
              Fix this bug in the CRM automatically
              <span style={{ display: 'block', ...hintStyle, marginTop: '0.15rem' }}>
                When you save as Triaged, the matching vulnerability in the Bluemoon CRM is patched, so the exploit stops working.
                {report.vrtName ? ` Class: ${report.vrtName}.` : ''}
              </span>
            </span>
          </label>
        </div>
      )}

      <div style={{ marginBottom: '0.9rem' }}>
        <label htmlFor="ap-note" style={labelStyle}>Note to reporter</label>
        <textarea id="ap-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why this decision? What would have made it stronger?" style={{ ...inputStyle, resize: 'vertical' }} />
        <div style={hintStyle}>Visible to the reporter.</div>
      </div>
      <div style={{ marginBottom: '1rem' }}>
        <label htmlFor="ap-inote" style={labelStyle}>Internal note</label>
        <textarea id="ap-inote" rows={2} value={internalNote} onChange={(e) => setInternalNote(e.target.value)} placeholder="Analyst-only context." style={{ ...inputStyle, resize: 'vertical' }} />
        <div style={hintStyle}>Never shown to the reporter.</div>
      </div>

      {message && (
        <div role="status" style={{ border: `2px solid ${message.ok ? C.text : '#c8102e'}`, color: message.ok ? C.text : '#c8102e', padding: '0.55rem 0.75rem', fontSize: '0.875rem', marginBottom: '0.9rem', fontWeight: 500 }}>
          {message.text}
        </div>
      )}

      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <button style={btnPrimary} disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save decision'}</button>
        {onCancel && <button style={btnGhost} onClick={onCancel}>Close</button>}
        {report.status === 'CLOSED' && (
          <button style={{ ...btnGhost, marginLeft: 'auto' }} disabled={saving} onClick={togglePublish}>
            {report.published ? 'Remove from Hacktivity' : 'Publish report to Hacktivity'}
          </button>
        )}
      </div>
      {report.status !== 'CLOSED' && (
        <div style={{ ...hintStyle, marginTop: '0.6rem' }}>
          Set the label to Closed and save, then you can publish the report to Hacktivity.
        </div>
      )}
    </div>
  );
};
