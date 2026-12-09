import React from 'react';
import { NavView } from '../../components/layout/Sidebar';
import { IconCheck, IconBot, IconLeads, IconDeals } from '../../components/icons/Icons';

interface SubPageProps {
  onNavigate: (view: NavView) => void;
  page: 'product' | 'solutions' | 'pricing' | 'company';
}

export const MarketingSubPages: React.FC<SubPageProps> = ({ onNavigate, page }) => {
  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header */}
      <header
        style={{
          borderBottom: '1px solid #e2e8f0',
          padding: '1.25rem 2rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#ffffff',
          position: 'sticky',
          top: 0,
          zIndex: 20,
        }}
      >
        <div
          onClick={() => onNavigate('landing')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}
        >
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              backgroundColor: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '1rem',
            }}
          >
            BM
          </div>
          <span style={{ fontWeight: 800, fontSize: '1.125rem', color: '#0f172a' }}>
            BlueMoon Groups
          </span>
        </div>

        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
          <button
            onClick={() => onNavigate('product')}
            style={{
              background: 'none',
              border: 'none',
              fontWeight: page === 'product' ? 700 : 500,
              color: page === 'product' ? '#2563eb' : '#64748b',
              cursor: 'pointer',
            }}
          >
            Product
          </button>
          <button
            onClick={() => onNavigate('solutions')}
            style={{
              background: 'none',
              border: 'none',
              fontWeight: page === 'solutions' ? 700 : 500,
              color: page === 'solutions' ? '#2563eb' : '#64748b',
              cursor: 'pointer',
            }}
          >
            Solutions
          </button>
          <button
            onClick={() => onNavigate('pricing')}
            style={{
              background: 'none',
              border: 'none',
              fontWeight: page === 'pricing' ? 700 : 500,
              color: page === 'pricing' ? '#2563eb' : '#64748b',
              cursor: 'pointer',
            }}
          >
            Pricing
          </button>
          <button
            onClick={() => onNavigate('company')}
            style={{
              background: 'none',
              border: 'none',
              fontWeight: page === 'company' ? 700 : 500,
              color: page === 'company' ? '#2563eb' : '#64748b',
              cursor: 'pointer',
            }}
          >
            Company
          </button>
          <button
            onClick={() => onNavigate('login')}
            style={{
              backgroundColor: '#2563eb',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              padding: '0.5rem 1rem',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
            }}
          >
            Sign In
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main
        style={{
          flex: 1,
          padding: '4rem 2rem',
          maxWidth: '1100px',
          margin: '0 auto',
          width: '100%',
        }}
      >
        {page === 'product' && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
              <div
                style={{
                  fontSize: '0.8125rem',
                  textTransform: 'uppercase',
                  color: '#2563eb',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                }}
              >
                Product Architecture
              </div>
              <h1
                style={{
                  fontSize: '2.5rem',
                  fontWeight: 800,
                  color: '#0f172a',
                  margin: '0.5rem 0 1rem',
                }}
              >
                Built from First Principles
              </h1>
              <p
                style={{
                  color: '#64748b',
                  fontSize: '1.125rem',
                  maxWidth: '650px',
                  margin: '0 auto',
                }}
              >
                BlueMoon combines high-throughput CRM operations with cryptographic audit logging
                and an authorized security assessment engine.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: '2rem',
                marginBottom: '4rem',
              }}
            >
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '16px', padding: '2rem' }}>
                <IconLeads size={28} color="#2563eb" />
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: '1rem' }}>
                  Zero-Trust Multi-Tenancy
                </h3>
                <p style={{ color: '#64748b', fontSize: '0.875rem', lineHeight: 1.6 }}>
                  Strict organization isolation at both the query engine and storage layer ensures
                  cross-tenant data leaks are physically impossible.
                </p>
              </div>
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '16px', padding: '2rem' }}>
                <IconDeals size={28} color="#059669" />
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: '1rem' }}>
                  Separation of Duties
                </h3>
                <p style={{ color: '#64748b', fontSize: '0.875rem', lineHeight: 1.6 }}>
                  Enterprise deals enforce anti-self approval and role boundaries to guarantee
                  compliance with SOC 2, ISO 27001, and corporate financial controls.
                </p>
              </div>
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '16px', padding: '2rem' }}>
                <IconBot size={28} color="#0284c7" />
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: '1rem' }}>
                  Guardrailed AI Workflows
                </h3>
                <p style={{ color: '#64748b', fontSize: '0.875rem', lineHeight: 1.6 }}>
                  Autonomous query assistant with signed confirmation tokens prevents unauthorized
                  state modifications or cross-tenant query contamination.
                </p>
              </div>
            </div>

            <div
              style={{
                backgroundColor: '#f8fafc',
                borderRadius: '16px',
                padding: '3rem',
                border: '1px solid #e2e8f0',
                textAlign: 'center',
              }}
            >
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 1rem 0' }}>
                Experience the Platform Live
              </h2>
              <p style={{ color: '#64748b', margin: '0 0 2rem 0' }}>
                Launch into the full CRM workspace with seeded demo organizations.
              </p>
              <button
                onClick={() => onNavigate('login')}
                style={{
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  padding: '0.75rem 1.75rem',
                  borderRadius: '8px',
                  border: 'none',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Access Live Environment
              </button>
            </div>
          </div>
        )}

        {page === 'solutions' && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
              <div
                style={{
                  fontSize: '0.8125rem',
                  textTransform: 'uppercase',
                  color: '#2563eb',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                }}
              >
                Solutions Matrix
              </div>
              <h1
                style={{
                  fontSize: '2.5rem',
                  fontWeight: 800,
                  color: '#0f172a',
                  margin: '0.5rem 0 1rem',
                }}
              >
                Tailored for Modern Operations
              </h1>
              <p
                style={{
                  color: '#64748b',
                  fontSize: '1.125rem',
                  maxWidth: '650px',
                  margin: '0 auto',
                }}
              >
                Whether accelerating sales velocity or delivering high-touch customer support,
                BlueMoon provides modern, reliable workflows.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                gap: '2rem',
              }}
            >
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '16px', padding: '2.5rem' }}>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: '#2563eb',
                    textTransform: 'uppercase',
                  }}
                >
                  For Sales & Growth
                </span>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0.5rem 0 1rem' }}>
                  Revenue Acceleration
                </h3>
                <p
                  style={{
                    color: '#64748b',
                    fontSize: '0.9375rem',
                    lineHeight: 1.6,
                    marginBottom: '1.5rem',
                  }}
                >
                  Unify lead capture, qualification stages, and deal forecasting in an intuitive
                  Kanban pipeline designed to shorten sales cycles.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[
                    'Automated Lead Qualification',
                    'Kanban Stage Progression',
                    'Live WebSocket Updates',
                  ].map((item) => (
                    <div
                      key={item}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        fontSize: '0.875rem',
                      }}
                    >
                      <IconCheck size={16} color="#2563eb" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ border: '1px solid #e2e8f0', borderRadius: '16px', padding: '2.5rem' }}>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: '#059669',
                    textTransform: 'uppercase',
                  }}
                >
                  For Service & Operations
                </span>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0.5rem 0 1rem' }}>
                  Customer Success & Support
                </h3>
                <p
                  style={{
                    color: '#64748b',
                    fontSize: '0.9375rem',
                    lineHeight: 1.6,
                    marginBottom: '1.5rem',
                  }}
                >
                  Resolve inquiries faster with unified ticket queues, priority SLA tracking, and
                  contextual customer communication history.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[
                    'Multi-Channel Ticket Ingestion',
                    'SLA Timers & Automated Escalations',
                    'Integrated Activity & Interaction History',
                  ].map((item) => (
                    <div
                      key={item}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        fontSize: '0.875rem',
                      }}
                    >
                      <IconCheck size={16} color="#059669" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {page === 'pricing' && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
              <div
                style={{
                  fontSize: '0.8125rem',
                  textTransform: 'uppercase',
                  color: '#2563eb',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                }}
              >
                Transparent Pricing
              </div>
              <h1
                style={{
                  fontSize: '2.5rem',
                  fontWeight: 800,
                  color: '#0f172a',
                  margin: '0.5rem 0 1rem',
                }}
              >
                Simple, Predictable Plans
              </h1>
              <p
                style={{
                  color: '#64748b',
                  fontSize: '1.125rem',
                  maxWidth: '600px',
                  margin: '0 auto',
                }}
              >
                No hidden costs. Full enterprise capability out of the box.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '2rem',
              }}
            >
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '16px', padding: '2rem' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Starter</h3>
                <div style={{ fontSize: '2.25rem', fontWeight: 800, margin: '0.75rem 0 0.25rem' }}>
                  $29
                </div>
                <div style={{ color: '#64748b', fontSize: '0.8125rem', marginBottom: '1.5rem' }}>
                  per seat / month
                </div>
                <p style={{ color: '#475569', fontSize: '0.875rem', lineHeight: 1.5 }}>
                  Essential lead capture, contacts, activities, and visual deal pipelines for
                  growing teams.
                </p>
              </div>

              <div
                style={{
                  border: '2px solid #2563eb',
                  borderRadius: '16px',
                  padding: '2rem',
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: '-12px',
                    right: '1.5rem',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '0.2rem 0.6rem',
                    borderRadius: '9999px',
                  }}
                >
                  Most Popular
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Professional</h3>
                <div style={{ fontSize: '2.25rem', fontWeight: 800, margin: '0.75rem 0 0.25rem' }}>
                  $49
                </div>
                <div style={{ color: '#64748b', fontSize: '0.8125rem', marginBottom: '1.5rem' }}>
                  per seat / month
                </div>
                <p style={{ color: '#475569', fontSize: '0.875rem', lineHeight: 1.5 }}>
                  Full-stack pipeline, support desk, encrypted MinIO document storage, AI assistant,
                  and revenue analytics.
                </p>
              </div>

              <div style={{ border: '1px solid #e2e8f0', borderRadius: '16px', padding: '2rem' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Enterprise</h3>
                <div style={{ fontSize: '2.25rem', fontWeight: 800, margin: '0.75rem 0 0.25rem' }}>
                  Custom
                </div>
                <div style={{ color: '#64748b', fontSize: '0.8125rem', marginBottom: '1.5rem' }}>
                  annual contract
                </div>
                <p style={{ color: '#475569', fontSize: '0.875rem', lineHeight: 1.5 }}>
                  Dedicated sovereign tenant deployment, custom RBAC matrix, immutable audit export,
                  and SLA guarantees.
                </p>
              </div>
            </div>
          </div>
        )}

        {page === 'company' && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
              <div
                style={{
                  fontSize: '0.8125rem',
                  textTransform: 'uppercase',
                  color: '#2563eb',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                }}
              >
                About BlueMoon Groups
              </div>
              <h1
                style={{
                  fontSize: '2.5rem',
                  fontWeight: 800,
                  color: '#0f172a',
                  margin: '0.5rem 0 1rem',
                }}
              >
                Engineering Trust & Excellence
              </h1>
              <p
                style={{
                  color: '#64748b',
                  fontSize: '1.125rem',
                  maxWidth: '650px',
                  margin: '0 auto',
                }}
              >
                We believe enterprise software must be both exquisitely intuitive and
                uncompromisingly secure.
              </p>
            </div>

            <div
              style={{
                maxWidth: '800px',
                margin: '0 auto',
                lineHeight: 1.8,
                color: '#334155',
                fontSize: '1rem',
              }}
            >
              <p>
                BlueMoon Groups was founded on the conviction that sales operations and
                enterprise-grade data governance belong together. Traditional CRM platforms treat
                security as a compliance afterthought, resulting in brittle access controls and
                frequent data leaks.
              </p>
              <p>
                BlueMoon is built from the foundation up with cryptographic multi-tenancy, Row Level
                Security, immutable audit logging, and modern CRM workflows. This allows commercial
                teams to manage leads, deals, tickets, and customer relationships with absolute
                confidence in data isolation and governance.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Mini Footer */}
      <footer
        style={{
          borderTop: '1px solid #e2e8f0',
          padding: '2rem',
          textAlign: 'center',
          color: '#64748b',
          fontSize: '0.8125rem',
        }}
      >
        &copy; 2026 BlueMoon Groups. All rights reserved. &bull;{' '}
        <span style={{ cursor: 'pointer', color: '#2563eb' }} onClick={() => onNavigate('landing')}>
          Back to Home
        </span>
      </footer>
    </div>
  );
};
