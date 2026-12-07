import React, { useState, useEffect, useRef } from 'react';
import { activitiesApi, ticketsApi, notificationsApi } from '../../api';
import { Activity, Ticket, AppNotification } from '../../types';
import { NavView } from '../layout/Sidebar';
import { IconBell, IconActivities, IconTickets, IconCheckCircle, IconX } from '../icons/Icons';

interface NotificationItem {
  id: string;
  type: 'activity' | 'ticket' | 'system';
  title: string;
  description: string;
  time: string;
  unread: boolean;
  navView: NavView;
}

interface NotificationCenterProps {
  onNavigate?: (view: NavView) => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({ onNavigate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'activities' | 'tickets'>('all');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const [actRes, tickRes, notifRes] = await Promise.all([
        activitiesApi.list({ limit: 8 }).catch(() => ({ success: true, data: [] as Activity[] })),
        ticketsApi
          .list({ status: 'OPEN', limit: 5 })
          .catch(() => ({ success: true, data: [] as Ticket[] })),
        notificationsApi
          .list({ limit: 10 })
          .catch(() => ({ success: true, data: [] as AppNotification[] })),
      ]);

      const items: NotificationItem[] = [];

      if (notifRes.success && notifRes.data) {
        notifRes.data.forEach((n) => {
          items.push({
            id: n.id,
            type: 'system',
            title: n.title,
            description: n.body,
            time: new Date(n.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            unread: !n.isRead && !readIds.has(n.id),
            navView: 'dashboard',
          });
        });
      }

      if (actRes.success && actRes.data) {
        actRes.data.forEach((act) => {
          items.push({
            id: `act-${act.id}`,
            type: 'activity',
            title: act.summary || `${act.type} logged`,
            description: `Type: ${act.type} • Target: ${act.targetResourceType}`,
            time: new Date(act.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            unread: !readIds.has(`act-${act.id}`),
            navView: 'activities',
          });
        });
      }

      if (tickRes.success && tickRes.data) {
        tickRes.data.forEach((tick) => {
          items.push({
            id: `tick-${tick.id}`,
            type: 'ticket',
            title: `Open Ticket: ${tick.title}`,
            description: `Priority: ${tick.priority} • Status: ${tick.status}`,
            time: new Date(tick.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            unread: !readIds.has(`tick-${tick.id}`),
            navView: 'tickets',
          });
        });
      }

      setNotifications(items);
    } catch {
      // Gracefully handle notification load error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const markAllAsRead = () => {
    notificationsApi.markAllAsRead().catch(() => {});
    const allIds = new Set(notifications.map((n) => n.id));
    setReadIds(allIds);
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const markSingleAsRead = (id: string, view: NavView) => {
    if (!id.startsWith('act-') && !id.startsWith('tick-')) {
      notificationsApi.markAsRead(id).catch(() => {});
    }
    setReadIds((prev) => new Set([...prev, id]));
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
    setIsOpen(false);
    if (onNavigate) {
      onNavigate(view);
    }
  };

  const unreadCount = notifications.filter((n) => n.unread).length;
  const filteredItems = notifications.filter((item) => {
    if (filter === 'activities') return item.type === 'activity';
    if (filter === 'tickets') return item.type === 'ticket';
    return true;
  });

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        title="Notifications"
        style={{
          backgroundColor: isOpen ? '#e2e8f0' : '#f8fafc',
          border: '1px solid #cbd5e1',
          borderRadius: '8px',
          width: '38px',
          height: '38px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#334155',
          cursor: 'pointer',
          position: 'relative',
          transition: 'all 0.15s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = '#e2e8f0';
        }}
        onMouseLeave={(e) => {
          if (!isOpen) e.currentTarget.style.backgroundColor = '#f8fafc';
        }}
      >
        <IconBell size={18} color="#475569" />
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '-4px',
              right: '-4px',
              backgroundColor: '#ef4444',
              color: '#ffffff',
              fontSize: '0.625rem',
              fontWeight: 700,
              width: '18px',
              height: '18px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid #ffffff',
              boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
            }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            width: '360px',
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
            zIndex: 100,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '0.875rem 1rem',
              borderBottom: '1px solid #f1f5f9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8fafc',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#0f172a' }}>
                Notifications
              </span>
              {unreadCount > 0 && (
                <span
                  style={{
                    backgroundColor: '#dbeafe',
                    color: '#1d4ed8',
                    fontSize: '0.6875rem',
                    fontWeight: 700,
                    padding: '0.125rem 0.5rem',
                    borderRadius: '9999px',
                  }}
                >
                  {unreadCount} new
                </span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#2563eb',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: '0.25rem',
                  }}
                >
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <IconX size={16} />
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div
            style={{
              display: 'flex',
              padding: '0.5rem 1rem',
              gap: '0.5rem',
              borderBottom: '1px solid #f1f5f9',
              backgroundColor: '#ffffff',
            }}
          >
            {(['all', 'activities', 'tickets'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                style={{
                  background: filter === tab ? '#eff6ff' : 'transparent',
                  color: filter === tab ? '#2563eb' : '#64748b',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '0.25rem 0.625rem',
                  fontSize: '0.75rem',
                  fontWeight: filter === tab ? 600 : 500,
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Items List */}
          <div style={{ maxHeight: '340px', overflowY: 'auto' }}>
            {loading ? (
              <div
                style={{
                  padding: '2rem',
                  textAlign: 'center',
                  color: '#94a3b8',
                  fontSize: '0.8125rem',
                }}
              >
                Checking for recent updates...
              </div>
            ) : filteredItems.length === 0 ? (
              <div style={{ padding: '2.5rem 1rem', textAlign: 'center' }}>
                <IconCheckCircle size={28} color="#10b981" />
                <div
                  style={{
                    marginTop: '0.5rem',
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    color: '#334155',
                  }}
                >
                  All caught up!
                </div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.25rem' }}>
                  No unread notifications at this time.
                </div>
              </div>
            ) : (
              filteredItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => markSingleAsRead(item.id, item.navView)}
                  style={{
                    padding: '0.75rem 1rem',
                    borderBottom: '1px solid #f8fafc',
                    backgroundColor: item.unread ? '#f0fdf4' : '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.75rem',
                    transition: 'background-color 0.15s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = item.unread ? '#e0f2fe' : '#f8fafc';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = item.unread ? '#f0fdf4' : '#ffffff';
                  }}
                >
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '6px',
                      backgroundColor: item.type === 'ticket' ? '#fee2e2' : '#e0e7ff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '0.125rem',
                    }}
                  >
                    {item.type === 'ticket' ? (
                      <IconTickets size={14} color="#dc2626" />
                    ) : (
                      <IconActivities size={14} color="#4338ca" />
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '0.8125rem',
                        fontWeight: item.unread ? 600 : 500,
                        color: '#0f172a',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.title}
                    </div>
                    <div
                      style={{
                        fontSize: '0.75rem',
                        color: '#64748b',
                        marginTop: '0.125rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.description}
                    </div>
                  </div>
                  <span style={{ fontSize: '0.6875rem', color: '#94a3b8', flexShrink: 0 }}>
                    {item.time}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div
            style={{
              padding: '0.625rem 1rem',
              backgroundColor: '#f8fafc',
              borderTop: '1px solid #f1f5f9',
              textAlign: 'center',
            }}
          >
            <button
              onClick={() => {
                setIsOpen(false);
                if (onNavigate) onNavigate('activities');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#2563eb',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              View Full Activity Log &rarr;
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
