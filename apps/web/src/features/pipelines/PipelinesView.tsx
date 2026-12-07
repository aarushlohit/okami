import React, { useState, useEffect, useCallback } from 'react';
import { pipelinesApi, dealsApi } from '../../api';
import { Pipeline, Deal, PipelineStage } from '../../types';
import { NavView } from '../../components/layout/Sidebar';
import {
  IconGitBranch,
  IconPlus,
  IconCheckCircle,
  IconAlertCircle,
  IconDeals,
} from '../../components/icons/Icons';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

interface PipelinesViewProps {
  onNavigate?: (view: NavView) => void;
}

export const PipelinesView: React.FC<PipelinesViewProps> = ({ onNavigate }) => {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [selectedPipelineId, setSelectedPipelineId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create Modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newPipelineName, setNewPipelineName] = useState('');
  const [newStages, setNewStages] = useState<PipelineStage[]>([
    { id: 'lead', name: 'Lead In', order: 1, probability: 10, slaDays: 3 },
    { id: 'contact_made', name: 'Contact Made', order: 2, probability: 25, slaDays: 5 },
    { id: 'demo_scheduled', name: 'Demo Scheduled', order: 3, probability: 50, slaDays: 7 },
    { id: 'proposal_sent', name: 'Proposal Sent', order: 4, probability: 75, slaDays: 14 },
    { id: 'closed_won', name: 'Closed Won', order: 5, probability: 100 },
    { id: 'closed_lost', name: 'Closed Lost', order: 6, probability: 0 },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [pipRes, dealRes] = await Promise.all([
        pipelinesApi.list(),
        dealsApi.list().catch(() => ({ success: true, data: [] as Deal[] })),
      ]);

      if (pipRes.success && pipRes.data) {
        setPipelines(pipRes.data);
        if (pipRes.data.length > 0 && !selectedPipelineId) {
          const defaultPip = pipRes.data.find((p) => p.isDefault) || pipRes.data[0];
          setSelectedPipelineId(defaultPip.id);
        }
      }
      if (dealRes.success && dealRes.data) {
        setDeals(dealRes.data);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load pipelines');
    } finally {
      setLoading(false);
    }
  }, [selectedPipelineId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activePipeline = pipelines.find((p) => p.id === selectedPipelineId) || pipelines[0];

  const pipelineDeals = activePipeline
    ? deals.filter((d) => !d.pipelineId || d.pipelineId === activePipeline.id)
    : [];

  const totalValue = pipelineDeals.reduce((sum, d) => sum + (d.amount || 0), 0);
  const wonDeals = pipelineDeals.filter((d) => d.status === 'WON');
  const closedDeals = pipelineDeals.filter((d) => d.status === 'WON' || d.status === 'LOST');
  const winRate =
    closedDeals.length > 0 ? Math.round((wonDeals.length / closedDeals.length) * 100) : 0;

  const handleCreatePipeline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPipelineName.trim()) return;

    setSubmitting(true);
    try {
      const res = await pipelinesApi.create({
        name: newPipelineName.trim(),
        stages: newStages,
      });

      if (res.success && res.data) {
        setActionSuccess(`Pipeline "${res.data.name}" created successfully!`);
        setIsCreateOpen(false);
        setNewPipelineName('');
        await loadData();
        setSelectedPipelineId(res.data.id);
      } else {
        setError(res.error?.message || 'Failed to create pipeline');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error creating pipeline');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStageChange = (index: number, field: keyof PipelineStage, value: string | number) => {
    setNewStages((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const addStageRow = () => {
    const nextOrder = newStages.length + 1;
    setNewStages((prev) => [
      ...prev,
      {
        id: `stage_${Date.now()}`,
        name: `Stage ${nextOrder}`,
        order: nextOrder,
        probability: 50,
      },
    ]);
  };

  const removeStageRow = (index: number) => {
    if (newStages.length <= 2) return;
    setNewStages((prev) => prev.filter((_, i) => i !== index));
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <div style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Top Action Bar */}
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
              Sales Pipeline Architecture
            </h2>
            {activePipeline?.isDefault && (
              <span
                style={{
                  backgroundColor: '#dbeafe',
                  color: '#1d4ed8',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  padding: '0.2rem 0.6rem',
                  borderRadius: '9999px',
                }}
              >
                Default Pipeline
              </span>
            )}
          </div>
          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#64748b' }}>
            Define stage progressions, probability weighting, and track deal flow metrics.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {onNavigate && (
            <Button
              variant="outline"
              onClick={() => onNavigate('deals')}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <IconDeals size={16} />
              <span>Open Deals Kanban</span>
            </Button>
          )}

          <Button
            variant="primary"
            onClick={() => setIsCreateOpen(true)}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <IconPlus size={16} color="#ffffff" />
            <span>Create Pipeline</span>
          </Button>
        </div>
      </div>

      {actionSuccess && (
        <div
          style={{
            padding: '0.875rem 1rem',
            borderRadius: '8px',
            marginBottom: '1.5rem',
            backgroundColor: '#ecfdf5',
            color: '#065f46',
            border: '1px solid #a7f3d0',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.875rem',
          }}
        >
          <IconCheckCircle size={18} color="#059669" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {error && (
        <div
          style={{
            padding: '0.875rem 1rem',
            borderRadius: '8px',
            marginBottom: '1.5rem',
            backgroundColor: '#fef2f2',
            color: '#991b1b',
            border: '1px solid #fecaca',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.875rem',
          }}
        >
          <IconAlertCircle size={18} color="#dc2626" />
          <span>{error}</span>
        </div>
      )}

      {/* Pipeline Selector Tabs */}
      {pipelines.length > 1 && (
        <div
          style={{
            display: 'flex',
            gap: '0.5rem',
            borderBottom: '1px solid #e2e8f0',
            marginBottom: '1.5rem',
            overflowX: 'auto',
          }}
        >
          {pipelines.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedPipelineId(p.id)}
              style={{
                padding: '0.625rem 1.25rem',
                border: 'none',
                borderBottom:
                  selectedPipelineId === p.id ? '2px solid #2563eb' : '2px solid transparent',
                backgroundColor: 'transparent',
                color: selectedPipelineId === p.id ? '#2563eb' : '#64748b',
                fontWeight: selectedPipelineId === p.id ? 700 : 500,
                fontSize: '0.875rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 0.15s ease',
              }}
            >
              <IconGitBranch size={16} />
              <span>{p.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Metrics Row */}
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
              Active Pipeline Value
            </div>
            <div
              style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                color: '#0f172a',
                marginTop: '0.375rem',
              }}
            >
              {formatCurrency(totalValue)}
            </div>
            <div
              style={{
                fontSize: '0.75rem',
                color: '#10b981',
                fontWeight: 600,
                marginTop: '0.25rem',
              }}
            >
              Across {pipelineDeals.length} deals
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
              Configured Stages
            </div>
            <div
              style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                color: '#2563eb',
                marginTop: '0.375rem',
              }}
            >
              {activePipeline?.stages?.length || 0}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              Progression steps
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
              Win Rate (Closed Deals)
            </div>
            <div
              style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                color: '#059669',
                marginTop: '0.375rem',
              }}
            >
              {winRate}%
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              {wonDeals.length} won of {closedDeals.length} closed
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
              Weighted Forecast
            </div>
            <div
              style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                color: '#4f46e5',
                marginTop: '0.375rem',
              }}
            >
              {formatCurrency(
                pipelineDeals.reduce((sum, d) => {
                  const st = activePipeline?.stages?.find((s) => s.id === d.stageId);
                  const prob = st ? st.probability / 100 : 0.5;
                  return sum + (d.amount || 0) * prob;
                }, 0),
              )}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              Probability-weighted pipeline
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stage Flow Visualization */}
      <Card style={{ marginBottom: '2rem' }}>
        <CardHeader>
          <CardTitle>Stage Progression & Deal Distribution</CardTitle>
          <CardDescription>
            Live volume and conversion weight at each configured step of the sales funnel.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
              Loading pipeline configuration...
            </div>
          ) : !activePipeline || !activePipeline.stages || activePipeline.stages.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
              No stages configured for this pipeline.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {activePipeline.stages.map((stage, idx) => {
                const stageDeals = pipelineDeals.filter(
                  (d) => d.stageId === stage.id || (!d.stageId && stage.id === 'discovery'),
                );
                const stageSum = stageDeals.reduce((sum, d) => sum + (d.amount || 0), 0);
                const pctOfTotal = totalValue > 0 ? Math.round((stageSum / totalValue) * 100) : 0;

                return (
                  <div
                    key={stage.id}
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '1.25rem',
                      backgroundColor: '#ffffff',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.5rem',
                        marginBottom: '0.75rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            backgroundColor: '#eff6ff',
                            color: '#2563eb',
                            fontWeight: 700,
                            fontSize: '0.8125rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {stage.order || idx + 1}
                        </span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>
                            {stage.name}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                            Stage ID:{' '}
                            <code
                              style={{
                                backgroundColor: '#f1f5f9',
                                padding: '0.1rem 0.3rem',
                                borderRadius: '4px',
                              }}
                            >
                              {stage.id}
                            </code>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                            Close Probability
                          </div>
                          <div style={{ fontWeight: 700, color: '#2563eb', fontSize: '0.9375rem' }}>
                            {stage.probability}%
                          </div>
                        </div>

                        {stage.slaDays && (
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Target SLA</div>
                            <div
                              style={{ fontWeight: 600, color: '#64748b', fontSize: '0.9375rem' }}
                            >
                              {stage.slaDays} days
                            </div>
                          </div>
                        )}

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Active Value</div>
                          <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '1rem' }}>
                            {formatCurrency(stageSum)}
                          </div>
                        </div>

                        <span
                          style={{
                            backgroundColor: '#f1f5f9',
                            color: '#334155',
                            padding: '0.25rem 0.625rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                          }}
                        >
                          {stageDeals.length} deals
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar of Pipeline Value */}
                    <div
                      style={{
                        height: '8px',
                        backgroundColor: '#f1f5f9',
                        borderRadius: '9999px',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.max(pctOfTotal, stageDeals.length > 0 ? 3 : 0)}%`,
                          backgroundColor:
                            stage.id === 'closed_won'
                              ? '#10b981'
                              : stage.id === 'closed_lost'
                                ? '#ef4444'
                                : '#2563eb',
                          borderRadius: '9999px',
                          transition: 'width 0.4s ease',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Pipeline Modal */}
      {isCreateOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              maxWidth: '640px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              padding: '2rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1.5rem',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                Create New Sales Pipeline
              </h3>
              <button
                onClick={() => setIsCreateOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.25rem',
                  cursor: 'pointer',
                  color: '#94a3b8',
                }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePipeline}>
              <div style={{ marginBottom: '1.5rem' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: '#334155',
                    marginBottom: '0.5rem',
                  }}
                >
                  Pipeline Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Enterprise Strategic Accounts"
                  value={newPipelineName}
                  onChange={(e) => setNewPipelineName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.625rem 0.875rem',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '0.75rem',
                  }}
                >
                  <label style={{ fontSize: '0.875rem', fontWeight: 600, color: '#334155' }}>
                    Stages Configuration
                  </label>
                  <button
                    type="button"
                    onClick={addStageRow}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#2563eb',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    + Add Stage
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {newStages.map((stage, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 100px 80px 30px',
                        gap: '0.5rem',
                        alignItems: 'center',
                      }}
                    >
                      <input
                        type="text"
                        placeholder="Stage Name"
                        value={stage.name}
                        onChange={(e) => handleStageChange(idx, 'name', e.target.value)}
                        style={{
                          padding: '0.5rem 0.75rem',
                          border: '1px solid #cbd5e1',
                          borderRadius: '6px',
                          fontSize: '0.8125rem',
                        }}
                      />
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          title="Probability %"
                          value={stage.probability}
                          onChange={(e) =>
                            handleStageChange(idx, 'probability', Number(e.target.value))
                          }
                          style={{
                            width: '100%',
                            padding: '0.5rem',
                            border: '1px solid #cbd5e1',
                            borderRadius: '6px',
                            fontSize: '0.8125rem',
                          }}
                        />
                        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>%</span>
                      </div>
                      <input
                        type="number"
                        min="1"
                        placeholder="SLA days"
                        title="Target SLA days"
                        value={stage.slaDays || ''}
                        onChange={(e) => handleStageChange(idx, 'slaDays', Number(e.target.value))}
                        style={{
                          width: '100%',
                          padding: '0.5rem',
                          border: '1px solid #cbd5e1',
                          borderRadius: '6px',
                          fontSize: '0.8125rem',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => removeStageRow(idx)}
                        disabled={newStages.length <= 2}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: newStages.length <= 2 ? '#cbd5e1' : '#ef4444',
                          cursor: newStages.length <= 2 ? 'not-allowed' : 'pointer',
                          fontSize: '1rem',
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.75rem',
                  marginTop: '2rem',
                }}
              >
                <Button variant="ghost" type="button" onClick={() => setIsCreateOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit" loading={submitting}>
                  Create Pipeline
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
