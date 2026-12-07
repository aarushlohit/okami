import React, { useState, useEffect } from 'react';
import { securityLabApi } from '../../api';
import { StudentFinding, StudentFindingStatus } from '../../types';
import { NavView } from '../../components/layout/Sidebar';
import { StatusBadge, Badge } from '../../components/common/Badge';

interface SecurityLabFindingDetailProps {
  findingId?: string;
  onNavigate: (view: NavView) => void;
}

export const SecurityLabFindingDetailView: React.FC<SecurityLabFindingDetailProps> = ({
  findingId,
  onNavigate,
}) => {
  const [loading, setLoading] = useState(true);
  const [finding, setFinding] = useState<StudentFinding | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Revision state
  const [revisionNotes, setRevisionNotes] = useState('');
  const [revisedReproduction, setRevisedReproduction] = useState('');
  const [revisedImpact, setRevisedImpact] = useState('');
  const [submittingRevision, setSubmittingRevision] = useState(false);

  useEffect(() => {
    if (!findingId) {
      setError('No finding ID specified');
      setLoading(false);
      return;
    }

    securityLabApi
      .getFinding(findingId)
      .then((res) => {
        if (res.success && res.data) {
          setFinding(res.data);
          setRevisedImpact(res.data.impact || '');
          setRevisedReproduction((res.data.reproductionSteps || []).join('\n'));
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [findingId]);

  const handleResubmitRevision = async () => {
    if (!findingId) return;
    try {
      setSubmittingRevision(true);
      const reproductionSteps = revisedReproduction
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await securityLabApi.reviseFinding(findingId, {
        notes: revisionNotes,
        reproductionSteps,
        impact: revisedImpact,
      });

      if (res.success && res.data) {
        setFinding(res.data);
        setRevisionNotes('');
      } else {
        setError(res.error?.message || 'Failed to submit revision');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to submit revision');
    } finally {
      setSubmittingRevision(false);
    }
  };

  const renderStatusBadge = (status: StudentFindingStatus) => {
    switch (status) {
      case 'DRAFT':
        return <Badge variant="default">Draft</Badge>;
      case 'SUBMITTED':
        return <Badge variant="primary">Submitted</Badge>;
      case 'UNDER_REVIEW':
        return <Badge variant="warning">Under Review</Badge>;
      case 'ACCEPTED':
        return <Badge variant="success">Accepted</Badge>;
      case 'INFORMATIVE':
        return <Badge variant="info">Informative</Badge>;
      case 'NOT_ACCEPTED':
      case 'REJECTED':
        return <Badge variant="danger">Not Accepted</Badge>;
      case 'CLARIFICATION_REQUESTED':
        return <Badge variant="purple">Clarification Requested</Badge>;
      default:
        return <Badge variant="default">{status}</Badge>;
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
          ← Back to My Findings
        </button>
      </div>

      {loading && (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
          Loading finding details...
        </div>
      )}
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

      {finding && (
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          {/* Header Card */}
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '1.5rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: '0.75rem',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginBottom: '0.25rem',
                  }}
                >
                  <StatusBadge status={finding.severity} />
                  {renderStatusBadge(finding.status)}
                </div>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  {finding.findingTitle}
                </h1>
              </div>
              {finding.score !== undefined && (
                <div
                  style={{
                    textAlign: 'right',
                    backgroundColor: '#f8fafc',
                    padding: '0.5rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.6875rem',
                      textTransform: 'uppercase',
                      color: '#64748b',
                      fontWeight: 700,
                    }}
                  >
                    Faculty Score
                  </div>
                  <div
                    style={{
                      fontSize: '1.5rem',
                      fontWeight: 800,
                      color: finding.score >= 70 ? '#059669' : '#d97706',
                    }}
                  >
                    {finding.score} / 100
                  </div>
                </div>
              )}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '1rem',
                marginTop: '1rem',
                paddingTop: '1rem',
                borderTop: '1px solid #f1f5f9',
                fontSize: '0.8125rem',
              }}
            >
              <div>
                <span style={{ color: '#64748b', fontWeight: 600 }}>Affected Asset: </span>
                <code
                  style={{
                    backgroundColor: '#f1f5f9',
                    padding: '0.1rem 0.3rem',
                    borderRadius: '4px',
                  }}
                >
                  {finding.affectedAsset}
                </code>
              </div>
              <div>
                <span style={{ color: '#64748b', fontWeight: 600 }}>Category: </span>
                <strong style={{ color: '#334155' }}>{finding.category}</strong>
              </div>
              {finding.cwe && (
                <div>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>CWE: </span>
                  <strong style={{ color: '#334155' }}>{finding.cwe}</strong>
                </div>
              )}
              {finding.owaspMapping && (
                <div>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>OWASP: </span>
                  <strong style={{ color: '#334155' }}>{finding.owaspMapping}</strong>
                </div>
              )}
            </div>
          </div>

          {/* Clarification Request Banner */}
          {finding.status === 'CLARIFICATION_REQUESTED' && (
            <div
              style={{
                backgroundColor: '#fdf4ff',
                border: '1px solid #f0abfc',
                borderRadius: '12px',
                padding: '1.5rem',
              }}
            >
              <h2
                style={{
                  fontSize: '1rem',
                  fontWeight: 700,
                  color: '#a21caf',
                  margin: '0 0 0.5rem 0',
                }}
              >
                ACTION REQUIRED: Faculty Requested Clarification
              </h2>
              <div style={{ fontSize: '0.875rem', color: '#86198f', marginBottom: '1rem' }}>
                {finding.clarificationRequest ||
                  'Faculty reviewer requested additional details or clearer evidence for this finding.'}
              </div>

              {/* Revision Form */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '8px',
                  border: '1px solid #e9d5ff',
                  padding: '1rem',
                  display: 'grid',
                  gap: '0.75rem',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.8125rem', color: '#701a75' }}>
                  Submit Clarification & Revision
                </div>

                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: '#475569',
                      marginBottom: '0.25rem',
                    }}
                  >
                    Revision Summary / Notes *
                  </label>
                  <input
                    type="text"
                    value={revisionNotes}
                    onChange={(e) => setRevisionNotes(e.target.value)}
                    placeholder="e.g. Added raw HTTP response dump and clarified step 3..."
                    style={{
                      width: '100%',
                      padding: '0.5rem',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      fontSize: '0.8125rem',
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: '#475569',
                      marginBottom: '0.25rem',
                    }}
                  >
                    Updated Reproduction Steps (One per line)
                  </label>
                  <textarea
                    rows={4}
                    value={revisedReproduction}
                    onChange={(e) => setRevisedReproduction(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.5rem',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      fontSize: '0.8125rem',
                      fontFamily: 'monospace',
                    }}
                  />
                </div>

                <button
                  onClick={handleResubmitRevision}
                  disabled={submittingRevision || !revisionNotes}
                  style={{
                    justifySelf: 'start',
                    backgroundColor: '#c026d3',
                    color: '#ffffff',
                    padding: '0.5rem 1rem',
                    borderRadius: '6px',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.8125rem',
                    cursor: 'pointer',
                  }}
                >
                  Resubmit Revision to Faculty
                </button>
              </div>
            </div>
          )}

          {/* Student Facing Faculty Feedback */}
          {finding.facultyFeedback && (
            <div
              style={{
                backgroundColor: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: '12px',
                padding: '1.25rem',
              }}
            >
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: '#166534',
                  marginBottom: '0.25rem',
                }}
              >
                Faculty Evaluation Feedback
              </div>
              <div style={{ fontSize: '0.875rem', color: '#15803d' }}>
                {finding.facultyFeedback}
              </div>
            </div>
          )}

          {/* Description */}
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '1.5rem',
            }}
          >
            <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#0f172a', marginTop: 0 }}>
              Vulnerability Description
            </h3>
            <div
              style={{
                fontSize: '0.875rem',
                color: '#334155',
                lineHeight: 1.6,
                whiteSpace: 'pre-wrap',
              }}
            >
              {finding.description}
            </div>
          </div>

          {/* Reproduction Steps */}
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '1.5rem',
            }}
          >
            <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#0f172a', marginTop: 0 }}>
              Reproduction Steps
            </h3>
            <ol
              style={{
                margin: 0,
                paddingLeft: '1.25rem',
                fontSize: '0.875rem',
                color: '#334155',
                display: 'grid',
                gap: '0.375rem',
              }}
            >
              {finding.reproductionSteps?.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
          </div>

          {/* Evidence Attachments */}
          {finding.evidence && finding.evidence.length > 0 && (
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '1.5rem',
              }}
            >
              <h3
                style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#0f172a', marginTop: 0 }}
              >
                Attached Proof Evidence
              </h3>
              <div style={{ display: 'grid', gap: '1rem' }}>
                {finding.evidence.map((ev, idx) => (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      padding: '1rem',
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: '0.8125rem',
                        color: '#0f172a',
                        marginBottom: '0.375rem',
                      }}
                    >
                      [{ev.type}] {ev.description}
                    </div>
                    <pre
                      style={{
                        margin: 0,
                        backgroundColor: '#0f172a',
                        color: '#38bdf8',
                        padding: '0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        overflowX: 'auto',
                      }}
                    >
                      {ev.content}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Impact & Remediation */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '1.5rem',
            }}
          >
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '1.5rem',
              }}
            >
              <h3
                style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#0f172a', marginTop: 0 }}
              >
                Business Impact
              </h3>
              <div style={{ fontSize: '0.875rem', color: '#334155', lineHeight: 1.5 }}>
                {finding.impact}
              </div>
            </div>

            {finding.remediation && (
              <div
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '1.5rem',
                }}
              >
                <h3
                  style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#0f172a', marginTop: 0 }}
                >
                  Proposed Remediation
                </h3>
                <div style={{ fontSize: '0.875rem', color: '#334155', lineHeight: 1.5 }}>
                  {finding.remediation}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
