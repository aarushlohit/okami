import React, { useState } from 'react';
import { securityLabApi } from '../../api';
import { FindingSeverity, FindingEvidence } from '../../types';
import { NavView } from '../../components/layout/Sidebar';

interface SecurityLabNewFindingProps {
  onNavigate: (view: NavView) => void;
}

export const SecurityLabNewFindingView: React.FC<SecurityLabNewFindingProps> = ({ onNavigate }) => {
  const [findingTitle, setFindingTitle] = useState('');
  const [severity, setSeverity] = useState<FindingSeverity>('MEDIUM');
  const [affectedAsset, setAffectedAsset] = useState('/api/v1/deals');
  const [endpoint, setEndpoint] = useState('/api/v1/deals');
  const [category, setCategory] = useState('BROKEN_OBJECT_LEVEL_AUTHORIZATION');
  const [cwe, setCwe] = useState('CWE-862');
  const [owaspMapping, setOwaspMapping] = useState('API1:2023');
  const [description, setDescription] = useState('');
  const [prerequisitesText, setPrerequisitesText] = useState(
    'Authenticated sales representative session',
  );
  const [reproductionText, setReproductionText] = useState(
    '1. Authenticate to CRM\n2. Send request to endpoint\n3. Observe unauthorized behavior',
  );
  const [impact, setImpact] = useState('');
  const [remediation, setRemediation] = useState('');

  // Structured evidence list
  const [evidenceType, setEvidenceType] = useState<
    'REQUEST' | 'RESPONSE' | 'SCREENSHOT' | 'LOG_ENTRY' | 'OTHER'
  >('REQUEST');
  const [evidenceDesc, setEvidenceDesc] = useState('');
  const [evidenceContent, setEvidenceContent] = useState('');
  const [evidenceList, setEvidenceList] = useState<FindingEvidence[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const handleAddEvidence = () => {
    if (!evidenceDesc || !evidenceContent) return;
    setEvidenceList([
      ...evidenceList,
      { type: evidenceType, description: evidenceDesc, content: evidenceContent },
    ]);
    setEvidenceDesc('');
    setEvidenceContent('');
  };

  const handleRemoveEvidence = (index: number) => {
    setEvidenceList(evidenceList.filter((_, idx) => idx !== index));
  };

  const executeSave = async (isDraft: boolean) => {
    try {
      setLoading(true);
      setError(null);

      const prerequisites = prerequisitesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const reproductionSteps = reproductionText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await securityLabApi.createFinding({
        findingTitle,
        severity,
        affectedAsset,
        endpoint,
        category,
        cwe,
        owaspMapping,
        description,
        prerequisites,
        reproductionSteps,
        evidence: evidenceList,
        impact,
        remediation,
        isDraft,
      });

      if (res.success) {
        onNavigate('security-lab-findings');
      } else {
        setError(res.error?.message || 'Failed to submit finding');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error submitting finding');
    } finally {
      setLoading(false);
      setShowConfirmModal(false);
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1000px', margin: '0 auto' }}>
      {/* Navigation Breadcrumb */}
      <div style={{ marginBottom: '1.5rem' }}>
        <button
          onClick={() => onNavigate('security-lab-findings')}
          style={{
            background: 'none',
            border: 'none',
            color: '#2563eb',
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontWeight: 600,
          }}
        >
          ← Cancel & Return to My Findings
        </button>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <div
          style={{
            fontSize: '0.75rem',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: '#0284c7',
            fontWeight: 700,
          }}
        >
          Authorized Pentest Reporting
        </div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: '0.25rem 0' }}>
          Document Vulnerability Finding
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>
          Report an authorized security issue discovered during testing. Submit complete
          reproduction steps and evidence.
        </p>
      </div>

      {error && (
        <div
          style={{
            padding: '1rem',
            backgroundColor: '#fef2f2',
            color: '#b91c1c',
            borderRadius: '8px',
            marginBottom: '1.5rem',
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={(e) => e.preventDefault()} style={{ display: 'grid', gap: '1.5rem' }}>
        {/* Basic Information */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '1.5rem',
            display: 'grid',
            gap: '1rem',
          }}
        >
          <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
            1. Finding Overview
          </h2>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: '#334155',
                marginBottom: '0.25rem',
              }}
            >
              Finding Title *
            </label>
            <input
              type="text"
              required
              value={findingTitle}
              onChange={(e) => setFindingTitle(e.target.value)}
              placeholder="e.g. Broken Object Level Authorization in Batch Deal Approval"
              style={{
                width: '100%',
                padding: '0.625rem',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontSize: '0.875rem',
              }}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1rem',
            }}
          >
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: '#334155',
                  marginBottom: '0.25rem',
                }}
              >
                Severity *
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as FindingSeverity)}
                style={{
                  width: '100%',
                  padding: '0.625rem',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  fontSize: '0.875rem',
                  backgroundColor: '#ffffff',
                }}
              >
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
                <option value="INFORMATIONAL">Informational</option>
              </select>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: '#334155',
                  marginBottom: '0.25rem',
                }}
              >
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  fontSize: '0.875rem',
                  backgroundColor: '#ffffff',
                }}
              >
                <option value="BROKEN_OBJECT_LEVEL_AUTHORIZATION">BOLA / IDOR</option>
                <option value="BROKEN_AUTHENTICATION">Broken Authentication</option>
                <option value="MASS_ASSIGNMENT">Mass Assignment</option>
                <option value="BROKEN_FUNCTION_LEVEL_AUTHORIZATION">
                  BFLA / Privilege Escalation
                </option>
                <option value="WORKFLOW_BYPASS">Workflow Bypass / State Machine</option>
                <option value="INFORMATION_DISCLOSURE">Information Disclosure</option>
                <option value="INJECTION">Injection (SQL/NoSQL/Command)</option>
                <option value="SSRF">Server-Side Request Forgery</option>
                <option value="OTHER">Other Vulnerability</option>
              </select>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1rem',
            }}
          >
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: '#334155',
                  marginBottom: '0.25rem',
                }}
              >
                Affected Asset *
              </label>
              <input
                type="text"
                required
                value={affectedAsset}
                onChange={(e) => setAffectedAsset(e.target.value)}
                placeholder="/api/v1/deals/batch-approve"
                style={{
                  width: '100%',
                  padding: '0.625rem',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  fontSize: '0.875rem',
                  fontFamily: 'monospace',
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: '#334155',
                  marginBottom: '0.25rem',
                }}
              >
                Endpoint (Method & Path)
              </label>
              <input
                type="text"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder="POST /api/v1/deals/batch-approve"
                style={{
                  width: '100%',
                  padding: '0.625rem',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  fontSize: '0.875rem',
                  fontFamily: 'monospace',
                }}
              />
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1rem',
            }}
          >
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: '#334155',
                  marginBottom: '0.25rem',
                }}
              >
                CWE Identifier
              </label>
              <input
                type="text"
                value={cwe}
                onChange={(e) => setCwe(e.target.value)}
                placeholder="CWE-862"
                style={{
                  width: '100%',
                  padding: '0.625rem',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  fontSize: '0.875rem',
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: '#334155',
                  marginBottom: '0.25rem',
                }}
              >
                OWASP Mapping
              </label>
              <input
                type="text"
                value={owaspMapping}
                onChange={(e) => setOwaspMapping(e.target.value)}
                placeholder="API1:2023"
                style={{
                  width: '100%',
                  padding: '0.625rem',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  fontSize: '0.875rem',
                }}
              />
            </div>
          </div>
        </div>

        {/* Technical Description & Reproduction */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '1.5rem',
            display: 'grid',
            gap: '1rem',
          }}
        >
          <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
            2. Detailed Technical Explanation
          </h2>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: '#334155',
                marginBottom: '0.25rem',
              }}
            >
              Vulnerability Description *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the vulnerability, why it occurs, and the root logical flaw in detail..."
              style={{
                width: '100%',
                padding: '0.625rem',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontSize: '0.875rem',
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: '#334155',
                marginBottom: '0.25rem',
              }}
            >
              Prerequisites (One per line)
            </label>
            <textarea
              rows={2}
              value={prerequisitesText}
              onChange={(e) => setPrerequisitesText(e.target.value)}
              placeholder="Authenticated session as sales representative&#10;Deal in PENDING status"
              style={{
                width: '100%',
                padding: '0.625rem',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontSize: '0.875rem',
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: '#334155',
                marginBottom: '0.25rem',
              }}
            >
              Reproduction Steps (One step per line) *
            </label>
            <textarea
              required
              rows={4}
              value={reproductionText}
              onChange={(e) => setReproductionText(e.target.value)}
              placeholder="1. Login as sales rep&#10;2. Create deal > $50,000&#10;3. Submit POST to /batch-approve with deal ID"
              style={{
                width: '100%',
                padding: '0.625rem',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontSize: '0.875rem',
                fontFamily: 'monospace',
              }}
            />
          </div>
        </div>

        {/* Evidence Attachments */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '1.5rem',
            display: 'grid',
            gap: '1rem',
          }}
        >
          <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
            3. Proof-of-Exploit Evidence
          </h2>

          {evidenceList.length > 0 && (
            <div style={{ display: 'grid', gap: '0.5rem', marginBottom: '1rem' }}>
              {evidenceList.map((ev, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    padding: '0.75rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontWeight: 700,
                        fontSize: '0.75rem',
                        backgroundColor: '#e2e8f0',
                        padding: '0.1rem 0.4rem',
                        borderRadius: '4px',
                        marginRight: '0.5rem',
                      }}
                    >
                      {ev.type}
                    </span>
                    <strong style={{ fontSize: '0.8125rem' }}>{ev.description}</strong>
                    <div
                      style={{
                        fontSize: '0.75rem',
                        color: '#64748b',
                        fontFamily: 'monospace',
                        marginTop: '0.25rem',
                        maxHeight: '40px',
                        overflow: 'hidden',
                      }}
                    >
                      {ev.content}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveEvidence(idx)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#ef4444',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          <div
            style={{
              border: '1px dashed #cbd5e1',
              borderRadius: '8px',
              padding: '1rem',
              display: 'grid',
              gap: '0.75rem',
              backgroundColor: '#fafafa',
            }}
          >
            <div style={{ fontWeight: 600, fontSize: '0.8125rem', color: '#334155' }}>
              Add Evidence Entry
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: '0.5rem' }}>
              <select
                value={evidenceType}
                onChange={(e) => setEvidenceType(e.target.value as any)}
                style={{
                  padding: '0.5rem',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  fontSize: '0.8125rem',
                }}
              >
                <option value="REQUEST">HTTP Request</option>
                <option value="RESPONSE">HTTP Response</option>
                <option value="SCREENSHOT">Screenshot Reference</option>
                <option value="LOG_ENTRY">Log Snippet</option>
                <option value="OTHER">Other Evidence</option>
              </select>
              <input
                type="text"
                value={evidenceDesc}
                onChange={(e) => setEvidenceDesc(e.target.value)}
                placeholder="Evidence description e.g. HTTP POST /api/v1/deals/batch-approve Payload"
                style={{
                  padding: '0.5rem',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  fontSize: '0.8125rem',
                }}
              />
            </div>
            <textarea
              rows={3}
              value={evidenceContent}
              onChange={(e) => setEvidenceContent(e.target.value)}
              placeholder="Paste raw request/response text or curl command..."
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontSize: '0.8125rem',
                fontFamily: 'monospace',
              }}
            />
            <button
              type="button"
              onClick={handleAddEvidence}
              style={{
                justifySelf: 'start',
                backgroundColor: '#475569',
                color: '#ffffff',
                padding: '0.375rem 0.75rem',
                borderRadius: '6px',
                border: 'none',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              + Attach Evidence Entry
            </button>
          </div>
        </div>

        {/* Impact & Remediation */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '1.5rem',
            display: 'grid',
            gap: '1rem',
          }}
        >
          <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
            4. Business Impact & Remediation
          </h2>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: '#334155',
                marginBottom: '0.25rem',
              }}
            >
              Business & Financial Impact *
            </label>
            <textarea
              required
              rows={3}
              value={impact}
              onChange={(e) => setImpact(e.target.value)}
              placeholder="Explain the real-world operational or financial damage this vulnerability allows..."
              style={{
                width: '100%',
                padding: '0.625rem',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontSize: '0.875rem',
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: '#334155',
                marginBottom: '0.25rem',
              }}
            >
              Proposed Remediation
            </label>
            <textarea
              rows={3}
              value={remediation}
              onChange={(e) => setRemediation(e.target.value)}
              placeholder="Recommended fix (e.g. enforce DealPolicy.canApprove() check inside batch iteration)..."
              style={{
                width: '100%',
                padding: '0.625rem',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontSize: '0.875rem',
              }}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            type="button"
            disabled={loading}
            onClick={() => executeSave(true)}
            style={{
              backgroundColor: '#f1f5f9',
              border: '1px solid #cbd5e1',
              color: '#334155',
              padding: '0.75rem 1.5rem',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
            }}
          >
            Save Draft
          </button>

          <button
            type="button"
            disabled={loading || !findingTitle || !description || !impact}
            onClick={() => setShowConfirmModal(true)}
            style={{
              backgroundColor: '#2563eb',
              color: '#ffffff',
              padding: '0.75rem 1.5rem',
              borderRadius: '8px',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.875rem',
              cursor: 'pointer',
            }}
          >
            Submit Finding for Review
          </button>
        </div>
      </form>

      {/* Submission Confirmation Modal */}
      {showConfirmModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              padding: '2rem',
              maxWidth: '480px',
              width: '90%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#0f172a', marginTop: 0 }}>
              Confirm Formal Submission
            </h3>
            <p style={{ fontSize: '0.875rem', color: '#475569', lineHeight: 1.5 }}>
              You are submitting this finding for faculty review. After submission, direct
              modifications are locked unless faculty explicitly requests a clarification or
              revision.
            </p>
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '0.75rem',
                marginTop: '1.5rem',
              }}
            >
              <button
                onClick={() => setShowConfirmModal(false)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  fontWeight: 600,
                  fontSize: '0.8125rem',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => executeSave(false)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.8125rem',
                  cursor: 'pointer',
                }}
              >
                Submit Finding
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
