import React from 'react';
import { bluemoonAssets } from '../../assets/bluemoonAssets';
import {
  IconShield,
  IconCheck,
  IconBuilding,
  IconLock,
  IconClock,
  IconBarChart,
  IconLeads,
  IconContacts,
  IconDeals,
  IconTickets,
  IconDocument,
  IconBriefcase,
  IconGitBranch,
} from '../../components/icons/Icons';
import { NavView } from '../../components/layout/Sidebar';

interface LandingPageProps {
  onNavigate: (view: NavView) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        color: '#0f172a',
        fontFamily: 'var(--bm-font-sans)',
        overflowX: 'hidden',
      }}
    >
      {/* Top Marketing Navigation */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid #e2e8f0',
          padding: '0.65rem 2.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '60px',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '3rem' }}>
          <div
            onClick={() => onNavigate('landing')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer' }}
          >
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(37, 99, 235, 0.35)',
              }}
            >
              <div
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  backgroundColor: '#ffffff',
                  opacity: 0.9,
                }}
              />
            </div>
            <div
              style={{
                fontWeight: 700,
                fontSize: '1.1rem',
                letterSpacing: '-0.02em',
                color: '#0f172a',
              }}
            >
              BlueMoon Groups
            </div>
          </div>

          <nav style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
            <button
              onClick={() => onNavigate('product')}
              style={{
                background: 'none',
                border: 'none',
                color: '#334155',
                fontWeight: 500,
                fontSize: '0.875rem',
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
                color: '#334155',
                fontWeight: 500,
                fontSize: '0.875rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
              }}
            >
              Solutions <span style={{ fontSize: '0.65rem', color: '#64748b' }}>⌵</span>
            </button>
            <button
              onClick={() => onNavigate('solutions')}
              style={{
                background: 'none',
                border: 'none',
                color: '#334155',
                fontWeight: 500,
                fontSize: '0.875rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
              }}
            >
              Resources <span style={{ fontSize: '0.65rem', color: '#64748b' }}>⌵</span>
            </button>
            <button
              onClick={() => onNavigate('pricing')}
              style={{
                background: 'none',
                border: 'none',
                color: '#334155',
                fontWeight: 500,
                fontSize: '0.875rem',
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
                color: '#334155',
                fontWeight: 500,
                fontSize: '0.875rem',
                cursor: 'pointer',
              }}
            >
              Company
            </button>
          </nav>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <button
            onClick={() => onNavigate('login')}
            style={{
              background: 'none',
              border: 'none',
              color: '#0f172a',
              fontWeight: 500,
              fontSize: '0.875rem',
              cursor: 'pointer',
              padding: '0.4rem 0.6rem',
            }}
          >
            Sign in
          </button>
          <button
            onClick={() => onNavigate('signup')}
            style={{
              backgroundColor: '#0f172a',
              color: '#ffffff',
              border: 'none',
              borderRadius: '9999px',
              fontWeight: 600,
              fontSize: '0.84rem',
              padding: '0.45rem 1.15rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.15)',
              transition: 'all 150ms ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#1e293b')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#0f172a')}
          >
            <span>Start free</span>
            <span style={{ fontSize: '0.85rem' }}>→</span>
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section
        style={{
          position: 'relative',
          padding: '4.5rem 2.5rem 2rem',
          maxWidth: '1240px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: '52% 48%',
          gap: '2rem',
          alignItems: 'center',
        }}
      >
        {/* Left Column: Eyebrow, Headline, Paragraph, CTAs, Feature Row */}
        <div>
          <div
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#64748b',
              marginBottom: '1rem',
            }}
          >
            CUSTOMER RELATIONSHIPS. HIGHER POSSIBILITIES.
          </div>

          <h1
            style={{
              fontSize: 'clamp(2.75rem, 4.2vw, 3.85rem)',
              fontWeight: 800,
              letterSpacing: '-0.035em',
              lineHeight: 1.08,
              color: '#0f172a',
              margin: '0 0 1.25rem 0',
            }}
          >
            The modern CRM
            <br />
            for <span style={{ color: '#2563eb' }}>ambitious</span> teams.
          </h1>

          <p
            style={{
              fontSize: '1rem',
              color: '#475569',
              lineHeight: 1.6,
              maxWidth: '460px',
              margin: '0 0 1.75rem 0',
            }}
          >
            Unify leads, companies, deals, support, and analytics in a single, secure platform.
            Built for growth. Designed for people.
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.85rem',
              flexWrap: 'wrap',
              marginBottom: '2.5rem',
            }}
          >
            <button
              onClick={() => onNavigate('signup')}
              style={{
                backgroundColor: '#0f172a',
                color: '#ffffff',
                border: 'none',
                borderRadius: '9999px',
                padding: '0.65rem 1.45rem',
                fontSize: '0.9rem',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(15, 23, 42, 0.18)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                transition: 'all 150ms ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#1e293b')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#0f172a')}
            >
              <span>Start free</span>
              <span style={{ fontSize: '0.95rem' }}>→</span>
            </button>

            <button
              onClick={() => onNavigate('login')}
              style={{
                backgroundColor: '#ffffff',
                color: '#0f172a',
                border: '1px solid #cbd5e1',
                borderRadius: '9999px',
                padding: '0.65rem 1.35rem',
                fontSize: '0.9rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 150ms ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
            >
              <span style={{ fontSize: '0.75rem', color: '#0f172a' }}>▶</span>
              <span>Watch demo</span>
            </button>
          </div>

          {/* Feature Row beneath CTA */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '1.25rem',
              paddingTop: '1.25rem',
              borderTop: '1px solid #f1f5f9',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
              <div
                style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '6px',
                  backgroundColor: '#eff6ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#2563eb',
                  flexShrink: 0,
                  marginTop: '2px',
                }}
              >
                <IconCheck size={14} color="#2563eb" />
              </div>
              <div>
                <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#0f172a' }}>
                  Get started in minutes
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '1px' }}>
                  No complex setup
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
              <div
                style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '6px',
                  backgroundColor: '#eff6ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#2563eb',
                  flexShrink: 0,
                  marginTop: '2px',
                }}
              >
                <IconShield size={14} color="#2563eb" />
              </div>
              <div>
                <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#0f172a' }}>
                  Enterprise-grade security
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '1px' }}>
                  Your data stays yours
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
              <div
                style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '6px',
                  backgroundColor: '#eff6ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#2563eb',
                  flexShrink: 0,
                  marginTop: '2px',
                }}
              >
                <IconBuilding size={14} color="#2563eb" />
              </div>
              <div>
                <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#0f172a' }}>
                  Built for teams
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '1px' }}>
                  From startup to enterprise
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Floating Orbital Blue Globe with Cursive Text */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          {/* Subtle blue radial light */}
          <div
            style={{
              position: 'absolute',
              width: '450px',
              height: '450px',
              background:
                'radial-gradient(circle, rgba(37, 99, 235, 0.18) 0%, rgba(56, 189, 248, 0.05) 60%, transparent 80%)',
              borderRadius: '50%',
              zIndex: 0,
            }}
          />

          {/* Floating Globe Image */}
          <img
            src={bluemoonAssets.globeHero}
            alt="BlueMoon Orbital Globe"
            style={{
              width: '100%',
              maxWidth: '430px',
              height: 'auto',
              position: 'relative',
              zIndex: 1,
              filter: 'drop-shadow(0 15px 35px rgba(37, 99, 235, 0.2))',
              userSelect: 'none',
              pointerEvents: 'none',
            }}
          />

          {/* Script / Cursive text on the lower right matching mockup */}
          <div
            style={{
              position: 'absolute',
              bottom: '15px',
              right: '20px',
              zIndex: 2,
              fontFamily: 'Georgia, "Playfair Display", "Times New Roman", serif',
              fontStyle: 'italic',
              fontSize: '1.25rem',
              lineHeight: 1.25,
              color: '#475569',
              textAlign: 'right',
              pointerEvents: 'none',
              textShadow: '0 1px 2px rgba(255, 255, 255, 0.8)',
            }}
          >
            <div>Stronger</div>
            <div>Relationships.</div>
            <div style={{ marginTop: '2px' }}>Brighter</div>
            <div>Tomorrows.</div>
          </div>
        </div>
      </section>

      {/* Mountain Horizon Strip spanning full width */}
      <div
        style={{
          width: '100%',
          height: '140px',
          position: 'relative',
          overflow: 'hidden',
          marginTop: '-1rem',
          userSelect: 'none',
          pointerEvents: 'none',
        }}
      >
        <img
          src={bluemoonAssets.mountains}
          alt="Snowy Mountains Horizon"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center 30%',
            opacity: 0.85,
            maskImage:
              'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 40%, rgba(0,0,0,0) 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 40%, rgba(0,0,0,0) 100%)',
          }}
        />
      </div>

      {/* Trusted By Strip with logos & CEO Quote matching mockup */}
      <section
        style={{
          borderTop: '1px solid #f1f5f9',
          borderBottom: '1px solid #f1f5f9',
          padding: '1.75rem 2.5rem',
          backgroundColor: '#ffffff',
        }}
      >
        <div
          style={{
            maxWidth: '1240px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '2rem',
          }}
        >
          {/* Left: Companies list */}
          <div>
            <div
              style={{
                fontSize: '0.6875rem',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: '#94a3b8',
                fontWeight: 700,
                marginBottom: '1rem',
              }}
            >
              TRUSTED BY INNOVATIVE COMPANIES
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '2.5rem',
                flexWrap: 'wrap',
              }}
            >
              {[
                { name: 'Acme Corp', icon: '⬡' },
                { name: 'Globex', icon: '🌐' },
                { name: 'Initech', icon: '🏢' },
                { name: 'Umbra', icon: '🛡️' },
                { name: 'StellarTech', icon: '✦' },
                { name: 'Arcadia', icon: '🏛️' },
              ].map((c) => (
                <div
                  key={c.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    color: '#64748b',
                    fontWeight: 600,
                    fontSize: '0.875rem',
                  }}
                >
                  <span style={{ fontSize: '0.95rem', opacity: 0.8 }}>{c.icon}</span>
                  <span>{c.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Quote from CEO */}
          <div
            style={{
              maxWidth: '380px',
              borderLeft: '2px solid #e2e8f0',
              paddingLeft: '1.25rem',
            }}
          >
            <div
              style={{
                fontSize: '0.8125rem',
                color: '#475569',
                fontStyle: 'italic',
                lineHeight: 1.5,
              }}
            >
              &ldquo;BlueMoon transformed how we work with customers. It's simply a better way to
              build relationships.&rdquo;
            </div>
            <div
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#2563eb',
                marginTop: '0.35rem',
              }}
            >
              — CEO, Acme Corp
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: One Workspace. Every Relationship. (Editorial Product Preview) */}
      <section style={{ padding: '6rem 2rem', maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 4rem' }}>
          <div
            style={{
              fontSize: '0.8125rem',
              textTransform: 'uppercase',
              color: '#2563eb',
              fontWeight: 700,
              letterSpacing: '0.08em',
              marginBottom: '0.75rem',
            }}
          >
            One Workspace. Every Relationship.
          </div>
          <h2
            style={{
              fontSize: '2.5rem',
              fontWeight: 800,
              color: '#0f172a',
              letterSpacing: '-0.02em',
              lineHeight: 1.2,
              margin: '0 0 1rem 0',
            }}
          >
            Everything your team needs
            <br />
            to move relationships forward.
          </h2>
          <p style={{ color: '#64748b', fontSize: '1.0625rem', lineHeight: 1.6, margin: 0 }}>
            Bring sales, support, customer intelligence, documents, and operational workflows into
            one connected workspace.
          </p>
        </div>

        {/* Product Capabilities Editorial Composition */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.25fr) minmax(0, 1fr)',
            gap: '3rem',
            alignItems: 'center',
          }}
        >
          {/* Left: Large Real CRM Component Preview */}
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '20px',
              padding: '1.75rem',
              boxShadow: '0 20px 40px -15px rgba(15, 23, 42, 0.08)',
              overflow: 'hidden',
            }}
          >
            {/* Window chrome header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '1rem',
                borderBottom: '1px solid #f1f5f9',
                marginBottom: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    backgroundColor: '#ef4444',
                  }}
                />
                <span
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    backgroundColor: '#f59e0b',
                  }}
                />
                <span
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    backgroundColor: '#10b981',
                  }}
                />
                <span
                  style={{
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    color: '#475569',
                    marginLeft: '0.5rem',
                  }}
                >
                  Enterprise Relationship Workspace
                </span>
              </div>
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: '#2563eb',
                  backgroundColor: '#eff6ff',
                  padding: '0.25rem 0.625rem',
                  borderRadius: '9999px',
                }}
              >
                ● Live Realtime Sync
              </div>
            </div>

            {/* Account & Customer Information Header */}
            <div
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '0.875rem 1rem',
                marginBottom: '1rem',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 800, color: '#0f172a' }}>
                    Acme Corporation
                  </span>
                  <span
                    style={{
                      fontSize: '0.6875rem',
                      fontWeight: 700,
                      backgroundColor: '#eff6ff',
                      color: '#2563eb',
                      padding: '0.15rem 0.45rem',
                      borderRadius: '4px',
                    }}
                  >
                    Enterprise Tier
                  </span>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.125rem' }}>
                  Primary Contact: <strong>Sarah Chen</strong> (VP of Operations) ·
                  sarah.chen@acme.com
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div
                  style={{
                    fontSize: '0.6875rem',
                    color: '#64748b',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                  }}
                >
                  Revenue Overview
                </div>
                <div style={{ fontSize: '0.9375rem', fontWeight: 800, color: '#059669' }}>
                  $1,120,000 Won{' '}
                  <span style={{ color: '#64748b', fontWeight: 500, fontSize: '0.75rem' }}>
                    · $1.02M Active
                  </span>
                </div>
              </div>
            </div>

            {/* Pipeline Stage Summary Strip */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '0.625rem',
                marginBottom: '1rem',
              }}
            >
              {[
                { stage: 'Qualification', amount: '$320,000', count: '8 deals', color: '#2563eb' },
                { stage: 'Proposal', amount: '$410,000', count: '5 deals', color: '#7c3aed' },
                { stage: 'Negotiation', amount: '$298,000', count: '5 deals', color: '#0284c7' },
                { stage: 'Won', amount: '$1,120,000', count: '12 deals', color: '#059669' },
              ].map((s) => (
                <div
                  key={s.stage}
                  style={{
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderTop: `3px solid ${s.color}`,
                    borderRadius: '8px',
                    padding: '0.625rem 0.75rem',
                  }}
                >
                  <div style={{ fontSize: '0.6875rem', color: '#64748b', fontWeight: 600 }}>
                    {s.stage}
                  </div>
                  <div
                    style={{
                      fontSize: '0.875rem',
                      fontWeight: 800,
                      color: '#0f172a',
                      margin: '0.15rem 0',
                    }}
                  >
                    {s.amount}
                  </div>
                  <div style={{ fontSize: '0.6875rem', color: '#94a3b8' }}>{s.count}</div>
                </div>
              ))}
            </div>

            {/* Sample Active Deals Table */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                marginBottom: '1rem',
              }}
            >
              {[
                {
                  name: 'Acme Cloud Platform Migration',
                  company: 'Acme Corp',
                  val: '$420,000',
                  status: 'WON',
                  tag: 'High Priority',
                },
                {
                  name: 'Global CRM License Expansion',
                  company: 'Globex Inc.',
                  val: '$280,000',
                  status: 'NEGOTIATION',
                  tag: 'Approved',
                },
                {
                  name: 'Sovereign Multi-Tenant Deployment',
                  company: 'Initech',
                  val: '$176,000',
                  status: 'PROPOSAL',
                  tag: 'Under Review',
                },
              ].map((deal) => (
                <div
                  key={deal.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.625rem 0.875rem',
                    backgroundColor: '#ffffff',
                    border: '1px solid #f1f5f9',
                    borderRadius: '8px',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#0f172a' }}>
                      {deal.name}
                    </div>
                    <div style={{ fontSize: '0.6875rem', color: '#64748b' }}>{deal.company}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                    <span style={{ fontSize: '0.8125rem', fontWeight: 800, color: '#0f172a' }}>
                      {deal.val}
                    </span>
                    <span
                      style={{
                        fontSize: '0.625rem',
                        fontWeight: 700,
                        padding: '0.15rem 0.4rem',
                        borderRadius: '4px',
                        backgroundColor:
                          deal.status === 'WON'
                            ? '#ecfdf5'
                            : deal.status === 'NEGOTIATION'
                              ? '#eff6ff'
                              : '#fef3c7',
                        color:
                          deal.status === 'WON'
                            ? '#059669'
                            : deal.status === 'NEGOTIATION'
                              ? '#2563eb'
                              : '#d97706',
                      }}
                    >
                      {deal.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Recent Activity Feed Snippet */}
            <div
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '0.75rem 0.875rem',
              }}
            >
              <div
                style={{
                  fontSize: '0.6875rem',
                  fontWeight: 700,
                  color: '#475569',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  marginBottom: '0.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>Recent Relationship Activity</span>
                <span style={{ fontSize: '0.625rem', color: '#94a3b8' }}>Live Feed</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.6875rem',
                  }}
                >
                  <span style={{ color: '#0f172a' }}>
                    <span style={{ color: '#059669', fontWeight: 700 }}>● Contract Signed</span> —
                    Acme Master Services Agreement v2.4
                  </span>
                  <span style={{ color: '#94a3b8' }}>12m ago</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.6875rem',
                  }}
                >
                  <span style={{ color: '#0f172a' }}>
                    <span style={{ color: '#2563eb', fontWeight: 700 }}>● Stage Advanced</span> —
                    Global CRM License Expansion to Negotiation
                  </span>
                  <span style={{ color: '#94a3b8' }}>1h ago</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Stacked Product Capabilities */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {[
              {
                title: 'LEADS',
                desc: 'Capture, qualify and convert opportunities.',
                badge: 'Inbound & Outbound',
              },
              {
                title: 'DEALS',
                desc: 'Manage opportunities through structured sales stages.',
                badge: 'Visual Pipelines',
              },
              {
                title: 'CUSTOMERS',
                desc: 'Keep customer relationships and context connected.',
                badge: 'Unified 360°',
              },
              {
                title: 'SUPPORT',
                desc: 'Manage customer issues and service workflows.',
                badge: 'SLA Tracking',
              },
              {
                title: 'DOCUMENTS',
                desc: 'Keep business documents organized and accessible.',
                badge: 'Tenant Vault',
              },
              {
                title: 'ANALYTICS',
                desc: 'Understand revenue, pipeline and team performance.',
                badge: 'Executive BI',
              },
            ].map((item) => (
              <div
                key={item.title}
                style={{
                  padding: '1.125rem 1.25rem',
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                  transition: 'all 150ms ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#93c5fd';
                  e.currentTarget.style.boxShadow = '0 6px 12px -2px rgba(37, 99, 235, 0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#e2e8f0';
                  e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.02)';
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '0.375rem',
                  }}
                >
                  <h3
                    style={{
                      fontSize: '0.9375rem',
                      fontWeight: 700,
                      color: '#0f172a',
                      margin: 0,
                      letterSpacing: '0.02em',
                    }}
                  >
                    {item.title}
                  </h3>
                  <span
                    style={{
                      fontSize: '0.6875rem',
                      fontWeight: 600,
                      color: '#475569',
                      backgroundColor: '#f1f5f9',
                      padding: '0.2rem 0.5rem',
                      borderRadius: '4px',
                    }}
                  >
                    {item.badge}
                  </span>
                </div>
                <p style={{ fontSize: '0.8125rem', color: '#64748b', lineHeight: 1.5, margin: 0 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Assistant Section (Grounded CRM Intelligence) */}
      <section style={{ backgroundColor: '#0f172a', color: '#ffffff', padding: '6rem 2rem' }}>
        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '4rem',
            alignItems: 'center',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.8125rem',
                textTransform: 'uppercase',
                color: '#38bdf8',
                fontWeight: 700,
                letterSpacing: '0.08em',
                marginBottom: '0.75rem',
              }}
            >
              Permission-Aware Intelligence
            </div>
            <h2
              style={{
                fontSize: '2.5rem',
                fontWeight: 800,
                lineHeight: 1.2,
                margin: '0 0 1.25rem 0',
              }}
            >
              CRM intelligence that helps your team move faster.
            </h2>
            <p
              style={{ color: '#94a3b8', fontSize: '1rem', lineHeight: 1.6, marginBottom: '2rem' }}
            >
              Understand pipeline health, summarize customer conversations, surface important
              activity, and find useful context without leaving the workspace.
            </p>

            {/* Prompt Suggestion Chips */}
            <div style={{ marginBottom: '2rem' }}>
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: '#64748b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.75rem',
                }}
              >
                Ask your workspace anything
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {[
                  'Summarize my open pipeline.',
                  'Which deals need attention?',
                  'Show recent activity for Acme.',
                  'Which customers have unresolved tickets?',
                  "What's changed this week?",
                ].map((promptText) => (
                  <div
                    key={promptText}
                    style={{
                      backgroundColor: '#1e293b',
                      border: '1px solid #334155',
                      borderRadius: '20px',
                      padding: '0.35rem 0.85rem',
                      fontSize: '0.75rem',
                      color: '#cbd5e1',
                      cursor: 'default',
                    }}
                  >
                    &ldquo;{promptText}&rdquo;
                  </div>
                ))}
              </div>
            </div>

            {/* Permission Guard Badges */}
            <div
              style={{ display: 'flex', gap: '0.75rem', marginBottom: '2rem', flexWrap: 'wrap' }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  backgroundColor: 'rgba(16, 185, 129, 0.15)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  color: '#34d399',
                  borderRadius: '6px',
                  padding: '0.3rem 0.65rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                }}
              >
                <IconCheck size={12} color="#34d399" />
                READ: Instant Execution
              </div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  backgroundColor: 'rgba(56, 189, 248, 0.15)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  color: '#38bdf8',
                  borderRadius: '6px',
                  padding: '0.3rem 0.65rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                }}
              >
                <IconShield size={12} color="#38bdf8" />
                WRITE: Explicit Confirmation Required
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {[
                'Pipeline summaries & customer interaction histories computed in real-time',
                'Strict cross-tenant boundaries enforced by PostgreSQL Row Level Security',
                'Read operations execute directly; write operations require explicit confirmation',
                'Immutable audit trail generated for every query and dispatch',
              ].map((item) => (
                <div key={item} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      backgroundColor: '#0284c7',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <IconCheck size={12} color="#ffffff" />
                  </div>
                  <span style={{ fontSize: '0.875rem', color: '#e2e8f0' }}>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <img
              src={bluemoonAssets.aiDashboard}
              alt="AI CRM Dashboard Interface"
              style={{
                width: '100%',
                borderRadius: '16px',
                border: '1px solid #334155',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
              }}
            />
          </div>
        </div>
      </section>

      {/* End-to-End CRM Workflow Section */}
      <section style={{ padding: '6rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', maxWidth: '700px', margin: '0 auto 4rem' }}>
          <div
            style={{
              fontSize: '0.8125rem',
              textTransform: 'uppercase',
              color: '#2563eb',
              fontWeight: 700,
              letterSpacing: '0.08em',
              marginBottom: '0.5rem',
            }}
          >
            End-to-End Lifecycle
          </div>
          <h2
            style={{
              fontSize: '2.25rem',
              fontWeight: 800,
              color: '#0f172a',
              margin: '0 0 1rem 0',
            }}
          >
            From First Impression to Lasting Relationship
          </h2>
          <p style={{ color: '#64748b', fontSize: '1rem', lineHeight: 1.6 }}>
            A unified, predictable revenue and customer engine connecting every touchpoint across
            your sales, operations, and service teams.
          </p>
        </div>

        {/* Horizontal Workflow Chain */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '1rem',
            position: 'relative',
          }}
        >
          {[
            {
              step: '01',
              title: 'Lead',
              desc: 'Capture & qualify inbound prospects',
              icon: <IconLeads size={20} color="#2563eb" />,
              color: '#2563eb',
            },
            {
              step: '02',
              title: 'Contact',
              desc: 'Map key company stakeholders',
              icon: <IconContacts size={20} color="#0284c7" />,
              color: '#0284c7',
            },
            {
              step: '03',
              title: 'Opportunity',
              desc: 'Score deal size & buying timeline',
              icon: <IconBarChart size={20} color="#7c3aed" />,
              color: '#7c3aed',
            },
            {
              step: '04',
              title: 'Deal',
              desc: 'Advance stages in visual Kanban',
              icon: <IconDeals size={20} color="#059669" />,
              color: '#059669',
            },
            {
              step: '05',
              title: 'Customer',
              desc: 'Onboard & execute contracts',
              icon: <IconBuilding size={20} color="#d97706" />,
              color: '#d97706',
            },
            {
              step: '06',
              title: 'Support',
              desc: 'SLA-driven resolution & service',
              icon: <IconTickets size={20} color="#dc2626" />,
              color: '#dc2626',
            },
            {
              step: '07',
              title: 'Relationship',
              desc: 'Drive retention, NPS & expansion',
              icon: <IconGitBranch size={20} color="#2563eb" />,
              color: '#2563eb',
            },
          ].map((node) => (
            <div
              key={node.step}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '1.25rem 1rem',
                textAlign: 'center',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                transition: 'all 150ms ease',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = node.color;
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 8px 16px -4px rgba(0,0,0,0.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#e2e8f0';
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.04)';
              }}
            >
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '0.75rem',
                }}
              >
                {node.icon}
              </div>
              <span
                style={{
                  fontSize: '0.6875rem',
                  fontWeight: 700,
                  color: '#94a3b8',
                  letterSpacing: '0.05em',
                  marginBottom: '0.25rem',
                }}
              >
                STEP {node.step}
              </span>
              <div
                style={{
                  fontSize: '0.9375rem',
                  fontWeight: 700,
                  color: '#0f172a',
                  marginBottom: '0.375rem',
                }}
              >
                {node.title}
              </div>
              <div
                style={{
                  fontSize: '0.75rem',
                  color: '#64748b',
                  lineHeight: 1.4,
                }}
              >
                {node.desc}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Enterprise Trust & Security Attributes Section */}
      <section
        style={{
          backgroundColor: '#f8fafc',
          borderTop: '1px solid #e2e8f0',
          borderBottom: '1px solid #e2e8f0',
          padding: '5rem 2rem',
        }}
      >
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 3rem' }}>
            <div
              style={{
                fontSize: '0.8125rem',
                textTransform: 'uppercase',
                color: '#2563eb',
                fontWeight: 700,
                letterSpacing: '0.08em',
                marginBottom: '0.5rem',
              }}
            >
              Trust & Governance
            </div>
            <h2
              style={{
                fontSize: '2rem',
                fontWeight: 800,
                color: '#0f172a',
                margin: '0 0 0.75rem 0',
              }}
            >
              Enterprise-Grade Security as a Trust Attribute
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.9375rem', lineHeight: 1.6 }}>
              Built from the ground up for organizations that cannot compromise on security,
              compliance, or tenant data isolation.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {[
              {
                title: 'Enterprise-Grade Security',
                desc: 'End-to-end encryption at rest (AES-256) and in transit (TLS 1.3), hardened against modern OWASP vectors.',
                icon: <IconShield size={20} color="#2563eb" />,
              },
              {
                title: 'Fine-Grained RBAC',
                desc: 'Separation of duties with role-based policies, least-privilege scoping, and administrative governance.',
                icon: <IconLock size={20} color="#059669" />,
              },
              {
                title: 'Sovereign Tenant Isolation',
                desc: 'Database kernel-level multi-tenancy enforced through PostgreSQL Row Level Security (RLS).',
                icon: <IconBuilding size={20} color="#7c3aed" />,
              },
              {
                title: 'Audit-Ready Activity Logging',
                desc: 'Immutable, cryptographic audit records tracking every user query, export, and record modification.',
                icon: <IconClock size={20} color="#d97706" />,
              },
              {
                title: 'Private Document Vault',
                desc: 'Encrypted S3/MinIO bucket storage with tenant-isolated policies and short-lived presigned URLs.',
                icon: <IconDocument size={20} color="#0284c7" />,
              },
            ].map((card) => (
              <div
                key={card.title}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '1.5rem',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                }}
              >
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    backgroundColor: '#f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem',
                  }}
                >
                  {card.icon}
                </div>
                <h3
                  style={{
                    fontSize: '0.9375rem',
                    fontWeight: 700,
                    color: '#0f172a',
                    margin: '0 0 0.5rem 0',
                  }}
                >
                  {card.title}
                </h3>
                <p
                  style={{
                    fontSize: '0.8125rem',
                    color: '#64748b',
                    lineHeight: 1.5,
                    margin: 0,
                  }}
                >
                  {card.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Collaboration & Enterprise Roles Section */}
      <section
        style={{
          padding: '6rem 2rem',
          maxWidth: '1200px',
          margin: '0 auto',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              fontSize: '0.8125rem',
              textTransform: 'uppercase',
              color: '#2563eb',
              fontWeight: 700,
              letterSpacing: '0.08em',
              marginBottom: '0.5rem',
            }}
          >
            Built for Every Team
          </div>
          <h2
            style={{
              fontSize: '2.25rem',
              fontWeight: 800,
              color: '#0f172a',
              margin: '0 0 1rem 0',
            }}
          >
            Collaborate Across Your Entire Organization
          </h2>
          <p
            style={{
              color: '#64748b',
              fontSize: '1rem',
              maxWidth: '640px',
              margin: '0 auto 3rem',
              lineHeight: 1.6,
            }}
          >
            Empower every department with role-specific views and strict separation of duties while
            preserving centralized administrative control.
          </p>

          {/* Role Cards Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1.5rem',
              textAlign: 'left',
            }}
          >
            {[
              {
                role: 'SALES',
                desc: 'Manage leads, opportunities and revenue.',
                badge: 'Revenue',
                icon: <IconLeads size={22} color="#2563eb" />,
                perms: [
                  'Lead qualification & scoring',
                  'Deal pipeline management',
                  'Activity, call & meeting logs',
                ],
                color: '#2563eb',
              },
              {
                role: 'SUPPORT',
                desc: 'Resolve customer issues.',
                badge: 'Service',
                icon: <IconTickets size={22} color="#059669" />,
                perms: [
                  'Multi-channel ticket triage',
                  'Customer SLA management',
                  'Internal notes & escalations',
                ],
                color: '#059669',
              },
              {
                role: 'MANAGEMENT',
                desc: 'Monitor business performance.',
                badge: 'Leadership',
                icon: <IconBarChart size={22} color="#7c3aed" />,
                perms: [
                  'Pipeline velocity analytics',
                  'Revenue & target forecasting',
                  'Team performance visibility',
                ],
                color: '#7c3aed',
              },
              {
                role: 'OPERATIONS',
                desc: 'Coordinate workflows.',
                badge: 'Operations',
                icon: <IconBriefcase size={22} color="#d97706" />,
                perms: [
                  'Cross-functional workflows',
                  'Document vault governance',
                  'Business process alignment',
                ],
                color: '#d97706',
              },
              {
                role: 'ADMINISTRATION',
                desc: 'Manage workspace configuration.',
                badge: 'Governance',
                icon: <IconShield size={22} color="#0f172a" />,
                perms: [
                  'User & team provisioning',
                  'Role & permission controls',
                  'Immutable audit trail review',
                ],
                color: '#0f172a',
              },
            ].map((card) => (
              <div
                key={card.role}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  padding: '1.5rem',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '1rem',
                  }}
                >
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '8px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {card.icon}
                  </div>
                  <span
                    style={{
                      fontSize: '0.6875rem',
                      fontWeight: 700,
                      padding: '0.2rem 0.5rem',
                      borderRadius: '4px',
                      backgroundColor: '#f1f5f9',
                      color: card.color,
                    }}
                  >
                    {card.badge}
                  </span>
                </div>
                <h3
                  style={{
                    fontSize: '1.0625rem',
                    fontWeight: 800,
                    color: '#0f172a',
                    margin: '0 0 0.35rem 0',
                    letterSpacing: '0.02em',
                  }}
                >
                  {card.role}
                </h3>
                <p
                  style={{
                    fontSize: '0.8125rem',
                    color: '#2563eb',
                    fontWeight: 600,
                    margin: '0 0 0.75rem 0',
                    lineHeight: 1.4,
                  }}
                >
                  {card.desc}
                </p>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: '1.125rem',
                    fontSize: '0.75rem',
                    color: '#64748b',
                    lineHeight: 1.5,
                  }}
                >
                  {card.perms.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section
        style={{
          padding: '6rem 2rem',
          maxWidth: '1200px',
          margin: '0 auto',
          borderTop: '1px solid #e2e8f0',
        }}
      >
        <div style={{ textAlign: 'center', maxWidth: '600px', margin: '0 auto 4rem' }}>
          <div
            style={{
              fontSize: '0.8125rem',
              textTransform: 'uppercase',
              color: '#2563eb',
              fontWeight: 700,
              letterSpacing: '0.05em',
            }}
          >
            Transparent Plans
          </div>
          <h2
            style={{
              fontSize: '2.25rem',
              fontWeight: 800,
              color: '#0f172a',
              margin: '0.5rem 0 1rem',
            }}
          >
            Predictable Enterprise Scaling
          </h2>
          <p style={{ color: '#64748b', fontSize: '1rem' }}>
            Choose the right plan for your business stage. Upgrade anytime as your team grows.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '2rem',
          }}
        >
          {[
            {
              name: 'Starter',
              price: '$29',
              period: 'per seat / month',
              desc: 'Essential lead capture, contacts, and deal pipelines for growing teams.',
              features: [
                'Lead & Contact Management',
                'Visual Deal Pipeline & Kanban',
                'Activity & Task Logging',
                'Standard Support Desk',
                'Encrypted Document Storage',
                'PostgreSQL RLS Tenant Isolation',
              ],
              cta: 'Start Free Trial',
            },
            {
              name: 'Professional',
              price: '$49',
              period: 'per seat / month',
              desc: 'Full-stack pipeline, support desk, document storage, and analytics.',
              features: [
                'Unlimited Leads & Deals',
                'Custom Pipeline Stages & Kanban',
                'Priority Support SLA Queues',
                'AI Pipeline & Ticket Intelligence',
                'Full Revenue Analytics Dashboard',
                'Role-Based Access Controls (RBAC)',
                'Real-Time WebSocket Sync',
              ],
              cta: 'Start Free Trial',
              featured: true,
            },
            {
              name: 'Enterprise',
              price: 'Custom',
              period: 'annual contract',
              desc: 'Dedicated support, sovereign tenant isolation, SLA guarantees.',
              features: [
                'Dedicated Sovereign Tenant Isolation',
                'Custom Role & Permission Matrix',
                'Immutable Audit Export & SIEM Feed',
                '99.99% Uptime SLA Guarantee',
                'Dedicated Account Success Manager',
                'Custom Migration & Onboarding',
              ],
              cta: 'Contact Sales',
            },
          ].map((plan) => (
            <div
              key={plan.name}
              style={{
                backgroundColor: '#ffffff',
                border: plan.featured ? '2px solid #2563eb' : '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '2.5rem 2rem',
                position: 'relative',
                boxShadow: plan.featured
                  ? '0 20px 25px -5px rgba(37, 99, 235, 0.15)'
                  : '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
              }}
            >
              {plan.featured && (
                <div
                  style={{
                    position: 'absolute',
                    top: '-12px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '9999px',
                  }}
                >
                  Most Popular
                </div>
              )}
              <h3
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  color: '#0f172a',
                  margin: '0 0 0.5rem 0',
                }}
              >
                {plan.name}
              </h3>
              <p style={{ fontSize: '0.875rem', color: '#64748b', margin: '0 0 1.5rem 0' }}>
                {plan.desc}
              </p>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: '0.375rem',
                  marginBottom: '0.25rem',
                }}
              >
                <span style={{ fontSize: '2.5rem', fontWeight: 800, color: '#0f172a' }}>
                  {plan.price}
                </span>
                <span style={{ fontSize: '0.875rem', color: '#64748b' }}>{plan.period}</span>
              </div>
              <div
                style={{ borderTop: '1px solid #f1f5f9', margin: '1.5rem 0', paddingTop: '1.5rem' }}
              >
                {plan.features.map((feat) => (
                  <div
                    key={feat}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.625rem',
                      marginBottom: '0.75rem',
                      fontSize: '0.875rem',
                      color: '#334155',
                    }}
                  >
                    <IconCheck size={16} color="#2563eb" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
              <button
                onClick={() => onNavigate('signup')}
                style={{
                  width: '100%',
                  backgroundColor: plan.featured ? '#2563eb' : '#f8fafc',
                  color: plan.featured ? '#ffffff' : '#0f172a',
                  border: plan.featured ? 'none' : '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '0.75rem',
                  fontSize: '0.9375rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {plan.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Cinematic Final CTA Section */}
      <section
        style={{
          position: 'relative',
          padding: '6rem 2rem',
          backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.8), rgba(15, 23, 42, 0.9)), url(${bluemoonAssets.mountains})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          color: '#ffffff',
          textAlign: 'center',
        }}
      >
        <div style={{ maxWidth: '700px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '2.5rem', fontWeight: 800, margin: '0 0 1rem 0' }}>
            Ready to Empower Your Organization?
          </h2>
          <p
            style={{
              fontSize: '1.125rem',
              color: '#cbd5e1',
              lineHeight: 1.6,
              margin: '0 0 2.5rem 0',
            }}
          >
            Join thousands of teams operating on BlueMoon Groups CRM. Spin up your isolated
            workspace in seconds.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <button
              onClick={() => onNavigate('signup')}
              style={{
                backgroundColor: '#2563eb',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                padding: '0.875rem 2rem',
                fontSize: '1rem',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 10px 25px rgba(37, 99, 235, 0.4)',
              }}
            >
              Get Started Free
            </button>
            <button
              onClick={() => onNavigate('login')}
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(8px)',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                borderRadius: '10px',
                padding: '0.875rem 1.75rem',
                fontSize: '1rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Sign In to Existing Workspace
            </button>
          </div>
        </div>
      </section>

      {/* Enterprise Footer */}
      <footer
        style={{
          backgroundColor: '#090d16',
          color: '#94a3b8',
          padding: '4rem 2rem 2rem',
          borderTop: '1px solid #1e293b',
        }}
      >
        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '3rem',
            marginBottom: '3rem',
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                marginBottom: '1rem',
              }}
            >
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '8px',
                  backgroundColor: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.875rem',
                }}
              >
                BM
              </div>
              <span style={{ fontWeight: 700, color: '#ffffff', fontSize: '1rem' }}>
                BlueMoon Groups
              </span>
            </div>
            <p style={{ fontSize: '0.8125rem', lineHeight: 1.6, color: '#64748b' }}>
              Enterprise CRM platform for modern sales, support, and customer operations.
            </p>
          </div>

          <div>
            <div
              style={{
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '0.875rem',
                marginBottom: '1rem',
              }}
            >
              Product
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.625rem',
                fontSize: '0.8125rem',
              }}
            >
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('product')}>
                CRM Overview
              </span>
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('product')}>
                Deals & Kanban
              </span>
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('product')}>
                Support Tickets
              </span>
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('product')}>
                MinIO Documents
              </span>
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('product')}>
                AI Assistant
              </span>
            </div>
          </div>

          <div>
            <div
              style={{
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '0.875rem',
                marginBottom: '1rem',
              }}
            >
              Solutions
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.625rem',
                fontSize: '0.8125rem',
              }}
            >
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('solutions')}>
                High-Velocity Sales
              </span>
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('solutions')}>
                Customer Success
              </span>
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('solutions')}>
                Pipeline Forecasting
              </span>
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('solutions')}>
                Enterprise Operations
              </span>
            </div>
          </div>

          <div>
            <div
              style={{
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '0.875rem',
                marginBottom: '1rem',
              }}
            >
              Security & Trust
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.625rem',
                fontSize: '0.8125rem',
              }}
            >
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('product')}>
                Row Level Security (RLS)
              </span>
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('product')}>
                Role-Based Access Control
              </span>
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('product')}>
                Immutable Audit Logging
              </span>
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('product')}>
                Sovereign Tenant Isolation
              </span>
            </div>
          </div>

          <div>
            <div
              style={{
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '0.875rem',
                marginBottom: '1rem',
              }}
            >
              Company
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.625rem',
                fontSize: '0.8125rem',
              }}
            >
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('company')}>
                About Us
              </span>
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('pricing')}>
                Pricing Plans
              </span>
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('company')}>
                Terms of Service
              </span>
              <span style={{ cursor: 'pointer' }} onClick={() => onNavigate('company')}>
                Privacy Policy
              </span>
            </div>
          </div>
        </div>

        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            borderTop: '1px solid #1e293b',
            paddingTop: '2rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.75rem',
            color: '#64748b',
          }}
        >
          <div>&copy; 2026 BlueMoon Groups. All rights reserved.</div>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <span>Security First Architecture</span>
            <span>Zero-Trust Multi-Tenancy</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
