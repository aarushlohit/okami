import React, { useState, useEffect, useRef } from 'react';
import { leadsApi, dealsApi, ticketsApi, documentsApi } from '../../api';
import { NavView } from '../layout/Sidebar';
import {
  IconSearch,
  IconLeads,
  IconDeals,
  IconTickets,
  IconDocument,
  IconArrowRight,
} from '../icons/Icons';

interface SearchResultItem {
  id: string;
  type: 'lead' | 'contact' | 'deal' | 'ticket' | 'document';
  title: string;
  subtitle: string;
  view: NavView;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: NavView) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
      setResults([]);
      setSelectedIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [leadsRes, dealsRes, ticketsRes, documentsRes] = await Promise.all([
          leadsApi.list({ search: query, limit: 5 }).catch(() => ({ success: true, data: [] })),
          dealsApi.list().catch(() => ({ success: true, data: [] })),
          ticketsApi.list({ search: query, limit: 5 }).catch(() => ({ success: true, data: [] })),
          documentsApi.list({ limit: 5 }).catch(() => ({ success: true, data: [] })),
        ]);

        const items: SearchResultItem[] = [];

        // Leads
        (leadsRes.data || []).forEach((lead) => {
          items.push({
            id: lead.id,
            type: 'lead',
            title: `${lead.firstName} ${lead.lastName}`,
            subtitle: `Lead • ${lead.companyName} (${lead.status})`,
            view: 'leads',
          });
        });

        // Deals
        (dealsRes.data || [])
          .filter((d) => d.title.toLowerCase().includes(query.toLowerCase()))
          .slice(0, 5)
          .forEach((deal) => {
            items.push({
              id: deal.id,
              type: 'deal',
              title: deal.title,
              subtitle: `Deal • $${(deal.amount || 0).toLocaleString()} • ${deal.stageId || deal.status}`,
              view: 'deals',
            });
          });

        // Tickets
        (ticketsRes.data || []).forEach((ticket) => {
          items.push({
            id: ticket.id,
            type: 'ticket',
            title: ticket.title,
            subtitle: `Ticket #${ticket.ticketNumber || ''} • ${ticket.priority} • ${ticket.status}`,
            view: 'tickets',
          });
        });

        // Documents
        (documentsRes.data || [])
          .filter((doc) => doc.originalFilename.toLowerCase().includes(query.toLowerCase()))
          .slice(0, 5)
          .forEach((doc) => {
            items.push({
              id: doc.id,
              type: 'document',
              title: doc.originalFilename,
              subtitle: `Document • ${(doc.size / 1024).toFixed(1)} KB`,
              view: 'documents',
            });
          });

        setResults(items);
        setSelectedIndex(0);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[selectedIndex]) {
        onNavigate(results[selectedIndex].view);
        onClose();
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '15vh',
        zIndex: 100,
      }}
      onClick={onClose}
    >
      <div
        className="bm-animate-fade"
        style={{
          width: '100%',
          maxWidth: '560px',
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
          border: '1px solid #e2e8f0',
        }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '1rem 1.25rem',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#ffffff',
          }}
        >
          <IconSearch size={20} color="#64748b" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search leads, deals, tickets, documents..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: '1rem',
              color: '#0f172a',
              backgroundColor: 'transparent',
            }}
          />
          <span
            style={{
              fontSize: '0.6875rem',
              padding: '0.15rem 0.4rem',
              backgroundColor: '#f1f5f9',
              borderRadius: '4px',
              color: '#64748b',
              fontWeight: 600,
            }}
          >
            ESC
          </span>
        </div>

        {/* Results Body */}
        <div style={{ maxHeight: '360px', overflowY: 'auto', padding: '0.5rem' }}>
          {loading && (
            <div
              style={{
                padding: '1.5rem',
                textAlign: 'center',
                color: '#64748b',
                fontSize: '0.875rem',
              }}
            >
              Searching workspace...
            </div>
          )}

          {!loading && query.trim() && results.length === 0 && (
            <div
              style={{
                padding: '2rem',
                textAlign: 'center',
                color: '#64748b',
                fontSize: '0.875rem',
              }}
            >
              No CRM records match "{query}"
            </div>
          )}

          {!loading && !query.trim() && (
            <div
              style={{
                padding: '1.5rem',
                textAlign: 'center',
                color: '#94a3b8',
                fontSize: '0.8125rem',
              }}
            >
              Type a name, deal title, or ticket number to search...
            </div>
          )}

          {results.map((item, index) => {
            const isSelected = index === selectedIndex;
            return (
              <div
                key={`${item.type}-${item.id}`}
                onClick={() => {
                  onNavigate(item.view);
                  onClose();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  backgroundColor: isSelected ? '#eff6ff' : 'transparent',
                  cursor: 'pointer',
                  transition: 'background 100ms ease',
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    backgroundColor: isSelected ? '#dbeafe' : '#f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {item.type === 'lead' && <IconLeads size={16} color="#2563eb" />}
                  {item.type === 'deal' && <IconDeals size={16} color="#059669" />}
                  {item.type === 'ticket' && <IconTickets size={16} color="#d97706" />}
                  {item.type === 'document' && <IconDocument size={16} color="#7c3aed" />}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a' }}>
                    {item.title}
                  </div>
                  <div
                    style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}
                    dangerouslySetInnerHTML={{ __html: item.subtitle }}
                  />
                </div>

                <IconArrowRight size={14} color={isSelected ? '#2563eb' : '#cbd5e1'} />
              </div>
            );
          })}
        </div>

        {/* Footer info */}
        <div
          style={{
            padding: '0.625rem 1.25rem',
            backgroundColor: '#f8fafc',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.75rem',
            color: '#64748b',
          }}
        >
          <span>Use &uarr; &darr; to navigate, Enter to open</span>
          <span>Global CRM Search</span>
        </div>
      </div>
    </div>
  );
};
