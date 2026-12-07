import React, { useState, useEffect, useCallback } from 'react';
import { analyticsApi } from '../../api';
import { PipelineMetrics, ConversionMetrics, SupportMetrics } from '../../types';
import { useAuth } from '../../context/AuthContext';
import {
  IconClock,
  IconCheckCircle,
  IconAlertCircle,
  IconDocument,
} from '../../components/icons/Icons';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export const AnalyticsView: React.FC = () => {
  const { authData } = useAuth();
  const [pipelineData, setPipelineData] = useState<PipelineMetrics | null>(null);
  const [conversionData, setConversionData] = useState<ConversionMetrics | null>(null);
  const [supportData, setSupportData] = useState<SupportMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<'all' | '30d' | '90d' | 'ytd'>('all');
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);

    let startDate: string | undefined;
    const now = new Date();
    if (dateRange === '30d') {
      const d = new Date(now);
      d.setDate(d.getDate() - 30);
      startDate = d.toISOString();
    } else if (dateRange === '90d') {
      const d = new Date(now);
      d.setDate(d.getDate() - 90);
      startDate = d.toISOString();
    } else if (dateRange === 'ytd') {
      const d = new Date(now.getFullYear(), 0, 1);
      startDate = d.toISOString();
    }

    try {
      const [pipRes, convRes, supRes] = await Promise.all([
        analyticsApi.getPipelineMetrics({ startDate }),
        analyticsApi.getConversionMetrics({ startDate }),
        analyticsApi.getSupportMetrics({ startDate }),
      ]);

      if (pipRes.success && pipRes.data) setPipelineData(pipRes.data);
      if (convRes.success && convRes.data) setConversionData(convRes.data);
      if (supRes.success && supRes.data) setSupportData(supRes.data);

      if (!pipRes.success && pipRes.error) {
        setError(pipRes.error.message);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to fetch analytics metrics');
    } finally {
      setLoading(false);
    }
  }, [dateRange]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleExport = async (type: string) => {
    setExporting(true);
    setExportMessage(null);
    try {
      const res = await analyticsApi.exportReport({
        type,
        format: 'CSV',
      });
      if (res.success && res.data) {
        setExportMessage(
          `Export job ${res.data.jobId} enqueued successfully! Status: ${res.data.status}`,
        );
      } else {
        setExportMessage(res.error?.message || 'Failed to enqueue export job');
      }
    } catch (err: unknown) {
      setExportMessage(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);

  if (error && error.toLowerCase().includes('denied')) {
    return (
      <div style={{ padding: '3rem', maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            backgroundColor: '#fee2e2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem auto',
          }}
        >
          <IconAlertCircle size={32} color="#dc2626" />
        </div>
        <h2
          style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem 0' }}
        >
          Restricted Analytics Access
        </h2>
        <p
          style={{
            fontSize: '0.9375rem',
            color: '#64748b',
            lineHeight: 1.6,
            margin: '0 0 1.5rem 0',
          }}
        >
          Your current role (<strong>{authData?.role.name}</strong>) does not have the{' '}
          <code>analytics:read</code> permission required to view executive CRM aggregation reports.
        </p>
        <div
          style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '1.25rem',
            textAlign: 'left',
            fontSize: '0.8125rem',
            color: '#475569',
          }}
        >
          <div style={{ fontWeight: 600, color: '#0f172a', marginBottom: '0.375rem' }}>
            Multi-Tenant Policy Boundary:
          </div>
          <div>
            Analytics aggregations execute tenant-isolated MongoDB aggregation pipelines. Only
            authorized roles (Admins, Sales Directors) can access organization-wide financial
            intelligence.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          marginBottom: '2rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <h2
              style={{
                margin: 0,
                fontSize: '1.5rem',
                fontWeight: 800,
                color: '#0f172a',
                letterSpacing: '-0.02em',
              }}
            >
              Intelligence & Performance Analytics
            </h2>
            <span
              style={{
                backgroundColor: '#dcfce7',
                color: '#15803d',
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '0.2rem 0.6rem',
                borderRadius: '9999px',
              }}
            >
              Real Aggregation
            </span>
          </div>
          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#64748b' }}>
            Real-time pipeline value, lead velocity, and support SLA telemetry calculated from
            MongoDB collections.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {/* Date Range Selector */}
          <div
            style={{
              display: 'flex',
              backgroundColor: '#f1f5f9',
              borderRadius: '8px',
              padding: '0.25rem',
            }}
          >
            {(['all', '30d', '90d', 'ytd'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setDateRange(r)}
                style={{
                  padding: '0.35rem 0.75rem',
                  border: 'none',
                  borderRadius: '6px',
                  backgroundColor: dateRange === r ? '#ffffff' : 'transparent',
                  color: dateRange === r ? '#0f172a' : '#64748b',
                  fontWeight: dateRange === r ? 700 : 500,
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  boxShadow: dateRange === r ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                  textTransform: 'uppercase',
                }}
              >
                {r}
              </button>
            ))}
          </div>

          {/* Export Report */}
          <Button
            variant="outline"
            onClick={() => handleExport('PIPELINE')}
            loading={exporting}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <IconDocument size={16} />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>

      {exportMessage && (
        <div
          style={{
            padding: '0.875rem 1rem',
            borderRadius: '8px',
            marginBottom: '1.5rem',
            backgroundColor: '#f0fdf4',
            color: '#166534',
            border: '1px solid #bbf7d0',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.875rem',
          }}
        >
          <IconCheckCircle size={18} color="#16a34a" />
          <span>{exportMessage}</span>
        </div>
      )}

      {/* KPI Overview Tiles */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1.25rem',
          marginBottom: '2rem',
        }}
      >
        <Card>
          <CardContent style={{ padding: '1.25rem' }}>
            <div
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Total Pipeline Value
            </div>
            <div
              style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                color: '#0f172a',
                marginTop: '0.375rem',
              }}
            >
              {pipelineData ? formatCurrency(pipelineData.overview.totalValue) : '...'}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              {pipelineData?.overview.totalDeals || 0} total deals registered
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent style={{ padding: '1.25rem' }}>
            <div
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Closed Won Revenue
            </div>
            <div
              style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                color: '#059669',
                marginTop: '0.375rem',
              }}
            >
              {pipelineData ? formatCurrency(pipelineData.overview.wonValue) : '...'}
            </div>
            <div
              style={{
                fontSize: '0.75rem',
                color: '#10b981',
                fontWeight: 600,
                marginTop: '0.25rem',
              }}
            >
              {pipelineData?.overview.wonCount || 0} deals won
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent style={{ padding: '1.25rem' }}>
            <div
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Lead Conversion Rate
            </div>
            <div
              style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                color: '#2563eb',
                marginTop: '0.375rem',
              }}
            >
              {conversionData ? `${conversionData.overview.conversionRate}%` : '...'}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              {conversionData?.overview.convertedLeads || 0} of{' '}
              {conversionData?.overview.totalLeads || 0} converted
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent style={{ padding: '1.25rem' }}>
            <div
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Support SLA Adherence
            </div>
            <div
              style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                color: '#7c3aed',
                marginTop: '0.375rem',
              }}
            >
              {supportData ? `${supportData.slaCompliance.slaMetRate}%` : '...'}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              {supportData?.overview.breachedActiveCount || 0} active breaches
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Charts Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))',
          gap: '1.5rem',
          marginBottom: '2rem',
        }}
      >
        {/* Pipeline Value by Stage - Pure React SVG Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Pipeline Value by Stage</CardTitle>
            <CardDescription>
              Deal volume and total monetary value across sales stages.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                Loading stage data...
              </div>
            ) : !pipelineData || pipelineData.stageBreakdown.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                No deal stage records found.
              </div>
            ) : (
              <div>
                {/* Responsive SVG Bar Chart */}
                <svg
                  width="100%"
                  height="220"
                  viewBox="0 0 500 220"
                  style={{ overflow: 'visible' }}
                >
                  {(() => {
                    const stages = pipelineData.stageBreakdown;
                    const maxVal = Math.max(...stages.map((s) => s.value), 1);
                    const barWidth = Math.min(60, 420 / stages.length - 15);

                    return stages.map((st, i) => {
                      const x = 50 + i * (440 / stages.length);
                      const barHeight = Math.max(8, (st.value / maxVal) * 140);
                      const y = 170 - barHeight;

                      return (
                        <g key={st._id}>
                          {/* Value label */}
                          <text
                            x={x + barWidth / 2}
                            y={y - 8}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="600"
                            fill="#334155"
                          >
                            ${(st.value / 1000).toFixed(0)}k
                          </text>
                          {/* Bar */}
                          <rect
                            x={x}
                            y={y}
                            width={barWidth}
                            height={barHeight}
                            rx="4"
                            fill={
                              st._id === 'closed_won'
                                ? '#10b981'
                                : st._id === 'closed_lost'
                                  ? '#ef4444'
                                  : '#3b82f6'
                            }
                          />
                          {/* Stage name label */}
                          <text
                            x={x + barWidth / 2}
                            y="190"
                            textAnchor="middle"
                            fontSize="11"
                            fill="#64748b"
                          >
                            {st._id.length > 10 ? `${st._id.slice(0, 8)}...` : st._id}
                          </text>
                          {/* Deals count */}
                          <text
                            x={x + barWidth / 2}
                            y="205"
                            textAnchor="middle"
                            fontSize="10"
                            fill="#94a3b8"
                          >
                            ({st.count} deals)
                          </text>
                        </g>
                      );
                    });
                  })()}
                  {/* Base axis line */}
                  <line x1="30" y1="170" x2="490" y2="170" stroke="#e2e8f0" strokeWidth="1" />
                </svg>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Lead Funnel Progression - Pure React SVG Funnel Visualization */}
        <Card>
          <CardHeader>
            <CardTitle>Lead Conversion Funnel</CardTitle>
            <CardDescription>
              Lead stage progression from intake to enterprise deal conversion.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                Loading funnel data...
              </div>
            ) : !conversionData ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                No conversion records found.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                {[
                  { key: 'NEW', label: '1. New Inquiries', color: '#3b82f6' },
                  { key: 'CONTACTED', label: '2. Contact Established', color: '#6366f1' },
                  { key: 'QUALIFIED', label: '3. Opportunity Qualified', color: '#8b5cf6' },
                  { key: 'CONVERTED', label: '4. Converted to Deal', color: '#10b981' },
                ].map((step) => {
                  const count = conversionData.overview.statusCounts[step.key] || 0;
                  const total = conversionData.overview.totalLeads || 1;
                  const pct = Math.round((count / total) * 100);

                  return (
                    <div key={step.key}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.8125rem',
                          marginBottom: '0.375rem',
                        }}
                      >
                        <span style={{ fontWeight: 600, color: '#334155' }}>{step.label}</span>
                        <span style={{ color: '#64748b' }}>
                          <strong>{count}</strong> leads ({pct}%)
                        </span>
                      </div>
                      <div
                        style={{
                          height: '24px',
                          backgroundColor: '#f1f5f9',
                          borderRadius: '6px',
                          overflow: 'hidden',
                          display: 'flex',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${Math.max(pct, count > 0 ? 5 : 0)}%`,
                            backgroundColor: step.color,
                            borderRadius: '6px',
                            transition: 'width 0.5s ease',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}

                {/* Conversion Velocity Callout */}
                {conversionData.velocity.avgDurationHours !== null && (
                  <div
                    style={{
                      marginTop: '0.5rem',
                      padding: '0.75rem',
                      borderRadius: '8px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      fontSize: '0.8125rem',
                      color: '#475569',
                    }}
                  >
                    <IconClock size={16} color="#2563eb" />
                    <span>
                      Average conversion velocity:{' '}
                      <strong>
                        {Math.round(conversionData.velocity.avgDurationHours || 0)} hours
                      </strong>{' '}
                      from creation to deal conversion.
                    </span>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Second Row: Sources & Support SLA */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))',
          gap: '1.5rem',
          marginBottom: '2rem',
        }}
      >
        {/* Lead Sources Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Acquisition Sources & Conversion Efficiency</CardTitle>
            <CardDescription>Volume and converted percentage per origin channel.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                Loading source metrics...
              </div>
            ) : !conversionData || conversionData.sourceBreakdown.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                No source tracking data found.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {conversionData.sourceBreakdown.map((src) => {
                  const convRate =
                    src.total > 0 ? Math.round((src.converted / src.total) * 100) : 0;
                  return (
                    <div
                      key={src._id || 'unknown'}
                      style={{
                        padding: '0.75rem 1rem',
                        borderRadius: '8px',
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0f172a' }}>
                          {src._id || 'Organic Direct'}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          {src.total} total leads captured
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 800, fontSize: '0.9375rem', color: '#2563eb' }}>
                          {convRate}% converted
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#10b981' }}>
                          {src.converted} converted to pipeline
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Support SLA Adherence Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Customer Support SLA Metrics</CardTitle>
            <CardDescription>
              Resolution timelines and active ticket severity distribution.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                Loading support telemetry...
              </div>
            ) : !supportData ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                No ticket telemetry found.
              </div>
            ) : (
              <div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '1rem',
                    marginBottom: '1.25rem',
                  }}
                >
                  <div
                    style={{
                      padding: '1rem',
                      borderRadius: '8px',
                      backgroundColor: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                    }}
                  >
                    <div style={{ fontSize: '0.75rem', color: '#166534', fontWeight: 600 }}>
                      Resolved Within SLA
                    </div>
                    <div
                      style={{
                        fontSize: '1.5rem',
                        fontWeight: 800,
                        color: '#15803d',
                        marginTop: '0.25rem',
                      }}
                    >
                      {supportData.slaCompliance.slaMetCount} tickets
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#166534', marginTop: '0.25rem' }}>
                      {supportData.slaCompliance.slaMetRate}% compliance rate
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '1rem',
                      borderRadius: '8px',
                      backgroundColor: '#fef2f2',
                      border: '1px solid #fecaca',
                    }}
                  >
                    <div style={{ fontSize: '0.75rem', color: '#991b1b', fontWeight: 600 }}>
                      Active SLA Breaches
                    </div>
                    <div
                      style={{
                        fontSize: '1.5rem',
                        fontWeight: 800,
                        color: '#dc2626',
                        marginTop: '0.25rem',
                      }}
                    >
                      {supportData.overview.breachedActiveCount} tickets
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#991b1b', marginTop: '0.25rem' }}>
                      Requires priority handling
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    color: '#334155',
                    marginBottom: '0.5rem',
                  }}
                >
                  Tickets by Priority
                </div>
                <div
                  style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}
                >
                  {Object.entries(supportData.overview.priorityCounts).map(([pri, count]) => (
                    <div
                      key={pri}
                      style={{
                        padding: '0.5rem',
                        borderRadius: '6px',
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: '0.6875rem', color: '#64748b', fontWeight: 600 }}>
                        {pri}
                      </div>
                      <div
                        style={{
                          fontSize: '1.125rem',
                          fontWeight: 800,
                          color: '#0f172a',
                          marginTop: '0.125rem',
                        }}
                      >
                        {count}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Owner Leaderboard Table */}
      {pipelineData && pipelineData.ownerPerformance.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Sales Representative Performance Leaderboard</CardTitle>
            <CardDescription>
              Deals won and cumulative closed revenue by team member.
            </CardDescription>
          </CardHeader>
          <CardContent style={{ padding: 0 }}>
            <div style={{ overflowX: 'auto' }}>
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
                      color: '#64748b',
                    }}
                  >
                    <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Representative</th>
                    <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>
                      Total Deals Assigned
                    </th>
                    <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Deals Won</th>
                    <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Win Rate</th>
                    <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600, textAlign: 'right' }}>
                      Total Won Revenue
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pipelineData.ownerPerformance.map((rep) => {
                    const repRate =
                      rep.totalDeals > 0 ? Math.round((rep.wonDeals / rep.totalDeals) * 100) : 0;
                    return (
                      <tr key={rep.ownerId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td
                          style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#0f172a' }}
                        >
                          {rep.ownerName || 'Unassigned / System'}
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem', color: '#475569' }}>
                          {rep.totalDeals}
                        </td>
                        <td
                          style={{ padding: '0.875rem 1.25rem', color: '#059669', fontWeight: 600 }}
                        >
                          {rep.wonDeals}
                        </td>
                        <td
                          style={{ padding: '0.875rem 1.25rem', color: '#2563eb', fontWeight: 600 }}
                        >
                          {repRate}%
                        </td>
                        <td
                          style={{
                            padding: '0.875rem 1.25rem',
                            fontWeight: 800,
                            color: '#0f172a',
                            textAlign: 'right',
                          }}
                        >
                          {formatCurrency(rep.totalWonValue)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
