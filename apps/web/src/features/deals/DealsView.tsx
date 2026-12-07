import React, { useState, useEffect, useCallback } from 'react';
import { dealsApi, pipelinesApi, companiesApi } from '../../api';
import { Deal, Pipeline, Company } from '../../types';
import { useAuth } from '../../context/AuthContext';
import {
  IconPlus,
  IconCheck,
  IconShield,
  IconAlertCircle,
  IconCheckCircle,
  IconLock,
} from '../../components/icons/Icons';
import { StatusBadge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';

export const DealsView: React.FC = () => {
  const { authData, hasPermission } = useAuth();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [pipeline, setPipeline] = useState<Pipeline | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modals & action states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);

  const [createForm, setCreateForm] = useState({
    title: '',
    amount: 50000,
    companyId: '',
    stageId: 'discovery',
    approvalStatus: 'NOT_REQUIRED',
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [dealsRes, pipelinesRes, companiesRes] = await Promise.all([
        dealsApi.list(),
        pipelinesApi.list(),
        companiesApi.list({ limit: 100 }),
      ]);

      if (dealsRes.success) setDeals(dealsRes.data);
      if (pipelinesRes.success && pipelinesRes.data.length > 0) {
        setPipeline(pipelinesRes.data[0]);
      }
      if (companiesRes.success) setCompanies(companiesRes.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load pipeline');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setActionMessage(null);

    // If amount >= 50000, default approval status to PENDING
    const approvalStatus = createForm.amount >= 50000 ? 'PENDING' : createForm.approvalStatus;

    try {
      const res = await dealsApi.create({
        title: createForm.title,
        amount: Number(createForm.amount) || 0,
        companyId: createForm.companyId || undefined,
        pipelineId: pipeline?.id,
        stageId: createForm.stageId,
        approvalStatus,
      });

      if (res.success) {
        setIsCreateOpen(false);
        setActionMessage({ text: `Deal "${res.data.title}" added to pipeline`, type: 'success' });
        setCreateForm({
          title: '',
          amount: 50000,
          companyId: '',
          stageId: 'discovery',
          approvalStatus: 'NOT_REQUIRED',
        });
        await loadData();
      } else {
        setActionMessage({ text: res.error?.message || 'Failed to create deal', type: 'error' });
      }
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Error creating deal',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleStageChange = async (dealId: string, newStageId: string) => {
    setActionLoading(true);
    setActionMessage(null);

    let statusUpdate: 'OPEN' | 'WON' | 'LOST' | undefined = undefined;
    if (newStageId === 'closed_won') statusUpdate = 'WON';
    if (newStageId === 'closed_lost') statusUpdate = 'LOST';

    try {
      const res = await dealsApi.update(dealId, {
        stageId: newStageId,
        status: statusUpdate,
      });

      if (res.success) {
        setActionMessage({ text: `Deal moved to stage: ${newStageId}`, type: 'success' });
        await loadData();
      } else {
        setActionMessage({ text: res.error?.message || 'Failed to move deal', type: 'error' });
      }
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Error updating deal',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleApproveDeal = async (dealId: string) => {
    setActionLoading(true);
    setActionMessage(null);

    try {
      const res = await dealsApi.approve(dealId, 'Approved in CRM UI');
      if (res.success) {
        setActionMessage({ text: `Deal approved successfully!`, type: 'success' });
        if (selectedDeal && selectedDeal.id === dealId) {
          setSelectedDeal(res.data);
        }
        await loadData();
      } else {
        setActionMessage({ text: res.error?.message || 'Approval failed', type: 'error' });
      }
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Error approving deal',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const stages = pipeline?.stages || [
    { id: 'discovery', name: 'Discovery', order: 1, probability: 10 },
    { id: 'qualification', name: 'Qualification', order: 2, probability: 25 },
    { id: 'proposal', name: 'Proposal', order: 3, probability: 50 },
    { id: 'negotiation', name: 'Negotiation', order: 4, probability: 75 },
    { id: 'closed_won', name: 'Closed Won', order: 5, probability: 100 },
    { id: 'closed_lost', name: 'Closed Lost', order: 6, probability: 0 },
  ];

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <div style={{ padding: '2rem', maxWidth: '1600px', margin: '0 auto' }}>
      {/* Control Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#334155' }}>
            Pipeline: <strong>{pipeline?.name || 'Standard Sales Pipeline'}</strong>
          </span>
          <span style={{ color: '#94a3b8', margin: '0 0.5rem' }}>&bull;</span>
          <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>
            {deals.length} deals totaling{' '}
            {formatCurrency(deals.reduce((s, d) => s + (d.amount || 0), 0))}
          </span>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          style={{
            backgroundColor: '#2563eb',
            color: '#ffffff',
            border: 'none',
            borderRadius: '8px',
            padding: '0.5rem 1rem',
            fontSize: '0.875rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <IconPlus size={16} color="#ffffff" />
          <span>New Deal</span>
        </button>
      </div>

      {actionMessage && (
        <div
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            marginBottom: '1rem',
            fontSize: '0.875rem',
            backgroundColor: actionMessage.type === 'success' ? '#ecfdf5' : '#fef2f2',
            color: actionMessage.type === 'success' ? '#047857' : '#b91c1c',
            border: `1px solid ${actionMessage.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          {actionMessage.type === 'success' ? (
            <IconCheckCircle size={16} />
          ) : (
            <IconAlertCircle size={16} />
          )}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {error && (
        <div
          style={{
            padding: '1rem',
            borderRadius: '8px',
            backgroundColor: '#fef2f2',
            color: '#b91c1c',
            marginBottom: '1rem',
          }}
        >
          {error}
        </div>
      )}

      {/* Kanban Board Container */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${stages.length}, minmax(260px, 1fr))`,
          gap: '1rem',
          overflowX: 'auto',
          paddingBottom: '1rem',
        }}
      >
        {stages.map((stage) => {
          const stageDeals = deals.filter((d) => (d.stageId || 'discovery') === stage.id);
          const stageTotal = stageDeals.reduce((sum, d) => sum + (d.amount || 0), 0);

          return (
            <div
              key={stage.id}
              style={{
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                display: 'flex',
                flexDirection: 'column',
                minHeight: '600px',
              }}
            >
              {/* Stage Header */}
              <div
                style={{
                  padding: '1rem',
                  borderBottom: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  borderTopLeftRadius: '12px',
                  borderTopRightRadius: '12px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '0.25rem',
                  }}
                >
                  <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a' }}>
                    {stage.name}
                  </span>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      backgroundColor: '#e2e8f0',
                      color: '#475569',
                      padding: '0.125rem 0.5rem',
                      borderRadius: '9999px',
                    }}
                  >
                    {stageDeals.length}
                  </span>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  {formatCurrency(stageTotal)}
                </div>
              </div>

              {/* Stage Cards Container */}
              <div
                style={{
                  padding: '0.75rem',
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                  overflowY: 'auto',
                }}
              >
                {loading ? (
                  <div
                    style={{
                      textAlign: 'center',
                      color: '#94a3b8',
                      fontSize: '0.75rem',
                      padding: '2rem 0',
                    }}
                  >
                    Loading...
                  </div>
                ) : stageDeals.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      color: '#cbd5e1',
                      fontSize: '0.75rem',
                      padding: '2rem 0',
                    }}
                  >
                    No deals
                  </div>
                ) : (
                  stageDeals.map((deal) => {
                    const isClosed = deal.status === 'WON' || deal.status === 'LOST';
                    return (
                      <div
                        key={deal.id}
                        onClick={() => setSelectedDeal(deal)}
                        style={{
                          backgroundColor: '#ffffff',
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                          padding: '1rem',
                          boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                          cursor: 'pointer',
                          transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-2px)';
                          e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = '0 1px 2px 0 rgba(0, 0, 0, 0.05)';
                        }}
                      >
                        <div
                          style={{
                            fontWeight: 600,
                            fontSize: '0.875rem',
                            color: '#0f172a',
                            marginBottom: '0.375rem',
                          }}
                        >
                          {deal.title}
                        </div>
                        <div
                          style={{
                            fontSize: '1rem',
                            fontWeight: 800,
                            color: '#059669',
                            marginBottom: '0.5rem',
                          }}
                        >
                          {formatCurrency(deal.amount)}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '0.375rem',
                            marginBottom: '0.75rem',
                          }}
                        >
                          <StatusBadge status={deal.status} />
                          {deal.approvalStatus !== 'NOT_REQUIRED' && (
                            <StatusBadge status={deal.approvalStatus} />
                          )}
                        </div>

                        {/* Stage Selector Dropdown on Card */}
                        {!isClosed && (
                          <div
                            style={{
                              marginTop: '0.5rem',
                              paddingTop: '0.5rem',
                              borderTop: '1px solid #f1f5f9',
                            }}
                          >
                            <select
                              value={deal.stageId || stage.id}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => {
                                e.stopPropagation();
                                handleStageChange(deal.id, e.target.value);
                              }}
                              style={{
                                width: '100%',
                                padding: '0.25rem 0.5rem',
                                borderRadius: '4px',
                                border: '1px solid #cbd5e1',
                                fontSize: '0.75rem',
                                color: '#475569',
                                backgroundColor: '#f8fafc',
                                outline: 'none',
                              }}
                            >
                              {stages.map((s) => (
                                <option key={s.id} value={s.id}>
                                  Move to: {s.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {isClosed && (
                          <div
                            style={{
                              marginTop: '0.5rem',
                              paddingTop: '0.5rem',
                              borderTop: '1px solid #f1f5f9',
                              fontSize: '0.6875rem',
                              color: '#94a3b8',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                            }}
                          >
                            <IconLock size={12} />
                            <span>Closed &bull; Immutable (INV-WF-02)</span>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: Create Deal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Create New Deal">
        <form onSubmit={handleCreateSubmit}>
          <div style={{ marginBottom: '1rem' }}>
            <label
              style={{
                display: 'block',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#334155',
                marginBottom: '0.25rem',
              }}
            >
              Deal Opportunity Title *
            </label>
            <input
              required
              type="text"
              placeholder="e.g. Enterprise Global Security Rollout"
              value={createForm.title}
              onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '1rem',
              marginBottom: '1rem',
            }}
          >
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: '#334155',
                  marginBottom: '0.25rem',
                }}
              >
                Deal Amount ($) *
              </label>
              <input
                required
                type="number"
                value={createForm.amount}
                onChange={(e) => setCreateForm({ ...createForm, amount: Number(e.target.value) })}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  boxSizing: 'border-box',
                }}
              />
              <span style={{ fontSize: '0.6875rem', color: '#64748b' }}>
                Deals ≥ $50,000 require manager approval.
              </span>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: '#334155',
                  marginBottom: '0.25rem',
                }}
              >
                Initial Pipeline Stage
              </label>
              <select
                value={createForm.stageId}
                onChange={(e) => setCreateForm({ ...createForm, stageId: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  boxSizing: 'border-box',
                  backgroundColor: '#ffffff',
                }}
              >
                {stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label
              style={{
                display: 'block',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#334155',
                marginBottom: '0.25rem',
              }}
            >
              Target Company
            </label>
            <select
              value={createForm.companyId}
              onChange={(e) => setCreateForm({ ...createForm, companyId: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                boxSizing: 'border-box',
                backgroundColor: '#ffffff',
              }}
            >
              <option value="">No Company Selected</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.875rem',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              style={{
                padding: '0.5rem 1.25rem',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: '#2563eb',
                color: '#ffffff',
                cursor: actionLoading ? 'not-allowed' : 'pointer',
                fontWeight: 600,
                fontSize: '0.875rem',
              }}
            >
              {actionLoading ? 'Saving...' : 'Add Deal'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Deal Details & Approval Workflow */}
      {selectedDeal && (
        <Modal
          isOpen={Boolean(selectedDeal)}
          onClose={() => setSelectedDeal(null)}
          title={`Deal: ${selectedDeal.title}`}
          maxWidth="550px"
        >
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '1.25rem',
              }}
            >
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669' }}>
                {formatCurrency(selectedDeal.amount)}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <StatusBadge status={selectedDeal.status} />
                {selectedDeal.approvalStatus !== 'NOT_REQUIRED' && (
                  <StatusBadge status={selectedDeal.approvalStatus} />
                )}
              </div>
            </div>

            {/* Invariant INV-AUTHZ-02: Separation of Duties Approval Banner */}
            {selectedDeal.approvalStatus === 'PENDING' && (
              <div
                style={{
                  backgroundColor: '#fffbeb',
                  border: '1px solid #fde68a',
                  borderRadius: '8px',
                  padding: '1rem',
                  marginBottom: '1.25rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    color: '#b45309',
                    fontWeight: 700,
                    fontSize: '0.875rem',
                    marginBottom: '0.375rem',
                  }}
                >
                  <IconShield size={18} />
                  <span>High-Value Deal Approval Required (INV-AUTHZ-02)</span>
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#78350f', marginBottom: '0.75rem' }}>
                  This deal requires independent managerial approval before closing. Self-approval
                  by the deal creator is prohibited.
                </div>

                {hasPermission('deals:approve') ? (
                  selectedDeal.ownerId === authData?.user.id ? (
                    <div style={{ fontSize: '0.75rem', color: '#b91c1c', fontWeight: 600 }}>
                      ⚠️ Separation of Duties: You are the owner of this deal. Another authorized
                      manager must approve it.
                    </div>
                  ) : (
                    <button
                      disabled={actionLoading}
                      onClick={() => handleApproveDeal(selectedDeal.id)}
                      style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '6px',
                        backgroundColor: '#059669',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '0.8125rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.375rem',
                      }}
                    >
                      <IconCheck size={14} />
                      <span>Authorize & Approve Deal</span>
                    </button>
                  )
                ) : (
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    <em>
                      Only users with Managerial approval permissions (`deals:approve`) can
                      authorize this deal.
                    </em>
                  </div>
                )}
              </div>
            )}

            {/* Invariant INV-WF-02: Closed Immutability Banner */}
            {(selectedDeal.status === 'WON' || selectedDeal.status === 'LOST') && (
              <div
                style={{
                  backgroundColor: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '0.75rem 1rem',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.8125rem',
                  color: '#475569',
                }}
              >
                <IconLock size={16} />
                <span>
                  Closed deal records are immutable per workflow security rules (INV-WF-02).
                </span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <button
                onClick={() => setSelectedDeal(null)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
