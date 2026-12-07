import React, { useState, useEffect } from 'react';
import { securityLabApi } from '../../api';
import { RoeResponse } from '../../types';
import { NavView } from '../../components/layout/Sidebar';
import { IconDocument, IconAlert, IconShield } from '../../components/icons/Icons';

interface SecurityLabRoeProps {
  onNavigate: (view: NavView) => void;
}

export const SecurityLabRoeView: React.FC<SecurityLabRoeProps> = ({ onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [roe, setRoe] = useState<RoeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    securityLabApi
      .getRoe()
      .then((res) => {
        if (res.success && res.data) {
          setRoe(res.data);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Navigation Breadcrumb */}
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
          alignItems: 'flex-start',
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
            Contractual Testing Policy
          </div>
          <h1
            style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: '0.25rem 0' }}
          >
            Rules of Engagement (RoE)
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>
            Official operational parameters governing student penetration testing activities in the
            lab.
          </p>
        </div>
        {roe && (
          <div style={{ textAlign: 'right', fontSize: '0.75rem', color: '#64748b' }}>
            <div>
              Policy Version: <strong>{roe.version}</strong>
            </div>
            <div>Last Updated: {new Date(roe.lastUpdated).toLocaleDateString()}</div>
          </div>
        )}
      </div>

      {loading && (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
          Loading Rules of Engagement document...
        </div>
      )}
      {error && (
        <div
          style={{
            padding: '1rem',
            backgroundColor: '#fef2f2',
            color: '#b91c1c',
            borderRadius: '8px',
            marginBottom: '1rem',
          }}
        >
          {error}
        </div>
      )}

      {roe && (
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          {/* Status Banner */}
          <div
            style={{
              backgroundColor: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: '10px',
              padding: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
            }}
          >
            <IconShield size={24} color="#059669" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#166534' }}>
                CONTRACT STATUS: {roe.contract.status}
              </div>
              <div style={{ fontSize: '0.8125rem', color: '#15803d', marginTop: '0.125rem' }}>
                Effective Date: {roe.contract.effectiveDate} | Lab Domain: {roe.labName}
              </div>
            </div>
          </div>

          {/* Authorized Testing */}
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '1.5rem',
            }}
          >
            <h2
              style={{
                fontSize: '1rem',
                fontWeight: 700,
                color: '#0f172a',
                marginBottom: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <IconDocument size={18} color="#2563eb" />
              1. Authorized Testing Scope & Surfaces
            </h2>
            <ul
              style={{
                margin: 0,
                paddingLeft: '1.25rem',
                display: 'grid',
                gap: '0.5rem',
                fontSize: '0.875rem',
                color: '#334155',
              }}
            >
              {roe.authorizedTesting.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          {/* Prohibited Actions */}
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '1.5rem',
            }}
          >
            <h2
              style={{
                fontSize: '1rem',
                fontWeight: 700,
                color: '#b91c1c',
                marginBottom: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <IconAlert size={18} color="#b91c1c" />
              2. Prohibited Actions & Disqualifying Conditions
            </h2>
            <ul
              style={{
                margin: 0,
                paddingLeft: '1.25rem',
                display: 'grid',
                gap: '0.5rem',
                fontSize: '0.875rem',
                color: '#7f1d1d',
              }}
            >
              {roe.prohibitedActions.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          {/* Evidence Standards & Reporting */}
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
              <h2
                style={{
                  fontSize: '1rem',
                  fontWeight: 700,
                  color: '#0f172a',
                  marginBottom: '0.75rem',
                }}
              >
                3. Evidence Standard Requirements
              </h2>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: '1.25rem',
                  display: 'grid',
                  gap: '0.375rem',
                  fontSize: '0.8125rem',
                  color: '#475569',
                }}
              >
                {roe.evidenceRules.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '1.5rem',
              }}
            >
              <h2
                style={{
                  fontSize: '1rem',
                  fontWeight: 700,
                  color: '#0f172a',
                  marginBottom: '0.75rem',
                }}
              >
                4. Submission & Immutability Rules
              </h2>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: '1.25rem',
                  display: 'grid',
                  gap: '0.375rem',
                  fontSize: '0.8125rem',
                  color: '#475569',
                }}
              >
                {roe.reportingRules.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Faculty Jurisdiction */}
          <div
            style={{
              backgroundColor: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              padding: '1.25rem',
            }}
          >
            <div
              style={{
                fontWeight: 700,
                fontSize: '0.875rem',
                color: '#334155',
                marginBottom: '0.25rem',
              }}
            >
              Faculty Authority & Grading
            </div>
            <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>{roe.facultyAuthority}</div>
          </div>
        </div>
      )}
    </div>
  );
};
