import React, { useCallback, useEffect, useState } from 'react';
import { triageApi } from '../../api';
import { AdminUserRow } from '../../types';
import { NavView, NavParams } from '../../nav';
import { C, cardStyle, btnGhost, btnPrimary } from './triageShared';

interface Props {
  onNavigate: (v: NavView, p?: NavParams) => void;
}

// Admin dashboard: every reporter with their strikes, and a manual unban.
export const AdminUsersView: React.FC<Props> = ({ onNavigate }) => {
  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [limit, setLimit] = useState(5);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    triageApi
      .adminUsers()
      .then((res) => {
        if (res.success && res.data) {
          setRows(res.data.users);
          setLimit(res.data.strikeLimit);
          setError(null);
        } else setError(res.error?.message || 'Could not load users.');
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const unban = async (u: AdminUserRow) => {
    if (!window.confirm(`Unban ${u.username}? Their strikes start again from 0. The -1 point penalties stay.`)) return;
    setBusy(u.id);
    setNotice(null);
    const res = await triageApi.unbanUser(u.id);
    setBusy(null);
    if (res.success) {
      setNotice(`${u.username} is unbanned and can sign in again.`);
      load();
    } else setError(res.error?.message || 'Could not unban.');
  };

  const toggleRole = async (u: AdminUserRow) => {
    const next = u.role === 'analyst' ? 'student' : 'analyst';
    const ask = next === 'analyst'
      ? `Make ${u.username} an analyst? They will be able to triage every report.`
      : `Make ${u.username} a reporter again?`;
    if (!window.confirm(ask)) return;
    setBusy(u.id);
    setNotice(null);
    const res = await triageApi.setRole(u.id, next);
    setBusy(null);
    if (res.success) {
      setNotice(`${u.username} is now ${next === 'analyst' ? 'an analyst' : 'a reporter'}.`);
      load();
    } else setError(res.error?.message || 'Could not change the role.');
  };

  const banned = rows.filter((r) => r.banned).length;
  const th: React.CSSProperties = { textAlign: 'left', padding: '0.6rem 0.9rem', fontSize: '0.75rem', color: C.muted, fontWeight: 700, borderBottom: `1px solid ${C.border}` };
  const td: React.CSSProperties = { padding: '0.7rem 0.9rem', fontSize: '0.9rem', borderBottom: `1px solid ${C.border}`, color: C.text };

  return (
    <div style={{ padding: '1.75rem', maxWidth: '960px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: C.text, margin: 0 }}>Users</h1>
          <p style={{ color: C.muted, fontSize: '0.9rem', margin: '0.4rem 0 0', maxWidth: '640px', lineHeight: 1.6 }}>
            Each out-of-scope report costs a reporter 1 point and counts as a strike. At {limit} strikes the account is banned. Only an admin can lift it, here.
          </p>
        </div>
        <button style={btnGhost} onClick={() => onNavigate('triage')}>Home</button>
      </div>

      {error && <div role="alert" style={{ color: '#c8102e', marginBottom: '1rem' }}>{error}</div>}
      {notice && <div role="status" style={{ ...cardStyle, marginBottom: '1rem', padding: '0.7rem 0.9rem', fontSize: '0.875rem' }}>{notice}</div>}
      {loading && <div style={{ color: C.muted }}>Loading…</div>}

      {!loading && (
        <section style={{ ...cardStyle, padding: 0, overflowX: 'auto' }}>
          <div style={{ padding: '0.8rem 0.9rem', fontSize: '0.85rem', color: C.muted }}>
            {rows.length} accounts, {banned} banned
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 760 }}>
            <thead>
              <tr>
                <th style={th}>Reporter</th>
                <th style={th}>Role</th>
                <th style={th}>Status</th>
                <th style={th}>Strikes</th>
                <th style={th}>Reports</th>
                <th style={th}>Points</th>
                <th style={th}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id} style={{ background: u.banned ? '#fdeef0' : undefined }}>
                  <td style={td}>
                    <strong>{u.username}</strong>
                    {u.name && <div style={{ fontSize: '0.78rem', color: C.muted }}>{u.name}</div>}
                  </td>
                  <td style={td}>{u.role === 'analyst' ? 'Analyst' : 'Reporter'}</td>
                  <td style={td}>
                    {u.banned ? (
                      <>
                        <strong style={{ color: '#c8102e' }}>Banned</strong>
                        {u.bannedAt && <div style={{ fontSize: '0.75rem', color: C.muted }}>{new Date(u.bannedAt).toLocaleString()}</div>}
                      </>
                    ) : (
                      'Active'
                    )}
                  </td>
                  <td style={td}>{u.strikes} / {limit}</td>
                  <td style={td}>{u.reports}</td>
                  <td style={td}>{u.points}</td>
                  <td style={{ ...td, textAlign: 'right' }}>
                    <button style={{ ...btnGhost, marginRight: u.banned ? '0.5rem' : 0 }} disabled={busy === u.id} onClick={() => toggleRole(u)}>
                      {u.role === 'analyst' ? 'Make reporter' : 'Make analyst'}
                    </button>
                    {u.banned && (
                      <button style={btnPrimary} disabled={busy === u.id} onClick={() => unban(u)}>
                        {busy === u.id ? 'Unbanning…' : 'Unban'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td style={{ ...td, color: C.muted }} colSpan={7}>No reporters yet.</td></tr>
              )}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
};
