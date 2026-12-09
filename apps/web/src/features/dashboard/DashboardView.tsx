import React, { useState, useEffect, useCallback } from 'react';
import { leadsApi, dealsApi, ticketsApi, activitiesApi, companiesApi } from '../../api';
import { supabaseDb, isSupabaseConfigured } from '../../lib/supabase';
import { Lead, Deal, Ticket, Activity, Company } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { NavView } from '../../components/layout/Sidebar';

interface DashboardViewProps {
  onNavigate: (view: NavView) => void;
}

// Sparkline SVG renderer
const Sparkline: React.FC<{ color: string; points: number[]; width?: number; height?: number }> = ({
  color,
  points,
  width = 68,
  height = 24,
}) => {
  const safePoints = points.length >= 2 ? points : [0, 0];
  const min = Math.min(...safePoints);
  const max = Math.max(...safePoints);
  const range = max - min || 1;

  const path = safePoints
    .map((p, i) => {
      const x = (i / (safePoints.length - 1)) * width;
      const y = height - ((p - min) / range) * (height - 6) - 3;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={width} height={height} style={{ overflow: 'visible' }}>
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

function formatRelativeTime(dateStr: string): string {
  try {
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  } catch {
    return 'Recent';
  }
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { authData } = useAuth();
  const [loading, setLoading] = useState(true);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const orgId = authData?.organization?.id;

      if (isSupabaseConfigured && orgId && !orgId.startsWith('org_')) {
        // Query Supabase PostgreSQL directly
        const [l, d, t, a, c] = await Promise.all([
          supabaseDb.getLeads(orgId).catch(() => []),
          supabaseDb.getDeals(orgId).catch(() => []),
          supabaseDb.getTickets(orgId).catch(() => []),
          supabaseDb.getActivities(orgId).catch(() => []),
          supabaseDb.getCompanies(orgId).catch(() => []),
        ]);
        setLeads(l);
        setDeals(d);
        setTickets(t);
        setActivities(a);
        setCompanies(c);
      } else {
        // Query Express REST backend
        const [leadsRes, dealsRes, ticketsRes, activitiesRes, companiesRes] = await Promise.all([
          leadsApi.list({ limit: 100 }).catch(() => ({ success: true as const, data: [] })),
          dealsApi.list().catch(() => ({ success: true as const, data: [] })),
          ticketsApi.list({ limit: 100 }).catch(() => ({ success: true as const, data: [] })),
          activitiesApi.list({ limit: 20 }).catch(() => ({ success: true as const, data: [] })),
          companiesApi.list({ limit: 20 }).catch(() => ({ success: true as const, data: [] })),
        ]);

        setLeads(leadsRes.data || []);
        setDeals(dealsRes.data || []);
        setTickets(ticketsRes.data || []);
        setActivities(activitiesRes.data || []);
        setCompanies(companiesRes.data || []);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error loading dashboard data');
    } finally {
      setLoading(false);
    }
  }, [authData?.organization?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Compute live metrics strictly from real backend records
  const totalLeads = leads.length;
  const openDeals = deals.filter((d) => d.status === 'OPEN');
  const openDealsCount = openDeals.length;
  const totalPipelineValue = openDeals.reduce((sum, d) => sum + (d.amount || 0), 0);
  const formattedPipelineValue = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(totalPipelineValue);

  const activeTickets = tickets.filter((t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED');
  const activeTicketsCount = activeTickets.length;

  // Authenticated user's first name
  const firstName = authData?.user?.firstName || 'Operator';

  // Formatted current date e.g. "Tue, 26 Nov 2024"
  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  // Stages breakdown calculated from real deals
  const pipelineStages = [
    { label: 'Qualification', key: 'QUALIFICATION', color: '#93c5fd' },
    { label: 'Proposal', key: 'PROPOSAL', color: '#c7d2fe' },
    { label: 'Negotiation', key: 'NEGOTIATION', color: '#a5f3fc' },
    { label: 'Pending Approval', key: 'PENDING', color: '#fed7aa' },
    { label: 'Won', key: 'WON', color: '#a7f3d0' },
  ].map((s) => {
    const stageDeals = deals.filter((d) => {
      if (s.key === 'WON') return d.status === 'WON';
      const stageStr = (d.stageId || (d as any).stage || '').toUpperCase();
      return d.status === 'OPEN' && stageStr.includes(s.key);
    });
    const sum = stageDeals.reduce((acc, d) => acc + (d.amount || 0), 0);
    const amountStr =
      sum >= 1000000
        ? `$${(sum / 1000000).toFixed(2)}M`
        : sum >= 1000
          ? `$${(sum / 1000).toFixed(0)}K`
          : `$${sum.toLocaleString()}`;
    return {
      label: s.label,
      deals: stageDeals.length,
      amount: amountStr,
      color: s.color,
    };
  });

  // Top accounts from real companies
  const accountRows = companies.slice(0, 5).map((c) => {
    const companyDeals = deals.filter((d) => d.companyId === c.id);
    const totalVal = companyDeals.reduce((sum, d) => sum + (d.amount || 0), 0);
    return {
      name: c.name,
      icon: '🏢',
      deals: companyDeals.length,
      value: totalVal > 0 ? `$${totalVal.toLocaleString()}` : '$0',
      activity: 'Active',
    };
  });

  // Real Needs Attention items derived from live entity state
  const attentionItems: { icon: string; iconBg: string; text: string; target: NavView }[] = [];
  const pendingApprovals = deals.filter((d) => d.approvalStatus === 'PENDING');
  if (pendingApprovals.length > 0) {
    attentionItems.push({
      icon: '📋',
      iconBg: '#fff7ed',
      text: `${pendingApprovals.length} deal${pendingApprovals.length > 1 ? 's' : ''} awaiting approval`,
      target: 'deals',
    });
  }
  const urgentTickets = tickets.filter(
    (t) =>
      (t.priority === 'HIGH' || t.priority === 'URGENT') &&
      t.status !== 'RESOLVED' &&
      t.status !== 'CLOSED',
  );
  if (urgentTickets.length > 0) {
    attentionItems.push({
      icon: '⚠️',
      iconBg: '#fef2f2',
      text: `${urgentTickets.length} high priority ticket${urgentTickets.length > 1 ? 's' : ''}`,
      target: 'tickets',
    });
  }
  const newLeads = leads.filter((l) => l.status === 'NEW');
  if (newLeads.length > 0) {
    attentionItems.push({
      icon: '📥',
      iconBg: '#eff6ff',
      text: `${newLeads.length} new lead${newLeads.length > 1 ? 's' : ''} to review`,
      target: 'leads',
    });
  }

  if (loading) {
    return (
      <div style={{ padding: '4rem', textAlign: 'center', color: '#64748b' }}>
        <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: '#0f172a' }}>
          Connecting to live CRM database...
        </div>
        <div style={{ fontSize: '0.8125rem', color: '#94a3b8', marginTop: '0.35rem' }}>
          Synchronizing workspace metrics
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        padding: '1.25rem 1.75rem 2.5rem',
        maxWidth: '1440px',
        margin: '0 auto',
        fontFamily: 'var(--bm-font-sans)',
        boxSizing: 'border-box',
      }}
    >
      {error && (
        <div
          style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            padding: '0.65rem 1rem',
            borderRadius: '8px',
            marginBottom: '1rem',
            fontSize: '0.8125rem',
          }}
        >
          {error}
        </div>
      )}

      {/* Greeting Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          marginBottom: '1.25rem',
        }}
      >
        <div>
          <h1
            style={{
              margin: '0 0 0.2rem 0',
              fontSize: '1.35rem',
              fontWeight: 700,
              color: '#0f172a',
              letterSpacing: '-0.02em',
            }}
          >
            Good afternoon, {firstName}.
          </h1>
          <p style={{ margin: 0, fontSize: '0.8125rem', color: '#64748b' }}>
            Here&apos;s what&apos;s happening with your business today.
          </p>
        </div>
        <div
          style={{
            fontSize: '0.75rem',
            fontWeight: 500,
            color: '#64748b',
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            padding: '0.35rem 0.75rem',
            borderRadius: '6px',
          }}
        >
          {formattedDate}
        </div>
      </div>

      {/* Row 1: 4 KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '1rem',
          marginBottom: '1.25rem',
        }}
      >
        {/* Card 1: Total Leads */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            padding: '0.9rem 1.15rem',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.72rem',
                fontWeight: 600,
                color: '#64748b',
                marginBottom: '0.25rem',
              }}
            >
              Total Leads
            </div>
            <div
              style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}
            >
              {totalLeads}
            </div>
            <div
              style={{
                fontSize: '0.6875rem',
                fontWeight: 600,
                color: totalLeads > 0 ? '#10b981' : '#94a3b8',
                marginTop: '0.25rem',
              }}
            >
              {totalLeads > 0 ? 'Active in pipeline' : 'No leads recorded'}
            </div>
          </div>
          <Sparkline
            color="#10b981"
            points={totalLeads > 0 ? [2, 4, 3, 5, 4, 6, totalLeads] : [0, 0]}
          />
        </div>

        {/* Card 2: Open Deals */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            padding: '0.9rem 1.15rem',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.72rem',
                fontWeight: 600,
                color: '#64748b',
                marginBottom: '0.25rem',
              }}
            >
              Open Deals
            </div>
            <div
              style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}
            >
              {openDealsCount}
            </div>
            <div
              style={{
                fontSize: '0.6875rem',
                fontWeight: 600,
                color: openDealsCount > 0 ? '#6366f1' : '#94a3b8',
                marginTop: '0.25rem',
              }}
            >
              {openDealsCount > 0 ? 'Active opportunities' : 'No open deals'}
            </div>
          </div>
          <Sparkline
            color="#6366f1"
            points={openDealsCount > 0 ? [1, 2, 1, 3, 2, openDealsCount] : [0, 0]}
          />
        </div>

        {/* Card 3: Pipeline Value */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            padding: '0.9rem 1.15rem',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.72rem',
                fontWeight: 600,
                color: '#64748b',
                marginBottom: '0.25rem',
              }}
            >
              Pipeline Value
            </div>
            <div
              style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}
            >
              {formattedPipelineValue}
            </div>
            <div
              style={{
                fontSize: '0.6875rem',
                fontWeight: 600,
                color: totalPipelineValue > 0 ? '#0ea5e9' : '#94a3b8',
                marginTop: '0.25rem',
              }}
            >
              {totalPipelineValue > 0 ? 'Forecasted value' : 'Pipeline unpopulated'}
            </div>
          </div>
          <Sparkline
            color="#0ea5e9"
            points={totalPipelineValue > 0 ? [10, 25, 20, 35, 30, 45, 50] : [0, 0]}
          />
        </div>

        {/* Card 4: Active Tickets */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            padding: '0.9rem 1.15rem',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.72rem',
                fontWeight: 600,
                color: '#64748b',
                marginBottom: '0.25rem',
              }}
            >
              Active Tickets
            </div>
            <div
              style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}
            >
              {activeTicketsCount}
            </div>
            <div
              style={{
                fontSize: '0.6875rem',
                fontWeight: 600,
                color: activeTicketsCount > 0 ? '#f59e0b' : '#10b981',
                marginTop: '0.25rem',
              }}
            >
              {activeTicketsCount > 0 ? 'Pending resolution' : 'Inbox zero'}
            </div>
          </div>
          <Sparkline
            color="#f59e0b"
            points={activeTicketsCount > 0 ? [4, 3, 5, 2, activeTicketsCount] : [0, 0]}
          />
        </div>
      </div>

      {/* Row 2: Sales Pipeline (65%) + Recent Activity (35%) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '65% 35%',
          gap: '1rem',
          marginBottom: '1.25rem',
        }}
      >
        {/* Left Card: Sales Pipeline */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            padding: '1.15rem 1.25rem',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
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
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>
              Sales Pipeline
            </div>
            <button
              onClick={() => onNavigate('pipelines')}
              style={{
                background: 'none',
                border: 'none',
                color: '#2563eb',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.2rem',
                padding: 0,
              }}
            >
              <span>View pipeline</span>
              <span>→</span>
            </button>
          </div>

          {deals.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#94a3b8' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>💼</div>
              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#475569' }}>
                No deals in pipeline yet
              </div>
              <p style={{ fontSize: '0.75rem', margin: '0.25rem 0 1rem 0' }}>
                Track deals across qualification, proposal, and negotiation stages.
              </p>
              <button
                onClick={() => onNavigate('deals')}
                style={{
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '0.45rem 1rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                + Create Deal
              </button>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(5, 1fr)',
                gap: '0.65rem',
              }}
            >
              {pipelineStages.map((stage) => (
                <div
                  key={stage.label}
                  style={{
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '0.65rem 0.6rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.35rem',
                  }}
                >
                  <div
                    style={{
                      height: '6px',
                      borderRadius: '9999px',
                      backgroundColor: stage.color,
                      width: '100%',
                      marginBottom: '0.15rem',
                    }}
                  />
                  <div
                    style={{
                      fontSize: '0.6875rem',
                      fontWeight: 600,
                      color: '#475569',
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis',
                      overflow: 'hidden',
                    }}
                  >
                    {stage.label}
                  </div>
                  <div style={{ fontSize: '0.65rem', color: '#64748b' }}>{stage.deals} deals</div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a' }}>
                    {stage.amount}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Card: Recent Activity */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            padding: '1.15rem 1.25rem',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '0.85rem',
            }}
          >
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>
              Recent Activity
            </div>
            <button
              onClick={() => onNavigate('activities')}
              style={{
                background: 'none',
                border: 'none',
                color: '#2563eb',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.2rem',
                padding: 0,
              }}
            >
              <span>View all</span>
              <span>→</span>
            </button>
          </div>

          {activities.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#94a3b8' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>📋</div>
              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#475569' }}>
                No recent activity
              </div>
              <p style={{ fontSize: '0.75rem', margin: '0.25rem 0 0 0' }}>
                Events will appear here as your team creates leads and updates deals.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {activities.slice(0, 5).map((act, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.2rem 0',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        backgroundColor: '#eff6ff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.75rem',
                        flexShrink: 0,
                      }}
                    >
                      {act.type === 'CALL'
                        ? '📞'
                        : act.type === 'MEETING'
                          ? '🤝'
                          : act.type === 'NOTE'
                            ? '💬'
                            : '📋'}
                    </div>
                    <div style={{ overflow: 'hidden', minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          color: '#0f172a',
                          whiteSpace: 'nowrap',
                          textOverflow: 'ellipsis',
                          overflow: 'hidden',
                          lineHeight: 1.2,
                        }}
                      >
                        {act.summary}
                      </div>
                      <div
                        style={{
                          fontSize: '0.6875rem',
                          color: '#94a3b8',
                          whiteSpace: 'nowrap',
                          textOverflow: 'ellipsis',
                          overflow: 'hidden',
                          marginTop: '1px',
                        }}
                      >
                        {formatRelativeTime(act.createdAt)}
                      </div>
                    </div>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#cbd5e1', paddingLeft: '0.5rem' }}>
                    ›
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Row 3: Top Accounts (65%) + Needs Attention (35%) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '65% 35%',
          gap: '1rem',
        }}
      >
        {/* Left Card: Top Accounts Table */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            padding: '1.15rem 1.25rem',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '0.85rem',
            }}
          >
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>
              Top Accounts
            </div>
            <button
              onClick={() => onNavigate('companies')}
              style={{
                background: 'none',
                border: 'none',
                color: '#2563eb',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.2rem',
                padding: 0,
              }}
            >
              <span>View all</span>
              <span>→</span>
            </button>
          </div>

          {accountRows.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#94a3b8' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>🏢</div>
              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#475569' }}>
                No accounts recorded yet
              </div>
              <p style={{ fontSize: '0.75rem', margin: '0.25rem 0 1rem 0' }}>
                Add companies and organizations to track customer accounts.
              </p>
              <button
                onClick={() => onNavigate('companies')}
                style={{
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '0.45rem 1rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                + Add Company
              </button>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
              <thead>
                <tr
                  style={{ borderBottom: '1px solid #f1f5f9', color: '#94a3b8', textAlign: 'left' }}
                >
                  <th style={{ padding: '0.45rem 0.5rem', fontWeight: 600, fontSize: '0.6875rem' }}>
                    Company
                  </th>
                  <th style={{ padding: '0.45rem 0.5rem', fontWeight: 600, fontSize: '0.6875rem' }}>
                    Open Deals
                  </th>
                  <th style={{ padding: '0.45rem 0.5rem', fontWeight: 600, fontSize: '0.6875rem' }}>
                    Total Value
                  </th>
                  <th style={{ padding: '0.45rem 0.5rem', fontWeight: 600, fontSize: '0.6875rem' }}>
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {accountRows.map((acc) => (
                  <tr
                    key={acc.name}
                    style={{
                      borderBottom: '1px solid #f8fafc',
                      color: '#334155',
                      cursor: 'pointer',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    onClick={() => onNavigate('companies')}
                  >
                    <td style={{ padding: '0.55rem 0.5rem', fontWeight: 600, color: '#0f172a' }}>
                      <span style={{ marginRight: '0.45rem', opacity: 0.8 }}>{acc.icon}</span>
                      <span>{acc.name}</span>
                    </td>
                    <td style={{ padding: '0.55rem 0.5rem', color: '#475569' }}>{acc.deals}</td>
                    <td style={{ padding: '0.55rem 0.5rem', fontWeight: 600, color: '#0f172a' }}>
                      {acc.value}
                    </td>
                    <td style={{ padding: '0.55rem 0.5rem', color: '#10b981', fontWeight: 600 }}>
                      {acc.activity}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Right Card: Needs Attention */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            padding: '1.15rem 1.25rem',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '0.85rem',
            }}
          >
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>
              Needs Attention
            </div>
            <button
              onClick={() => onNavigate('tickets')}
              style={{
                background: 'none',
                border: 'none',
                color: '#2563eb',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.2rem',
                padding: 0,
              }}
            >
              <span>View all</span>
              <span>→</span>
            </button>
          </div>

          {attentionItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#10b981' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>✓</div>
              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a' }}>
                All caught up
              </div>
              <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.25rem 0 0 0' }}>
                No urgent tickets, new leads, or pending deal approvals require attention.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {attentionItems.map((item, i) => (
                <div
                  key={i}
                  onClick={() => onNavigate(item.target)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.5rem 0.65rem',
                    borderRadius: '6px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #f1f5f9',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#eff6ff';
                    e.currentTarget.style.borderColor = '#bfdbfe';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#f8fafc';
                    e.currentTarget.style.borderColor = '#f1f5f9';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                    <div
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '50%',
                        backgroundColor: item.iconBg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.72rem',
                      }}
                    >
                      {item.icon}
                    </div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155' }}>
                      {item.text}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>›</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
