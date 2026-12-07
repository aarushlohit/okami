import React, { useState, useEffect, useCallback } from 'react';
import { companiesApi } from '../../api';
import { Company } from '../../types';
import {
  IconPlus,
  IconBuilding,
  IconCheckCircle,
  IconAlertCircle,
} from '../../components/icons/Icons';
import { StatusBadge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';

export const CompaniesView: React.FC = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tierFilter, setTierFilter] = useState<string>('ALL');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);

  const [form, setForm] = useState({
    name: '',
    domain: '',
    industry: 'Technology',
    annualRevenue: 10000000,
    tier: 'TIER_2',
  });

  const fetchCompanies = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await companiesApi.list({ tier: tierFilter, limit: 50 });
      if (res.success) {
        setCompanies(res.data);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to fetch companies');
    } finally {
      setLoading(false);
    }
  }, [tierFilter]);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setActionMessage(null);

    try {
      const res = await companiesApi.create({
        name: form.name,
        domain: form.domain || undefined,
        industry: form.industry || undefined,
        annualRevenue: Number(form.annualRevenue) || 0,
        tier: form.tier,
      });

      if (res.success) {
        setIsCreateOpen(false);
        setActionMessage({
          text: `Company record "${res.data.name}" processed successfully`,
          type: 'success',
        });
        setForm({
          name: '',
          domain: '',
          industry: 'Technology',
          annualRevenue: 10000000,
          tier: 'TIER_2',
        });
        await fetchCompanies();
      } else {
        setActionMessage({ text: res.error?.message || 'Failed to create company', type: 'error' });
      }
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Error creating company',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const formatCurrency = (val?: number) =>
    val
      ? new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          maximumFractionDigits: 0,
        }).format(val)
      : '—';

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
        {/* Tier Filter */}
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.8125rem', color: '#64748b', fontWeight: 600 }}>
            Filter Tier:
          </span>
          {['ALL', 'TIER_1', 'TIER_2', 'TIER_3'].map((t) => (
            <button
              key={t}
              onClick={() => setTierFilter(t)}
              style={{
                padding: '0.375rem 0.75rem',
                borderRadius: '9999px',
                border: '1px solid',
                borderColor: tierFilter === t ? '#2563eb' : '#e2e8f0',
                backgroundColor: tierFilter === t ? '#eff6ff' : '#ffffff',
                color: tierFilter === t ? '#1d4ed8' : '#64748b',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {t === 'ALL' ? 'All Accounts' : t.replace('_', ' ')}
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
          <span>Add Company</span>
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
            border: '1px solid #fecaca',
            marginBottom: '1rem',
          }}
        >
          {error}
        </div>
      )}

      {/* Companies Table */}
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
              <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Company Name</th>
              <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Domain</th>
              <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Industry</th>
              <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Annual Revenue</th>
              <th style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}>Tier Level</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                  Loading companies from database...
                </td>
              </tr>
            ) : companies.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                  No companies found for the selected tier in this organization.
                </td>
              </tr>
            ) : (
              companies.map((c) => (
                <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: '#0f172a' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <IconBuilding size={16} color="#64748b" />
                      <span>{c.name}</span>
                    </div>
                  </td>
                  <td style={{ padding: '1rem 1.25rem', color: '#2563eb' }}>
                    {c.domain ? <code>{c.domain}</code> : '—'}
                  </td>
                  <td style={{ padding: '1rem 1.25rem', color: '#475569' }}>{c.industry || '—'}</td>
                  <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: '#0f172a' }}>
                    {formatCurrency(c.annualRevenue)}
                  </td>
                  <td style={{ padding: '1rem 1.25rem' }}>
                    <StatusBadge status={c.tier} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal: Create Company */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Register Company Account"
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
              Company Legal Name *
            </label>
            <input
              required
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Cyberdyne Systems"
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
              Corporate Domain (Used for Deduplication)
            </label>
            <input
              type="text"
              value={form.domain}
              onChange={(e) => setForm({ ...form, domain: e.target.value })}
              placeholder="e.g. cyberdyne.local"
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
                Industry
              </label>
              <input
                type="text"
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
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
                Annual Revenue ($)
              </label>
              <input
                type="number"
                value={form.annualRevenue}
                onChange={(e) => setForm({ ...form, annualRevenue: Number(e.target.value) })}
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
              Account Tier
            </label>
            <select
              value={form.tier}
              onChange={(e) => setForm({ ...form, tier: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                boxSizing: 'border-box',
                backgroundColor: '#ffffff',
              }}
            >
              <option value="TIER_1">Tier 1 — Strategic Enterprise</option>
              <option value="TIER_2">Tier 2 — Mid-Market Commercial</option>
              <option value="TIER_3">Tier 3 — Growth / SMB</option>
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
              {actionLoading ? 'Saving...' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
