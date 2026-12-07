import React, { useState, useEffect, useCallback } from 'react';
import { documentsApi } from '../../api';
import { CRMDocument } from '../../types';
import { useAuth } from '../../context/AuthContext';
import {
  IconPlus,
  IconSearch,
  IconDocument,
  IconCheckCircle,
  IconAlertCircle,
} from '../../components/icons/Icons';
import { StatusBadge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';

export const DocumentsView: React.FC = () => {
  const { hasPermission } = useAuth();
  const [documents, setDocuments] = useState<CRMDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<CRMDocument | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);

  // Form states
  const [fileToUpload, setFileToUpload] = useState<File | null>(null);
  const [resourceType, setResourceType] = useState<'GENERAL' | 'LEAD' | 'DEAL' | 'TICKET'>(
    'GENERAL',
  );
  const [visibility, setVisibility] = useState<'PRIVATE' | 'TENANT'>('PRIVATE');

  const [shareUserId, setShareUserId] = useState('');

  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);

  const fetchDocuments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await documentsApi.list({
        isArchived: showArchived,
      });
      setDocuments(res.data || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to fetch documents');
    } finally {
      setLoading(false);
    }
  }, [showArchived]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileToUpload) return;

    try {
      setActionLoading(true);
      const formData = new FormData();
      formData.append('file', fileToUpload);
      formData.append('resourceType', resourceType);
      formData.append('visibility', visibility);

      await documentsApi.upload(formData);
      setActionMessage({ text: 'Document uploaded securely', type: 'success' });
      setIsUploadOpen(false);
      setFileToUpload(null);
      fetchDocuments();
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Upload failed',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoc || !shareUserId.trim()) return;

    try {
      setActionLoading(true);
      await documentsApi.share(selectedDoc.id, {
        sharedWith: [{ userId: shareUserId.trim(), permissions: ['READ'] }],
      });
      setActionMessage({ text: 'Document shared successfully', type: 'success' });
      setIsShareOpen(false);
      setShareUserId('');
      fetchDocuments();
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Share failed',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleArchive = async (doc: CRMDocument) => {
    if (!window.confirm(`Are you sure you want to archive "${doc.originalFilename}"?`)) return;

    try {
      setActionLoading(true);
      await documentsApi.archive(doc.id);
      setActionMessage({ text: 'Document archived', type: 'success' });
      fetchDocuments();
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Archive failed',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (doc: CRMDocument) => {
    if (
      !window.confirm(
        `Permanently delete document "${doc.originalFilename}"? This cannot be undone.`,
      )
    )
      return;

    try {
      setActionLoading(true);
      await documentsApi.delete(doc.id);
      setActionMessage({ text: 'Document deleted', type: 'success' });
      fetchDocuments();
    } catch (err: unknown) {
      setActionMessage({
        text: err instanceof Error ? err.message : 'Delete failed',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownload = (doc: CRMDocument) => {
    window.open(`/api/v1/documents/${doc.id}/download`, '_blank');
  };

  const filteredDocs = documents.filter((doc) =>
    doc.originalFilename.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
            Documents & Secure Storage
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#64748b', margin: '0.25rem 0 0 0' }}>
            Enterprise document management with tamper-evident checksums and tenant-isolated
            storage.
          </p>
        </div>

        {hasPermission('documents:write:owned') && (
          <button
            onClick={() => setIsUploadOpen(true)}
            style={{
              backgroundColor: '#2563eb',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              padding: '0.625rem 1rem',
              fontWeight: 600,
              fontSize: '0.875rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              cursor: 'pointer',
            }}
          >
            <IconPlus size={16} />
            Upload Document
          </button>
        )}
      </div>

      {/* Notifications */}
      {actionMessage && (
        <div
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            backgroundColor: actionMessage.type === 'success' ? '#f0fdf4' : '#fef2f2',
            border: `1px solid ${actionMessage.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
            color: actionMessage.type === 'success' ? '#166534' : '#991b1b',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.875rem',
          }}
        >
          {actionMessage.type === 'success' ? (
            <IconCheckCircle size={16} />
          ) : (
            <IconAlertCircle size={16} />
          )}
          <span>{actionMessage.text}</span>
          <button
            onClick={() => setActionMessage(null)}
            style={{
              marginLeft: 'auto',
              background: 'transparent',
              border: 'none',
              color: 'inherit',
              cursor: 'pointer',
              fontWeight: 700,
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: '#ffffff',
          padding: '1rem',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            padding: '0.5rem 0.75rem',
            width: '320px',
          }}
        >
          <IconSearch size={16} color="#94a3b8" />
          <input
            type="text"
            placeholder="Search documents by filename..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              border: 'none',
              background: 'transparent',
              outline: 'none',
              fontSize: '0.875rem',
              width: '100%',
              color: '#1e293b',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <label
            style={{
              fontSize: '0.875rem',
              color: '#475569',
              display: 'flex',
              alignItems: 'center',
              gap: '0.375rem',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
            />
            Show Archived
          </label>
        </div>
      </div>

      {/* Table Content */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
        }}
      >
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            Loading documents...
          </div>
        ) : error ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#ef4444' }}>{error}</div>
        ) : filteredDocs.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            <IconDocument size={40} color="#94a3b8" />
            <p style={{ marginTop: '0.5rem' }}>No documents found.</p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr
                style={{
                  borderBottom: '1px solid #e2e8f0',
                  backgroundColor: '#f8fafc',
                  color: '#475569',
                  fontSize: '0.75rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                <th style={{ padding: '0.75rem 1rem' }}>Filename</th>
                <th style={{ padding: '0.75rem 1rem' }}>Resource</th>
                <th style={{ padding: '0.75rem 1rem' }}>Size</th>
                <th style={{ padding: '0.75rem 1rem' }}>Visibility</th>
                <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                <th style={{ padding: '0.75rem 1rem' }}>Uploaded At</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDocs.map((doc) => (
                <tr
                  key={doc.id}
                  style={{
                    borderBottom: '1px solid #f1f5f9',
                    fontSize: '0.875rem',
                    color: '#334155',
                  }}
                >
                  <td style={{ padding: '0.75rem 1rem', fontWeight: 600, color: '#0f172a' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <IconDocument size={16} color="#3b82f6" />
                      <span>{doc.originalFilename}</span>
                    </div>
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}>{doc.resourceType}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>{formatBytes(doc.size)}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <StatusBadge status={doc.visibility} />
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <StatusBadge status={doc.status} />
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    {new Date(doc.createdAt).toLocaleDateString()}
                  </td>
                  <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        gap: '0.5rem',
                      }}
                    >
                      <button
                        onClick={() => handleDownload(doc)}
                        style={{
                          background: '#eff6ff',
                          color: '#2563eb',
                          border: '1px solid #bfdbfe',
                          padding: '0.25rem 0.5rem',
                          borderRadius: '4px',
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                          fontWeight: 500,
                        }}
                      >
                        Download
                      </button>

                      {hasPermission('documents:share') && !doc.isArchived && (
                        <button
                          onClick={() => {
                            setSelectedDoc(doc);
                            setIsShareOpen(true);
                          }}
                          style={{
                            background: '#f8fafc',
                            color: '#475569',
                            border: '1px solid #cbd5e1',
                            padding: '0.25rem 0.5rem',
                            borderRadius: '4px',
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                          }}
                        >
                          Share
                        </button>
                      )}

                      {!doc.isArchived && (
                        <button
                          onClick={() => handleArchive(doc)}
                          style={{
                            background: '#fffbeb',
                            color: '#b45309',
                            border: '1px solid #fde68a',
                            padding: '0.25rem 0.5rem',
                            borderRadius: '4px',
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                          }}
                        >
                          Archive
                        </button>
                      )}

                      {hasPermission('documents:delete') && (
                        <button
                          onClick={() => handleDelete(doc)}
                          style={{
                            background: '#fef2f2',
                            color: '#dc2626',
                            border: '1px solid #fecaca',
                            padding: '0.25rem 0.5rem',
                            borderRadius: '4px',
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                          }}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Upload Modal */}
      <Modal isOpen={isUploadOpen} onClose={() => setIsUploadOpen(false)} title="Upload Document">
        <form
          onSubmit={handleUpload}
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: 600,
                color: '#334155',
                marginBottom: '0.25rem',
              }}
            >
              Select File (PDF, PNG, JPG, CSV, DOCX, XLSX - Max 10MB)
            </label>
            <input
              type="file"
              required
              onChange={(e) => setFileToUpload(e.target.files?.[0] || null)}
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: 600,
                color: '#334155',
                marginBottom: '0.25rem',
              }}
            >
              Resource Type
            </label>
            <select
              value={resourceType}
              onChange={(e) =>
                setResourceType(e.target.value as 'GENERAL' | 'LEAD' | 'DEAL' | 'TICKET')
              }
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
              }}
            >
              <option value="GENERAL">General</option>
              <option value="LEAD">Lead</option>
              <option value="DEAL">Deal</option>
              <option value="TICKET">Ticket</option>
            </select>
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: 600,
                color: '#334155',
                marginBottom: '0.25rem',
              }}
            >
              Visibility Scope
            </label>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as 'PRIVATE' | 'TENANT')}
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
              }}
            >
              <option value="PRIVATE">Private (Only you & authorized roles)</option>
              <option value="TENANT">Tenant (Visible across active organization)</option>
            </select>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.5rem',
              marginTop: '1rem',
            }}
          >
            <button
              type="button"
              onClick={() => setIsUploadOpen(false)}
              style={{
                padding: '0.5rem 1rem',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                background: '#ffffff',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading || !fileToUpload}
              style={{
                padding: '0.5rem 1rem',
                border: 'none',
                borderRadius: '6px',
                background: '#2563eb',
                color: '#ffffff',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {actionLoading ? 'Uploading...' : 'Upload File'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Share Modal */}
      <Modal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        title={`Share "${selectedDoc?.originalFilename}"`}
      >
        <form
          onSubmit={handleShare}
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: 600,
                color: '#334155',
                marginBottom: '0.25rem',
              }}
            >
              Recipient User ID
            </label>
            <input
              type="text"
              required
              placeholder="e.g. 64b8a2..."
              value={shareUserId}
              onChange={(e) => setShareUserId(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
              }}
            />
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.5rem',
              marginTop: '1rem',
            }}
          >
            <button
              type="button"
              onClick={() => setIsShareOpen(false)}
              style={{
                padding: '0.5rem 1rem',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                background: '#ffffff',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              style={{
                padding: '0.5rem 1rem',
                border: 'none',
                borderRadius: '6px',
                background: '#2563eb',
                color: '#ffffff',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {actionLoading ? 'Sharing...' : 'Share Document'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
