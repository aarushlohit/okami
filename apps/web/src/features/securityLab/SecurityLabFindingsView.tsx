import React, { useState, useEffect } from 'react';
import { securityLabApi } from '../../api';
import { StudentFinding, StudentFindingStatus } from '../../types';
import { NavView } from '../../components/layout/Sidebar';
import { StatusBadge, Badge } from '../../components/common/Badge';

interface SecurityLabFindingsProps {
  onNavigate: (view: NavView, params?: { findingId?: string }) => void;
}

export const SecurityLabFindingsView: React.FC<SecurityLabFindingsProps> = ({ onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [findings, setFindings] = useState<StudentFinding[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [error, setError] = useState<string | null>(null);

  const loadFindings = () => {
    setLoading(true);
    securityLabApi
      .listFindings()
      .then((res) => {
        if (res.success && res.data) {
          setFindings(res.data);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadFindings();
  }, []);

  const filtered = findings.filter((f) => {
    if (filterStatus === 'ALL') return true;
    return f.status === filterStatus;
  });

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
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <button
          onClick={() => onNavigate('security-lab')}
          style={{
            background: 'none',
            border: 'none',
            color: '#2563eb',
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontWeight: 600,
          }}
        >
          ← Back to Security Lab Overview
        </button>
      </div>

      <div
        style={{
          marginBottom: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <div
            style={{
              fontSize: '0.75rem',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: '#0284c7',
              fontWeight: 700,
            }}
          >
            Student Security Reporting
          </div>
          <h1
            style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: '0.25rem 0' }}
          >
            My Security Findings
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>
            Manage drafts, track submission lifecycle, and review faculty evaluations.
          </p>
        </div>
        <button
          onClick={() => onNavigate('security-lab-finding-new')}
          style={{
            backgroundColor: '#2563eb',
            color: '#ffffff',
            padding: '0.625rem 1.25rem',
            borderRadius: '8px',
            border: 'none',
            fontWeight: 600,
            fontSize: '0.875rem',
            cursor: 'pointer',
          }}
        >
          + Create New Finding
        </button>
      </div>

      {/* Filter Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          marginBottom: '1.5rem',
          borderBottom: '1px solid #e2e8f0',
          paddingBottom: '0.5rem',
        }}
      >
        {['ALL', 'DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'CLARIFICATION_REQUESTED'].map(
          (st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: filterStatus === st ? '#2563eb' : 'transparent',
                color: filterStatus === st ? '#ffffff' : '#64748b',
                fontWeight: 600,
                fontSize: '0.8125rem',
                cursor: 'pointer',
              }}
            >
              {st.replace('_', ' ')}
            </button>
          ),
        )}
      </div>

      {loading && (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
          Loading your security findings...
        </div>
      )}
      {error && (
        <div
          style={{
            padding: '1rem',
            backgroundColor: '#fef2f2',
            color: '#b91c1c',
            borderRadius: '8px',
          }}
        >
          {error}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '3rem',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
            No security findings found
          </div>
          <div style={{ fontSize: '0.875rem', color: '#64748b', marginTop: '0.25rem' }}>
            {filterStatus === 'ALL'
              ? "You haven't submitted any vulnerability findings yet."
              : `No findings matching status ${filterStatus}.`}
          </div>
          <button
            onClick={() => onNavigate('security-lab-finding-new')}
            style={{
              marginTop: '1rem',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              padding: '0.5rem 1rem',
              borderRadius: '6px',
              border: 'none',
              fontWeight: 600,
              fontSize: '0.8125rem',
              cursor: 'pointer',
            }}
          >
            Submit Finding Now
          </button>
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            overflow: 'hidden',
          }}
        >
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              textAlign: 'left',
              fontSize: '0.875rem',
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: '#f8fafc',
                  borderBottom: '1px solid #e2e8f0',
                  color: '#475569',
                  fontSize: '0.75rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700 }}>Finding Title</th>
                <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700 }}>Severity</th>
                <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700 }}>Affected Asset</th>
                <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700 }}>Category</th>
                <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700 }}>Status</th>
                <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700 }}>Submitted</th>
                <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700, textAlign: 'right' }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((finding) => {
                const id = finding.id || finding._id || '';
                return (
                  <tr key={id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: '#0f172a' }}>
                      {finding.findingTitle}
                    </td>
                    <td style={{ padding: '1rem 1.25rem' }}>
                      <StatusBadge status={finding.severity} />
                    </td>
                    <td
                      style={{
                        padding: '1rem 1.25rem',
                        color: '#475569',
                        fontFamily: 'monospace',
                        fontSize: '0.8125rem',
                      }}
                    >
                      {finding.affectedAsset}
                    </td>
                    <td style={{ padding: '1rem 1.25rem', color: '#64748b' }}>
                      {finding.category}
                    </td>
                    <td style={{ padding: '1rem 1.25rem' }}>{renderStatusBadge(finding.status)}</td>
                    <td
                      style={{ padding: '1rem 1.25rem', color: '#64748b', fontSize: '0.8125rem' }}
                    >
                      {finding.submittedAt
                        ? new Date(finding.submittedAt).toLocaleDateString()
                        : 'Draft'}
                    </td>
                    <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                      <button
                        onClick={() => onNavigate('security-lab-finding-detail', { findingId: id })}
                        style={{
                          backgroundColor: '#f1f5f9',
                          border: '1px solid #cbd5e1',
                          color: '#0f172a',
                          padding: '0.375rem 0.75rem',
                          borderRadius: '6px',
                          fontWeight: 600,
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                        }}
                      >
                        View Detail →
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
