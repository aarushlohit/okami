import React, { useState, useEffect } from 'react';
import { securityLabApi } from '../../api';
import { StudentFinding } from '../../types';
import { NavView } from '../../components/layout/Sidebar';
import { IconShield, IconDocument, IconAlert } from '../../components/icons/Icons';

interface SecurityLabOverviewProps {
  onNavigate: (view: NavView) => void;
}

export const SecurityLabOverviewView: React.FC<SecurityLabOverviewProps> = ({ onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [findings, setFindings] = useState<StudentFinding[]>([]);

  useEffect(() => {
    securityLabApi
      .listFindings()
      .then((res) => {
        if (res.success && res.data) {
          setFindings(res.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const total = findings.length;
  const draftCount = findings.filter((f) => f.status === 'DRAFT').length;
  const submittedCount = findings.filter(
    (f) => f.status === 'SUBMITTED' || f.status === 'UNDER_REVIEW',
  ).length;
  const acceptedCount = findings.filter((f) => f.status === 'ACCEPTED').length;
  const clarificationCount = findings.filter((f) => f.status === 'CLARIFICATION_REQUESTED').length;

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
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
            Cybersecurity Laboratory Portal
          </div>
          <h1
            style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: '0.25rem 0' }}
          >
            Authorized Engagement Dashboard
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>
            Perform authorized black-box testing against CRM API surfaces and submit professional
            findings for faculty review.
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
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          + Submit New Finding
        </button>
      </div>

      {/* Warning Banner */}
      <div
        style={{
          backgroundColor: '#fffbe3',
          borderLeft: '4px solid #f59e0b',
          borderRadius: '8px',
          padding: '1rem 1.25rem',
          marginBottom: '2rem',
          display: 'flex',
          gap: '1rem',
          alignItems: 'flex-start',
        }}
      >
        <IconAlert size={20} color="#d97706" />
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#92400e' }}>
            CRITICAL RULES OF ENGAGEMENT DIRECTIVE
          </div>
          <div style={{ fontSize: '0.8125rem', color: '#78350f', marginTop: '0.25rem' }}>
            Only explicitly authorized targets are in scope (
            <code
              style={{ backgroundColor: '#fef3c7', padding: '0.1rem 0.3rem', borderRadius: '4px' }}
            >
              https://api.bluemoon.local
            </code>
            ). Staging environments, infrastructure ports, and host machines are strictly OUT OF
            SCOPE.
          </div>
        </div>
      </div>

      {/* Engagement Overview Card */}
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '1.5rem',
          marginBottom: '2rem',
        }}
      >
        <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', marginBottom: '1rem' }}>
          Active Training Engagement
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1.5rem',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.75rem',
                color: '#64748b',
                textTransform: 'uppercase',
                fontWeight: 600,
              }}
            >
              Engagement Status
            </div>
            <div
              style={{
                fontSize: '1rem',
                fontWeight: 700,
                color: '#059669',
                marginTop: '0.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.375rem',
              }}
            >
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: '#10b981',
                }}
              ></span>
              ACTIVE
            </div>
          </div>
          <div>
            <div
              style={{
                fontSize: '0.75rem',
                color: '#64748b',
                textTransform: 'uppercase',
                fontWeight: 600,
              }}
            >
              Authorized Target
            </div>
            <div
              style={{
                fontSize: '0.9375rem',
                fontWeight: 600,
                color: '#0f172a',
                marginTop: '0.25rem',
              }}
            >
              api.bluemoon.local
            </div>
          </div>
          <div>
            <div
              style={{
                fontSize: '0.75rem',
                color: '#64748b',
                textTransform: 'uppercase',
                fontWeight: 600,
              }}
            >
              Environment
            </div>
            <div
              style={{
                fontSize: '0.9375rem',
                fontWeight: 600,
                color: '#2563eb',
                marginTop: '0.25rem',
              }}
            >
              LAB (Production Replica)
            </div>
          </div>
          <div>
            <div
              style={{
                fontSize: '0.75rem',
                color: '#64748b',
                textTransform: 'uppercase',
                fontWeight: 600,
              }}
            >
              Scope Status
            </div>
            <div
              style={{
                fontSize: '0.9375rem',
                fontWeight: 600,
                color: '#059669',
                marginTop: '0.25rem',
              }}
            >
              IN_SCOPE
            </div>
          </div>
        </div>
      </div>

      {/* Real Real-time Student Metrics */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem',
        }}
      >
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '1.25rem',
          }}
        >
          <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
            TOTAL FINDINGS
          </div>
          <div
            style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', marginTop: '0.25rem' }}
          >
            {loading ? '...' : total}
          </div>
        </div>
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '1.25rem',
          }}
        >
          <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>DRAFTS</div>
          <div
            style={{ fontSize: '1.75rem', fontWeight: 800, color: '#475569', marginTop: '0.25rem' }}
          >
            {loading ? '...' : draftCount}
          </div>
        </div>
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '1.25rem',
          }}
        >
          <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>UNDER REVIEW</div>
          <div
            style={{ fontSize: '1.75rem', fontWeight: 800, color: '#d97706', marginTop: '0.25rem' }}
          >
            {loading ? '...' : submittedCount}
          </div>
        </div>
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '1.25rem',
          }}
        >
          <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>ACCEPTED</div>
          <div
            style={{ fontSize: '1.75rem', fontWeight: 800, color: '#059669', marginTop: '0.25rem' }}
          >
            {loading ? '...' : acceptedCount}
          </div>
        </div>
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '1.25rem',
          }}
        >
          <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
            CLARIFICATION REQ
          </div>
          <div
            style={{ fontSize: '1.75rem', fontWeight: 800, color: '#c026d3', marginTop: '0.25rem' }}
          >
            {loading ? '...' : clarificationCount}
          </div>
        </div>
      </div>

      {/* Quick Action Navigation Buttons */}
      <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#0f172a', marginBottom: '1rem' }}>
        Laboratory Actions & Resources
      </h2>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1rem',
        }}
      >
        <button
          onClick={() => onNavigate('security-lab-roe')}
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '1.25rem',
            textAlign: 'left',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#2563eb')}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#e2e8f0')}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '0.5rem',
            }}
          >
            <IconDocument size={20} color="#2563eb" />
            <span style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#0f172a' }}>
              Rules of Engagement
            </span>
          </div>
          <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>
            Read authorized testing parameters, evidence requirements, and prohibited techniques.
          </div>
        </button>

        <button
          onClick={() => onNavigate('security-lab-scope')}
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '1.25rem',
            textAlign: 'left',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#2563eb')}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#e2e8f0')}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '0.5rem',
            }}
          >
            <IconShield size={20} color="#059669" />
            <span style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#0f172a' }}>
              View Scope Boundaries
            </span>
          </div>
          <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>
            Check authoritative in-scope API endpoints and explicitly out-of-scope honeypot targets.
          </div>
        </button>

        <button
          onClick={() => onNavigate('security-lab-findings')}
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '1.25rem',
            textAlign: 'left',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#2563eb')}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#e2e8f0')}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '0.5rem',
            }}
          >
            <IconDocument size={20} color="#d97706" />
            <span style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#0f172a' }}>
              My Submitted Findings
            </span>
          </div>
          <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>
            Track review status, faculty feedback notes, and submit requested clarifications.
          </div>
        </button>
      </div>
    </div>
  );
};
