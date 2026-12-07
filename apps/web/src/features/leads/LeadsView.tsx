import React, { useState, useEffect, useCallback } from 'react';
import { leadsApi } from '../../api';
import { Lead, LeadStatus } from '../../types';
import { useAuth } from '../../context/AuthContext';
import {
  IconPlus,
  IconSearch,
  IconCheck,
  IconX,
  IconLock,
  IconAlertCircle,
  IconCheckCircle,
  IconBriefcase,
} from '../../components/icons/Icons';
import { StatusBadge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';

export const LeadsView: React.FC = () => {
  const { hasPermission } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isConvertOpen, setIsConvertOpen] = useState(false);

  // Form states
  const [createForm, setCreateForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    companyName: '',
    phone: '',
    source: 'Website Inbound',
    estimatedValue: 25000,
  });

  const [convertForm, setConvertForm] = useState({
    createDeal: true,
    dealTitle: '',
    dealAmount: 25000,
  });

  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);

  const fetchLeads = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await leadsApi.list({
        status: statusFilter,
        search: searchQuery || undefined,
        limit: 50,
      });
      if (res.success) {
        setLeads(res.data);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error fetching leads');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setActionMessage(null);

    try {
      const res = await leadsApi.create({
        firstName: createForm.firstName,
        lastName: createForm.lastName,
        email: createForm.email,
        companyName: createForm.companyName,
        phone: createForm.phone || undefined,
        source: createForm.source || undefined,
        estimatedValue: Number(createForm.estimatedValue) || 0,
      });

      if (res.success) {
        setIsCreateOpen(false);
        setCreateForm({
          firstName: '',
          lastName: '',
          email: '',
          companyName: '',
          phone: '',
          source: 'Website Inbound',
          estimatedValue: 25000,
        });
        await fetchLeads();
      } else {
        setActionMessage({ text: res.error?.message || 'Failed to create lead', type: 'error' });
      }
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Error creating lead',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusTransition = async (newStatus: LeadStatus) => {
    if (!selectedLead) return;
    setActionLoading(true);
    setActionMessage(null);

    try {
      const res = await leadsApi.update(selectedLead.id, { status: newStatus });
      if (res.success) {
        setSelectedLead(res.data);
        setActionMessage({ text: `Lead transitioned to ${newStatus}`, type: 'success' });
        await fetchLeads();
      } else {
        setActionMessage({ text: res.error?.message || 'Transition forbidden', type: 'error' });
      }
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Failed status transition',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleConvertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    setActionLoading(true);
    setActionMessage(null);

    try {
      const res = await leadsApi.convert(selectedLead.id, {
        createDeal: convertForm.createDeal,
        dealAmount: Number(convertForm.dealAmount) || 0,
        dealTitle: convertForm.dealTitle || `${selectedLead.companyName} Initial Contract`,
      });

      if (res.success) {
        setSelectedLead(res.data.lead);
        setIsConvertOpen(false);
        setActionMessage({
          text: `Lead converted! Created Contact: ${res.data.contact.firstName} ${res.data.contact.lastName}, Company: ${res.data.company.name}${res.data.deal ? `, Deal: ${res.data.deal.title}` : ''}`,
          type: 'success',
        });
        await fetchLeads();
      } else {
        setActionMessage({ text: res.error?.message || 'Conversion failed', type: 'error' });
      }
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Error during conversion',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const statusFilters = ['ALL', 'NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'CLOSED_UNQUALIFIED'];

  return (
    <div style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Control Bar: Search, Status Filter, Create Button */}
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
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            flex: 1,
            minWidth: '300px',
          }}
        >
          {/* Search Input */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '340px',
            }}
          >
            <span
              style={{
                position: 'absolute',
                left: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94a3b8',
              }}
            >
              <IconSearch size={16} />
            </span>
            <input
              type="text"
              placeholder="Search leads by name, email, company..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem 0.5rem 2.25rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.875rem',
                outline: 'none',
                boxSizing: 'border-box',
                backgroundColor: '#ffffff',
              }}
            />
          </div>

          {/* Status Filter Badges */}
          <div
            style={{ display: 'flex', gap: '0.375rem', overflowX: 'auto', paddingBottom: '2px' }}
          >
            {statusFilters.map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                style={{
                  padding: '0.375rem 0.75rem',
                  borderRadius: '9999px',
                  border: '1px solid',
                  borderColor: statusFilter === st ? '#2563eb' : '#e2e8f0',
                  backgroundColor: statusFilter === st ? '#eff6ff' : '#ffffff',
                  color: statusFilter === st ? '#1d4ed8' : '#64748b',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {st === 'CLOSED_UNQUALIFIED' ? 'DISQUALIFIED' : st}
              </button>
            ))}
          </div>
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
            boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
          }}
        >
          <IconPlus size={16} color="#ffffff" />
          <span>Capture New Lead</span>
        </button>
      </div>

      {error && (
        <div
          style={{
            padding: '1rem',
            borderRadius: '8px',
            backgroundColor: '#fef2f2',
            color: '#b91c1c',
            border: '1px solid #fecaca',
            marginBottom: '1rem',
          }}
        >
          {error}
        </div>
      )}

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

      {/* Leads Table */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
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
              }}
            >
              <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Lead Name</th>
              <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Company</th>
              <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Email</th>
              <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Est. Value</th>
              <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Status</th>
              <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600, textAlign: 'right' }}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                  Loading leads from live database...
                </td>
              </tr>
            ) : leads.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                  No leads matching criteria in this organization. Click &quot;Capture New
                  Lead&quot; to add one.
                </td>
              </tr>
            ) : (
              leads.map((lead) => (
                <tr
                  key={lead.id}
                  onClick={() => setSelectedLead(lead)}
                  style={{
                    borderBottom: '1px solid #f1f5f9',
                    cursor: 'pointer',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
                >
                  <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: '#0f172a' }}>
                    {lead.firstName} {lead.lastName}
                  </td>
                  <td style={{ padding: '1rem 1.25rem', color: '#334155' }}>{lead.companyName}</td>
                  <td style={{ padding: '1rem 1.25rem', color: '#64748b' }}>{lead.email}</td>
                  <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: '#0f172a' }}>
                    {lead.estimatedValue ? `$${lead.estimatedValue.toLocaleString()}` : '—'}
                  </td>
                  <td style={{ padding: '1rem 1.25rem' }}>
                    <StatusBadge status={lead.status} />
                  </td>
                  <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLead(lead);
                      }}
                      style={{
                        backgroundColor: '#f1f5f9',
                        color: '#334155',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        padding: '0.25rem 0.625rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal: Create Lead */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Capture New Lead">
        <form onSubmit={handleCreateSubmit}>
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
                First Name *
              </label>
              <input
                required
                type="text"
                value={createForm.firstName}
                onChange={(e) => setCreateForm({ ...createForm, firstName: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  boxSizing: 'border-box',
                }}
              />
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
                Last Name *
              </label>
              <input
                required
                type="text"
                value={createForm.lastName}
                onChange={(e) => setCreateForm({ ...createForm, lastName: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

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
              Corporate Email *
            </label>
            <input
              required
              type="email"
              value={createForm.email}
              onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                boxSizing: 'border-box',
              }}
            />
          </div>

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
              Company / Account Name *
            </label>
            <input
              required
              type="text"
              value={createForm.companyName}
              onChange={(e) => setCreateForm({ ...createForm, companyName: e.target.value })}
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
              marginBottom: '1.5rem',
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
                Direct Phone
              </label>
              <input
                type="text"
                value={createForm.phone}
                onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  boxSizing: 'border-box',
                }}
              />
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
                Estimated Value ($)
              </label>
              <input
                type="number"
                value={createForm.estimatedValue}
                onChange={(e) =>
                  setCreateForm({ ...createForm, estimatedValue: Number(e.target.value) })
                }
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  boxSizing: 'border-box',
                }}
              />
            </div>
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
              {actionLoading ? 'Saving...' : 'Save Lead'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Lead Detail & Lifecycle Management */}
      {selectedLead && (
        <Modal
          isOpen={Boolean(selectedLead)}
          onClose={() => setSelectedLead(null)}
          title={`Lead: ${selectedLead.firstName} ${selectedLead.lastName}`}
          maxWidth="640px"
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
              <div>
                <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>Account: </span>
                <strong style={{ fontSize: '1rem', color: '#0f172a' }}>
                  {selectedLead.companyName}
                </strong>
              </div>
              <StatusBadge status={selectedLead.status} />
            </div>

            {/* Invariant Warning if Converted */}
            {selectedLead.status === 'CONVERTED' && (
              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '1rem',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <IconLock size={20} color="#64748b" />
                <div style={{ fontSize: '0.8125rem', color: '#475569' }}>
                  <strong>Terminal State (INV-WF-02):</strong> This lead has been converted into
                  permanent CRM records and is immutable.
                  {selectedLead.convertedCompanyId && (
                    <div>
                      Company ID: <code>{selectedLead.convertedCompanyId}</code>
                    </div>
                  )}
                  {selectedLead.convertedContactId && (
                    <div>
                      Contact ID: <code>{selectedLead.convertedContactId}</code>
                    </div>
                  )}
                  {selectedLead.convertedDealId && (
                    <div>
                      Deal ID: <code>{selectedLead.convertedDealId}</code>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Lead Attributes */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '1rem',
                padding: '1rem',
                backgroundColor: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                marginBottom: '1.5rem',
                fontSize: '0.8125rem',
              }}
            >
              <div>
                <span style={{ color: '#64748b' }}>Email:</span>
                <div style={{ fontWeight: 600, color: '#0f172a' }}>{selectedLead.email}</div>
              </div>
              <div>
                <span style={{ color: '#64748b' }}>Phone:</span>
                <div style={{ fontWeight: 600, color: '#0f172a' }}>{selectedLead.phone || '—'}</div>
              </div>
              <div>
                <span style={{ color: '#64748b' }}>Estimated Value:</span>
                <div style={{ fontWeight: 600, color: '#0f172a' }}>
                  {selectedLead.estimatedValue
                    ? `$${selectedLead.estimatedValue.toLocaleString()}`
                    : '—'}
                </div>
              </div>
              <div>
                <span style={{ color: '#64748b' }}>Inbound Source:</span>
                <div style={{ fontWeight: 600, color: '#0f172a' }}>
                  {selectedLead.source || 'Direct'}
                </div>
              </div>
            </div>

            {/* Lifecycle Progression Action Bar */}
            {selectedLead.status !== 'CONVERTED' && (
              <div>
                <div
                  style={{
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    color: '#334155',
                    marginBottom: '0.75rem',
                  }}
                >
                  Workflow State Progression
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    marginBottom: '1.5rem',
                  }}
                >
                  {selectedLead.status === 'NEW' && (
                    <button
                      disabled={actionLoading}
                      onClick={() => handleStatusTransition('CONTACTED')}
                      style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '6px',
                        backgroundColor: '#2563eb',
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
                      <span>Mark Contacted</span>
                    </button>
                  )}

                  {selectedLead.status === 'CONTACTED' && (
                    <button
                      disabled={actionLoading}
                      onClick={() => handleStatusTransition('QUALIFIED')}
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
                      <span>Qualify Lead</span>
                    </button>
                  )}

                  {selectedLead.status === 'QUALIFIED' && (
                    <button
                      disabled={actionLoading}
                      onClick={() => {
                        setConvertForm({
                          createDeal: true,
                          dealTitle: `${selectedLead.companyName} Enterprise License`,
                          dealAmount: selectedLead.estimatedValue || 25000,
                        });
                        setIsConvertOpen(true);
                      }}
                      style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '6px',
                        backgroundColor: '#7c3aed',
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
                      <IconBriefcase size={14} />
                      <span>Convert Lead (Account & Deal)</span>
                    </button>
                  )}

                  {(selectedLead.status === 'NEW' ||
                    selectedLead.status === 'CONTACTED' ||
                    selectedLead.status === 'QUALIFIED') && (
                    <button
                      disabled={actionLoading}
                      onClick={() => handleStatusTransition('CLOSED_UNQUALIFIED')}
                      style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '6px',
                        backgroundColor: '#ffffff',
                        color: '#dc2626',
                        border: '1px solid #fecaca',
                        fontSize: '0.8125rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.375rem',
                      }}
                    >
                      <IconX size={14} />
                      <span>Disqualify Lead</span>
                    </button>
                  )}

                  {/* Managerial Revival Governance */}
                  {selectedLead.status === 'CLOSED_UNQUALIFIED' && (
                    <div>
                      {hasPermission('leads:write_all') ? (
                        <button
                          disabled={actionLoading}
                          onClick={() => handleStatusTransition('NEW')}
                          style={{
                            padding: '0.5rem 1rem',
                            borderRadius: '6px',
                            backgroundColor: '#2563eb',
                            color: '#ffffff',
                            border: 'none',
                            fontSize: '0.8125rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Revive Lead (Move to NEW)
                        </button>
                      ) : (
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          <em>Revival requires managerial role (leads:write_all).</em>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Modal: Atomic Lead Conversion */}
      {selectedLead && isConvertOpen && (
        <Modal
          isOpen={isConvertOpen}
          onClose={() => setIsConvertOpen(false)}
          title="Convert Lead to CRM Records"
        >
          <form onSubmit={handleConvertSubmit}>
            <div style={{ marginBottom: '1rem', fontSize: '0.875rem', color: '#334155' }}>
              Converting this lead will atomically create:
              <ul style={{ margin: '0.5rem 0 0 1.25rem', padding: 0 }}>
                <li>
                  A verified <strong>Company</strong> account (deduplicated by corporate domain)
                </li>
                <li>
                  A primary <strong>Contact</strong>: {selectedLead.firstName}{' '}
                  {selectedLead.lastName}
                </li>
              </ul>
            </div>

            <div
              style={{
                marginBottom: '1.25rem',
                padding: '0.75rem',
                backgroundColor: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
              }}
            >
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: '#0f172a',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={convertForm.createDeal}
                  onChange={(e) => setConvertForm({ ...convertForm, createDeal: e.target.checked })}
                />
                <span>Also generate a Deal in the Sales Pipeline</span>
              </label>

              {convertForm.createDeal && (
                <div
                  style={{
                    marginTop: '0.75rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        color: '#475569',
                        marginBottom: '0.25rem',
                      }}
                    >
                      Deal Title
                    </label>
                    <input
                      required
                      type="text"
                      value={convertForm.dealTitle}
                      onChange={(e) =>
                        setConvertForm({ ...convertForm, dealTitle: e.target.value })
                      }
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        color: '#475569',
                        marginBottom: '0.25rem',
                      }}
                    >
                      Deal Value ($)
                    </label>
                    <input
                      required
                      type="number"
                      value={convertForm.dealAmount}
                      onChange={(e) =>
                        setConvertForm({ ...convertForm, dealAmount: Number(e.target.value) })
                      }
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => setIsConvertOpen(false)}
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
                  backgroundColor: '#7c3aed',
                  color: '#ffffff',
                  cursor: actionLoading ? 'not-allowed' : 'pointer',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                }}
              >
                {actionLoading ? 'Converting...' : 'Execute Conversion'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
