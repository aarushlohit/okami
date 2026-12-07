import React, { useState, useEffect, useCallback } from 'react';
import { ticketsApi } from '../../api';
import { Ticket, TicketPriority } from '../../types';
import { useAuth } from '../../context/AuthContext';
import {
  IconPlus,
  IconLock,
  IconCheckCircle,
  IconAlertCircle,
  IconShield,
  IconClock,
} from '../../components/icons/Icons';
import { StatusBadge, Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';

export const TicketsView: React.FC = () => {
  const { hasPermission } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');

  // Active ticket & conversation state
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [ticketDetailsLoading, setTicketDetailsLoading] = useState(false);
  const [replyBody, setReplyBody] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);

  // New ticket modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM' as TicketPriority,
    category: 'HARDWARE',
  });

  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);

  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await ticketsApi.list({
        priority: priorityFilter,
        limit: 50,
      });
      if (res.success) {
        setTickets(res.data);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error fetching tickets');
    } finally {
      setLoading(false);
    }
  }, [priorityFilter]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const openTicketConversation = async (ticketId: string) => {
    try {
      setTicketDetailsLoading(true);
      const res = await ticketsApi.get(ticketId);
      if (res.success) {
        setSelectedTicket(res.data);
        setReplyBody('');
        setIsInternalNote(false);
      }
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Error fetching ticket thread',
        type: 'error',
      });
    } finally {
      setTicketDetailsLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setActionMessage(null);

    try {
      const res = await ticketsApi.create({
        title: createForm.title,
        description: createForm.description,
        priority: createForm.priority,
        category: createForm.category,
      });

      if (res.success) {
        setIsCreateOpen(false);
        setActionMessage({
          text: `Ticket #${res.data.ticketNumber} created successfully`,
          type: 'success',
        });
        setCreateForm({
          title: '',
          description: '',
          priority: 'MEDIUM',
          category: 'HARDWARE',
        });
        await fetchTickets();
      } else {
        setActionMessage({ text: res.error?.message || 'Failed to create ticket', type: 'error' });
      }
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Error creating ticket',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyBody.trim()) return;

    setActionLoading(true);
    setActionMessage(null);

    try {
      const res = await ticketsApi.addMessage(selectedTicket.id, {
        body: replyBody.trim(),
        isInternalNote,
      });

      if (res.success) {
        setReplyBody('');
        setIsInternalNote(false);
        // Refresh ticket thread
        await openTicketConversation(selectedTicket.id);
      } else {
        setActionMessage({ text: res.error?.message || 'Failed to post message', type: 'error' });
      }
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Error posting message',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusUpdate = async (newStatus: string) => {
    if (!selectedTicket) return;
    setActionLoading(true);

    try {
      const res = await ticketsApi.update(selectedTicket.id, { status: newStatus });
      if (res.success) {
        setSelectedTicket({ ...selectedTicket, status: res.data.status });
        await fetchTickets();
      }
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Failed to update ticket status',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Check if current user can view & write internal notes (INV-AUTHZ-03)
  const canPostInternalNotes = hasPermission('tickets:internal_notes');

  return (
    <div style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto' }}>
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
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.8125rem', color: '#64748b', fontWeight: 600 }}>
            Priority:
          </span>
          {['ALL', 'LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((p) => (
            <button
              key={p}
              onClick={() => setPriorityFilter(p)}
              style={{
                padding: '0.375rem 0.75rem',
                borderRadius: '9999px',
                border: '1px solid',
                borderColor: priorityFilter === p ? '#2563eb' : '#e2e8f0',
                backgroundColor: priorityFilter === p ? '#eff6ff' : '#ffffff',
                color: priorityFilter === p ? '#1d4ed8' : '#64748b',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {p}
            </button>
          ))}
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
          <span>Open Ticket</span>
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

      {/* Tickets Table */}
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
              <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600, width: '100px' }}>
                Ticket #
              </th>
              <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Subject</th>
              <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Category</th>
              <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Priority</th>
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
                  Loading support queue...
                </td>
              </tr>
            ) : tickets.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                  No tickets found matching priority criteria.
                </td>
              </tr>
            ) : (
              tickets.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => openTicketConversation(t.id)}
                  style={{
                    borderBottom: '1px solid #f1f5f9',
                    cursor: 'pointer',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
                >
                  <td style={{ padding: '1rem 1.25rem', fontWeight: 700, color: '#2563eb' }}>
                    #{t.ticketNumber}
                  </td>
                  <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: '#0f172a' }}>
                    {t.title}
                  </td>
                  <td style={{ padding: '1rem 1.25rem', color: '#475569' }}>{t.category}</td>
                  <td style={{ padding: '1rem 1.25rem' }}>
                    <StatusBadge status={t.priority} />
                  </td>
                  <td style={{ padding: '1rem 1.25rem' }}>
                    <StatusBadge status={t.status} />
                  </td>
                  <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openTicketConversation(t.id);
                      }}
                      style={{
                        backgroundColor: '#eff6ff',
                        color: '#2563eb',
                        border: '1px solid #bfdbfe',
                        borderRadius: '6px',
                        padding: '0.25rem 0.625rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      View Thread
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal: Create Ticket */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Open Support Ticket"
      >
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
              Subject / Issue Summary *
            </label>
            <input
              required
              type="text"
              placeholder="e.g. Model 101 Hydraulic Failure in Sector 4"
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
                Priority Level
              </label>
              <select
                value={createForm.priority}
                onChange={(e) =>
                  setCreateForm({ ...createForm, priority: e.target.value as TicketPriority })
                }
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  boxSizing: 'border-box',
                  backgroundColor: '#ffffff',
                }}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent (Immediate SLA)</option>
              </select>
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
                Category
              </label>
              <select
                value={createForm.category}
                onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  boxSizing: 'border-box',
                  backgroundColor: '#ffffff',
                }}
              >
                <option value="HARDWARE">Hardware / Equipment</option>
                <option value="SOFTWARE">Software / API Integration</option>
                <option value="BILLING">Billing & Subscriptions</option>
                <option value="SECURITY">Security & Access</option>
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
              Description *
            </label>
            <textarea
              required
              rows={4}
              placeholder="Describe symptoms, steps to reproduce, or system errors..."
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                boxSizing: 'border-box',
              }}
            />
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
              {actionLoading ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Ticket Conversation & Thread */}
      {selectedTicket && (
        <Modal
          isOpen={Boolean(selectedTicket)}
          onClose={() => setSelectedTicket(null)}
          title={`Ticket #${selectedTicket.ticketNumber} — ${selectedTicket.title}`}
          maxWidth="720px"
        >
          <div>
            {/* Header info bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.75rem 1rem',
                backgroundColor: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                marginBottom: '1rem',
              }}
            >
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <StatusBadge status={selectedTicket.priority} />
                <StatusBadge status={selectedTicket.status} />
                <Badge variant="purple">{selectedTicket.category}</Badge>
              </div>

              {/* Status transition buttons */}
              <div style={{ display: 'flex', gap: '0.375rem' }}>
                {selectedTicket.status === 'OPEN' && (
                  <button
                    onClick={() => handleStatusUpdate('IN_PROGRESS')}
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      padding: '0.25rem 0.5rem',
                      borderRadius: '4px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: '#ffffff',
                      cursor: 'pointer',
                    }}
                  >
                    Start Progress
                  </button>
                )}
                {selectedTicket.status !== 'RESOLVED' && selectedTicket.status !== 'CLOSED' && (
                  <button
                    onClick={() => handleStatusUpdate('RESOLVED')}
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      padding: '0.25rem 0.5rem',
                      borderRadius: '4px',
                      border: '1px solid #a7f3d0',
                      backgroundColor: '#ecfdf5',
                      color: '#047857',
                      cursor: 'pointer',
                    }}
                  >
                    Resolve
                  </button>
                )}
              </div>
            </div>

            {/* Ticket Description */}
            <div
              style={{
                padding: '1rem',
                backgroundColor: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                marginBottom: '1.25rem',
              }}
            >
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: '#64748b',
                  marginBottom: '0.25rem',
                }}
              >
                Original Inquiry:
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.875rem',
                  color: '#1e293b',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {selectedTicket.description}
              </p>
            </div>

            {/* Conversation Messages Thread */}
            <div style={{ marginBottom: '1.5rem' }}>
              <div
                style={{
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  color: '#0f172a',
                  marginBottom: '0.75rem',
                }}
              >
                Thread Messages ({selectedTicket.messages?.length || 0})
              </div>

              {ticketDetailsLoading ? (
                <div style={{ textAlign: 'center', color: '#94a3b8', padding: '1rem' }}>
                  Loading thread...
                </div>
              ) : !selectedTicket.messages || selectedTicket.messages.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    color: '#94a3b8',
                    padding: '1rem',
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                  }}
                >
                  No messages yet. Post a response below.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {selectedTicket.messages.map((msg) => (
                    <div
                      key={msg.id}
                      style={{
                        padding: '1rem',
                        borderRadius: '8px',
                        border: '1px solid',
                        backgroundColor: msg.isInternalNote ? '#fffbeb' : '#f8fafc',
                        borderColor: msg.isInternalNote ? '#fde68a' : '#e2e8f0',
                      }}
                    >
                      {/* Internal Note Banner */}
                      {msg.isInternalNote && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.375rem',
                            color: '#b45309',
                            fontWeight: 700,
                            fontSize: '0.6875rem',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            marginBottom: '0.375rem',
                          }}
                        >
                          <IconLock size={12} color="#b45309" />
                          <span>Confidential Internal Note (INV-AUTHZ-03)</span>
                        </div>
                      )}

                      <p
                        style={{
                          margin: '0 0 0.5rem 0',
                          fontSize: '0.875rem',
                          color: '#0f172a',
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {msg.body}
                      </p>

                      <div
                        style={{
                          fontSize: '0.6875rem',
                          color: '#64748b',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                        }}
                      >
                        <span
                          style={{
                            fontWeight: 600,
                            color: msg.senderType === 'USER' ? '#2563eb' : '#059669',
                          }}
                        >
                          {msg.senderType === 'USER' ? 'Support Staff' : 'Customer'}
                        </span>
                        <span>&bull;</span>
                        <IconClock size={10} />
                        <span>{new Date(msg.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Message Composer */}
            <form
              onSubmit={handleSendMessage}
              style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}
            >
              <div style={{ marginBottom: '0.75rem' }}>
                <textarea
                  required
                  rows={3}
                  placeholder="Type a response or internal technician note..."
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.625rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box',
                    outline: 'none',
                  }}
                />
              </div>

              <div
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
              >
                {/* Internal Note Toggle — ONLY rendered if user has tickets:internal_notes */}
                {canPostInternalNotes ? (
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      fontSize: '0.8125rem',
                      color: '#b45309',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isInternalNote}
                      onChange={(e) => setIsInternalNote(e.target.checked)}
                    />
                    <span>Post as Internal Note (Confidential, hidden from customer)</span>
                  </label>
                ) : (
                  <div
                    style={{
                      fontSize: '0.75rem',
                      color: '#64748b',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                    }}
                  >
                    <IconShield size={12} />
                    <span>Customer Portal: All replies are visible to assigned support staff.</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={actionLoading || !replyBody.trim()}
                  style={{
                    padding: '0.5rem 1.25rem',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: isInternalNote ? '#b45309' : '#2563eb',
                    color: '#ffffff',
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    cursor: actionLoading || !replyBody.trim() ? 'not-allowed' : 'pointer',
                    opacity: actionLoading || !replyBody.trim() ? 0.6 : 1,
                  }}
                >
                  {actionLoading
                    ? 'Posting...'
                    : isInternalNote
                      ? 'Post Internal Note'
                      : 'Send Reply'}
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
};
