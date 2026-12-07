import React, { useState } from 'react';
import { aiApi, AiQueryResult } from '../../api';
import {
  IconBot,
  IconArrowRight,
  IconCheck,
  IconShield,
  IconX,
} from '../../components/icons/Icons';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  tool?: string | null;
  data?: unknown;
  pendingConfirmation?: {
    token: string;
    description: string;
    action: string;
    payload: Record<string, unknown>;
  };
  confirmed?: boolean;
  confirmedResult?: unknown;
  timestamp: string;
}

export const AiAssistantView: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Hello! I am your BlueMoon CRM AI Assistant. I can help summarize pipeline revenue, search leads and contacts, review deals, list support tickets, and stage tasks for your approval.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirmingToken, setConfirmingToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const quickPrompts = [
    'Summarize our deal pipeline',
    'Show qualified leads',
    'List open support tickets',
    'Find contacts',
  ];

  const handleSend = async (promptToSend?: string) => {
    const prompt = (promptToSend || inputPrompt).trim();
    if (!prompt || loading) return;

    setError(null);
    setInputPrompt('');

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: prompt,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      const res = await aiApi.query({ prompt });
      if (res.success && res.data) {
        const queryData: AiQueryResult = res.data;
        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}`,
          sender: 'assistant',
          text: queryData.response,
          tool: queryData.tool,
          data: queryData.data,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          pendingConfirmation:
            queryData.requiresConfirmation && queryData.confirmationToken
              ? {
                  token: queryData.confirmationToken,
                  description: queryData.description || 'Consequential CRM change',
                  action: queryData.tool || 'mutation',
                  payload: queryData.payload || {},
                }
              : undefined,
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } else {
        setError(res.error?.message || 'Failed to process AI query');
      }
    } catch (err: unknown) {
      const e = err as Error;
      setError(
        e.message || 'An unexpected error occurred while communicating with the AI Assistant',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAction = async (msgId: string, token: string) => {
    setConfirmingToken(token);
    setError(null);

    try {
      const res = await aiApi.confirm({ confirmationToken: token });
      if (res.success && res.data) {
        setMessages((prev) =>
          prev.map((msg) => {
            if (msg.id === msgId) {
              return {
                ...msg,
                confirmed: true,
                confirmedResult: res.data.result,
              };
            }
            return msg;
          }),
        );
      } else {
        setError(res.error?.message || 'Action confirmation failed');
      }
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || 'Failed to confirm action');
    } finally {
      setConfirmingToken(null);
    }
  };

  return (
    <div
      style={{
        padding: '2rem',
        maxWidth: '1100px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 80px)',
      }}
    >
      <div
        style={{
          marginBottom: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: '1.5rem',
              fontWeight: 700,
              color: '#0f172a',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <IconBot size={24} color="#2563eb" />
            AI CRM Assistant
          </h1>
          <p style={{ margin: '0.25rem 0 0 0', color: '#64748b', fontSize: '0.875rem' }}>
            Multi-tenant AI tool caller with zero-trust RBAC and explicit mutation confirmations.
          </p>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            backgroundColor: '#f1f5f9',
            padding: '0.375rem 0.75rem',
            borderRadius: '6px',
            fontSize: '0.75rem',
            color: '#475569',
          }}
        >
          <IconShield size={14} color="#16a34a" />
          <span>Tenant Isolated & Immutable Audit</span>
        </div>
      </div>

      {error && (
        <div
          style={{
            marginBottom: '1rem',
            padding: '0.75rem 1rem',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '6px',
            color: '#dc2626',
            fontSize: '0.875rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626' }}
          >
            <IconX size={16} />
          </button>
        </div>
      )}

      {/* Message Chat Container */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '8px',
          padding: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: msg.sender === 'user' ? 'flex-end' : 'flex-start',
            }}
          >
            <div
              style={{
                maxWidth: '75%',
                backgroundColor: msg.sender === 'user' ? '#2563eb' : '#f8fafc',
                color: msg.sender === 'user' ? '#ffffff' : '#1e293b',
                padding: '0.875rem 1.125rem',
                borderRadius: msg.sender === 'user' ? '12px 12px 0 12px' : '12px 12px 12px 0',
                border: msg.sender === 'user' ? 'none' : '1px solid #e2e8f0',
                fontSize: '0.875rem',
                lineHeight: 1.5,
                whiteSpace: 'pre-line',
              }}
            >
              {msg.text}

              {/* Action Confirmation Card */}
              {msg.pendingConfirmation && (
                <div
                  style={{
                    marginTop: '0.75rem',
                    padding: '0.75rem',
                    backgroundColor: msg.confirmed ? '#f0fdf4' : '#fffbeb',
                    border: `1px solid ${msg.confirmed ? '#bbf7d0' : '#fde68a'}`,
                    borderRadius: '6px',
                    color: msg.confirmed ? '#166534' : '#92400e',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '0.8125rem', marginBottom: '0.25rem' }}>
                    {msg.confirmed ? 'Action Confirmed & Executed' : 'Confirmation Required'}
                  </div>
                  <div style={{ fontSize: '0.75rem', marginBottom: '0.5rem' }}>
                    {msg.pendingConfirmation.description}
                  </div>

                  {!msg.confirmed ? (
                    <button
                      onClick={() => handleConfirmAction(msg.id, msg.pendingConfirmation!.token)}
                      disabled={confirmingToken === msg.pendingConfirmation.token}
                      style={{
                        padding: '0.375rem 0.75rem',
                        backgroundColor: '#d97706',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '4px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.375rem',
                      }}
                    >
                      <IconCheck size={14} />
                      {confirmingToken === msg.pendingConfirmation.token
                        ? 'Executing...'
                        : 'Confirm & Execute'}
                    </button>
                  ) : (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.375rem',
                        fontSize: '0.75rem',
                        color: '#16a34a',
                        fontWeight: 600,
                      }}
                    >
                      <IconCheck size={14} />
                      Saved in CRM database
                    </div>
                  )}
                </div>
              )}
            </div>
            <span
              style={{
                fontSize: '0.6875rem',
                color: '#94a3b8',
                marginTop: '0.25rem',
                padding: '0 0.25rem',
              }}
            >
              {msg.timestamp}
            </span>
          </div>
        ))}
        {loading && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: '#64748b',
              fontSize: '0.8125rem',
            }}
          >
            <IconBot size={16} color="#2563eb" />
            <span>AI Assistant is analyzing CRM data...</span>
          </div>
        )}
      </div>

      {/* Suggested Prompts */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', margin: '0.75rem 0' }}>
        {quickPrompts.map((q) => (
          <button
            key={q}
            onClick={() => handleSend(q)}
            disabled={loading}
            style={{
              padding: '0.375rem 0.75rem',
              backgroundColor: '#f1f5f9',
              border: '1px solid #e2e8f0',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              color: '#475569',
              cursor: 'pointer',
              transition: 'background-color 0.2s',
            }}
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Field */}
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <input
          type="text"
          value={inputPrompt}
          onChange={(e) => setInputPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSend();
          }}
          placeholder="Ask a question about leads, deals, tickets, or request a task..."
          disabled={loading}
          style={{
            flex: 1,
            padding: '0.75rem 1rem',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            fontSize: '0.875rem',
            outline: 'none',
          }}
        />
        <button
          onClick={() => handleSend()}
          disabled={loading || !inputPrompt.trim()}
          style={{
            padding: '0.75rem 1.25rem',
            backgroundColor: '#2563eb',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            fontSize: '0.875rem',
            fontWeight: 600,
            cursor: loading || !inputPrompt.trim() ? 'not-allowed' : 'pointer',
            opacity: loading || !inputPrompt.trim() ? 0.6 : 1,
            display: 'flex',
            alignItems: 'center',
            gap: '0.375rem',
          }}
        >
          <span>Send</span>
          <IconArrowRight size={16} />
        </button>
      </div>
    </div>
  );
};
