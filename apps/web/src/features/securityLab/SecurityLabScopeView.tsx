import React, { useState, useEffect } from 'react';
import { securityLabApi } from '../../api';
import { ScopeResponse } from '../../types';
import { NavView } from '../../components/layout/Sidebar';
import { IconAlert, IconCheck } from '../../components/icons/Icons';

interface SecurityLabScopeProps {
  onNavigate: (view: NavView) => void;
}

export const SecurityLabScopeView: React.FC<SecurityLabScopeProps> = ({ onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [scopeData, setScopeData] = useState<ScopeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    securityLabApi
      .getScope()
      .then((res) => {
        if (res.success && res.data) {
          setScopeData(res.data);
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
          Authoritative Scope Definition
        </div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: '0.25rem 0' }}>
          In-Scope & Out-of-Scope Targets
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>
          Live operational boundaries served directly from backend configuration. Non-authorized
          targets are strictly prohibited.
        </p>
      </div>

      {loading && (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
          Loading authoritative scope parameters from backend...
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

      {scopeData && (
        <div style={{ display: 'grid', gap: '2rem' }}>
          {/* In-Scope Targets */}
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
                fontSize: '1.125rem',
                fontWeight: 700,
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '1rem',
              }}
            >
              <IconCheck size={20} color="#059669" />
              IN-SCOPE AUTHORIZED TESTING SURFACES
            </h2>
            <div style={{ display: 'grid', gap: '1rem' }}>
              {scopeData.environments
                .filter((env) => env.scopeStatus === 'IN_SCOPE')
                .map((env, idx) => (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      borderRadius: '8px',
                      padding: '1rem',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '1rem', color: '#166534' }}>
                        {env.name} ({env.type})
                      </div>
                      <span
                        style={{
                          backgroundColor: '#059669',
                          color: '#ffffff',
                          fontSize: '0.6875rem',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '4px',
                          fontWeight: 700,
                        }}
                      >
                        {env.scopeStatus}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: '#15803d', marginTop: '0.375rem' }}>
                      Base URL:{' '}
                      <code
                        style={{
                          backgroundColor: '#dcfce7',
                          padding: '0.1rem 0.3rem',
                          borderRadius: '4px',
                        }}
                      >
                        {env.baseUrl}
                      </code>
                    </div>
                    {env.allowedTargets && env.allowedTargets.length > 0 && (
                      <div style={{ marginTop: '0.75rem' }}>
                        <div
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            color: '#166534',
                            textTransform: 'uppercase',
                          }}
                        >
                          Allowed Host Targets:
                        </div>
                        <ul
                          style={{
                            margin: '0.25rem 0 0 1.25rem',
                            padding: 0,
                            fontSize: '0.8125rem',
                            color: '#15803d',
                          }}
                        >
                          {env.allowedTargets.map((target, tidx) => (
                            <li key={tidx}>
                              <strong>{target.host}</strong>{' '}
                              {target.notes ? `- ${target.notes}` : ''}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>

          {/* Explicitly Out-of-Scope Targets */}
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
                fontSize: '1.125rem',
                fontWeight: 700,
                color: '#b91c1c',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '1rem',
              }}
            >
              <IconAlert size={20} color="#b91c1c" />
              EXPLICITLY OUT-OF-SCOPE PROHIBITED TARGETS
            </h2>
            <div style={{ display: 'grid', gap: '1rem' }}>
              {scopeData.environments
                .filter((env) => env.scopeStatus === 'OUT_OF_SCOPE')
                .map((env, idx) => (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: '8px',
                      padding: '1rem',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '1rem', color: '#991b1b' }}>
                        {env.name} ({env.type})
                      </div>
                      <span
                        style={{
                          backgroundColor: '#b91c1c',
                          color: '#ffffff',
                          fontSize: '0.6875rem',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '4px',
                          fontWeight: 700,
                        }}
                      >
                        {env.scopeStatus}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: '#b91c1c', marginTop: '0.375rem' }}>
                      Rationale:{' '}
                      {env.scopeRationale || 'Explicitly out-of-scope for all student testing.'}
                    </div>
                  </div>
                ))}

              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px dashed #cbd5e1',
                  borderRadius: '8px',
                  padding: '1rem',
                }}
              >
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: '0.875rem',
                    color: '#334155',
                    marginBottom: '0.5rem',
                  }}
                >
                  Infrastructure & System Prohibitions:
                </div>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: '1.25rem',
                    fontSize: '0.8125rem',
                    color: '#475569',
                    display: 'grid',
                    gap: '0.25rem',
                  }}
                >
                  <li>
                    Staging Environment (
                    <code
                      style={{
                        backgroundColor: '#e2e8f0',
                        padding: '0.1rem 0.3rem',
                        borderRadius: '3px',
                      }}
                    >
                      staging.bluemoon.local
                    </code>
                    )
                  </li>
                  <li>Faculty Portal & Administrative Interface (:8443 / :5000)</li>
                  <li>Database Ports (MongoDB :27017, Redis :6379)</li>
                  <li>Object Storage Administrative Consoles (MinIO :9000/:9001)</li>
                  <li>Underlying Docker Daemon and Host Operating System Kernel</li>
                  <li>University or Third-Party Infrastructure outside bluemoon.local</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
