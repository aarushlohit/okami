import React, { useState, useEffect, useCallback } from 'react';
import { activitiesApi } from '../../api';
import { Activity, ActivityType } from '../../types';
import {
  IconPlus,
  IconClock,
  IconCheckCircle,
  IconAlertCircle,
} from '../../components/icons/Icons';
import { Modal } from '../../components/common/Modal';

export const ActivitiesView: React.FC = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [targetTypeFilter, setTargetTypeFilter] = useState<string>('ALL');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);

  const [form, setForm] = useState({
    type: 'CALL' as ActivityType,
    summary: '',
    targetResourceType: 'Company',
    targetResourceId: '',
  });

  const fetchActivities = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await activitiesApi.list({
        targetResourceType: targetTypeFilter !== 'ALL' ? targetTypeFilter : undefined,
        limit: 100,
      });
      if (res.success) {
        setActivities(res.data);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error fetching activities');
    } finally {
      setLoading(false);
    }
  }, [targetTypeFilter]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setActionMessage(null);

    try {
      const res = await activitiesApi.create({
        type: form.type,
        summary: form.summary,
        targetResourceType: form.targetResourceType,
        targetResourceId: form.targetResourceId.trim(),
      });

      if (res.success) {
        setIsCreateOpen(false);
        setActionMessage({ text: 'Activity logged successfully', type: 'success' });
        setForm({
          type: 'CALL',
          summary: '',
          targetResourceType: 'Company',
          targetResourceId: '',
        });
        await fetchActivities();
      } else {
        setActionMessage({ text: res.error?.message || 'Failed to log activity', type: 'error' });
      }
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Error logging activity',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const getActivityTypeColor = (type: ActivityType) => {
    switch (type) {
      case 'CALL':
        return { bg: '#eff6ff', text: '#1d4ed8' };
      case 'MEETING':
        return { bg: '#f5f3ff', text: '#6d28d9' };
      case 'NOTE':
        return { bg: '#fffbeb', text: '#b45309' };
      case 'TASK':
        return { bg: '#ecfdf5', text: '#047857' };
      default:
        return { bg: '#f1f5f9', text: '#475569' };
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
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
            Filter Target:
          </span>
          {['ALL', 'Company', 'Deal', 'Lead', 'Ticket'].map((target) => (
            <button
              key={target}
              onClick={() => setTargetTypeFilter(target)}
              style={{
                padding: '0.375rem 0.75rem',
                borderRadius: '9999px',
                border: '1px solid',
                borderColor: targetTypeFilter === target ? '#2563eb' : '#e2e8f0',
                backgroundColor: targetTypeFilter === target ? '#eff6ff' : '#ffffff',
                color: targetTypeFilter === target ? '#1d4ed8' : '#64748b',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {target === 'ALL' ? 'All Activities' : target}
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
          <span>Log Activity</span>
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

      {/* Activity Timeline List */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
          padding: '1.5rem',
        }}
      >
        {loading ? (
          <div style={{ textAlign: 'center', color: '#94a3b8', padding: '3rem 0' }}>
            Loading activity logs...
          </div>
        ) : activities.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#94a3b8', padding: '3rem 0' }}>
            No activities recorded in this organization yet.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {activities.map((act) => {
              const badgeStyle = getActivityTypeColor(act.type);
              return (
                <div
                  key={act.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '1rem',
                    paddingBottom: '1rem',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <div
                    style={{
                      padding: '0.375rem 0.625rem',
                      borderRadius: '6px',
                      backgroundColor: badgeStyle.bg,
                      color: badgeStyle.text,
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    {act.type}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: '#0f172a' }}>
                      {act.summary}
                    </div>
                    <div
                      style={{
                        fontSize: '0.75rem',
                        color: '#64748b',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        marginTop: '0.25rem',
                      }}
                    >
                      <IconClock size={12} />
                      <span>{new Date(act.createdAt).toLocaleString()}</span>
                      <span>&bull;</span>
                      <span>Target: {act.targetResourceType}</span>
                      <span>&bull;</span>
                      <span>
                        ID: <code>{act.targetResourceId}</code>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal: Log Activity */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Log CRM Activity">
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
                Activity Type
              </label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as ActivityType })}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  boxSizing: 'border-box',
                  backgroundColor: '#ffffff',
                }}
              >
                <option value="CALL">Phone Call</option>
                <option value="MEETING">Customer Meeting</option>
                <option value="NOTE">Executive Note</option>
                <option value="TASK">Assigned Task</option>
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
                Target Entity Type
              </label>
              <select
                value={form.targetResourceType}
                onChange={(e) => setForm({ ...form, targetResourceType: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  boxSizing: 'border-box',
                  backgroundColor: '#ffffff',
                }}
              >
                <option value="Company">Company</option>
                <option value="Deal">Deal</option>
                <option value="Lead">Lead</option>
                <option value="Ticket">Ticket</option>
                <option value="Contact">Contact</option>
              </select>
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
              Target Entity ID (24-character ObjectId) *
            </label>
            <input
              required
              type="text"
              placeholder="e.g. 6a9b32ce03fa258770c16a92"
              value={form.targetResourceId}
              onChange={(e) => setForm({ ...form, targetResourceId: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                boxSizing: 'border-box',
              }}
            />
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
              Summary & Notes *
            </label>
            <textarea
              required
              rows={3}
              placeholder="Summary of discussion, outcomes, or action items..."
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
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
              {actionLoading ? 'Saving...' : 'Record Activity'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
