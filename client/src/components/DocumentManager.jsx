
import { useEffect, useRef, useState } from 'react';
import api from '../api';
import {
  UploadCloud,
  FileText,
  Eye,
  Download,
  Trash2,
  CheckCircle2,
  Clock3,
  XCircle,
  RefreshCw
} from 'lucide-react';

const DOCUMENT_TYPES = [
  {
    value: 'institution_id',
    label: 'Upload institution ID card',
    required: true
  },
  {
    value: 'government_id',
    label: 'Upload government ID card',
    required: true
  },
  {
    value: 'bonafide',
    label: 'Upload bonafide certificate from institution',
    required: true
  },
  {
    value: 'resume',
    label: 'Upload updated curriculum vitae (resume)',
    required: true
  },
  {
    value: 'noc',
    label: 'Upload No Objection Certificate (NOC)',
    required: false
  },
  {
    value: 'other',
    label: 'Upload other supporting certificate',
    required: false
  }
];

function Status({ status }) {
  const config = {
    pending: {
      label: 'Pending review',
      Icon: Clock3,
      color: '#b7791f',
      background: '#fff7df'
    },
    approved: {
      label: 'Approved',
      Icon: CheckCircle2,
      color: '#16834a',
      background: '#e8f8ef'
    },
    rejected: {
      label: 'Rejected',
      Icon: XCircle,
      color: '#c0392b',
      background: '#fff0ee'
    }
  };

  const item = config[status] || config.pending;
  const Icon = item.Icon;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '6px 10px',
        borderRadius: 20,
        fontSize: 12,
        fontWeight: 600,
        color: item.color,
        background: item.background
      }}
    >
      <Icon size={14} />
      {item.label}
    </span>
  );
}

export default function DocumentManager({
  mode = 'intern',
  userId = null
}) {
  const isAdmin = mode === 'admin';

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [reviewing, setReviewing] = useState('');

  const inputRefs = useRef({});

  const loadDocuments = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await api.get('/documents', {
        params: isAdmin && userId ? { userId } : {}
      });

      setDocuments(response.data.documents || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load documents.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, [userId, mode]);

  const findDocument = (type) =>
    documents.find((doc) => doc.documentType === type);

  const internGroups = isAdmin
    ? documents.reduce((groups, doc) => {
        const user = doc.uploadedBy || {};
        const intern = doc.intern || {};
        const key = intern._id || user._id || user.email || 'unknown';
        let group = groups.find((item) => item.key === key);

        if (!group) {
          group = {
            key,
            name: intern.fullName || user.name || 'Unknown intern',
            applicationCode: intern.applicationCode,
            userId: user._id,
            email: user.email,
            documents: []
          };
          groups.push(group);
        }

        group.documents.push(doc);
        return groups;
      }, [])
    : [];

  const handleUpload = async (event, type) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError('');
    setMessage('');

    const allowed = [
      'application/pdf',
      'image/jpeg',
      'image/png'
    ];

    if (!allowed.includes(file.type)) {
      setError('Only PDF, JPG and PNG files are allowed.');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Maximum file size is 5 MB.');
      event.target.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('documentType', type);
    formData.append('file', file);

    try {
      setUploading(type);

      await api.post('/documents', formData);

      setMessage('Document uploaded successfully.');
      await loadDocuments();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Document upload failed.'
      );
    } finally {
      setUploading('');
      event.target.value = '';
    }
  };

  const openFile = async (doc, download = false) => {
    try {
      const response = await api.get(
        `/documents/${doc._id}/file`,
        {
          params: download ? { download: 'true' } : {},
          responseType: 'blob'
        }
      );

      const blobUrl = URL.createObjectURL(response.data);

      if (download) {
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = doc.originalName;
        link.click();
      } else {
        window.open(blobUrl, '_blank', 'noopener,noreferrer');
      }

      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch {
      setError('Unable to open this document.');
    }
  };

  const deleteDocument = async (doc) => {
    if (!window.confirm(`Delete ${doc.originalName}?`)) return;

    try {
      await api.delete(`/documents/${doc._id}`);
      setMessage('Document deleted.');
      await loadDocuments();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to delete document.'
      );
    }
  };

  const reviewDocument = async (doc, status) => {
    let reviewComment = '';

    if (status === 'rejected') {
      reviewComment = window.prompt(
        'Enter the reason for rejection:'
      );

      if (!reviewComment?.trim()) return;
    }

    try {
      setReviewing(doc._id);

      await api.patch(`/documents/${doc._id}/review`, {
        status,
        reviewComment
      });

      setMessage(`Document ${status} successfully.`);
      await loadDocuments();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to update document status.'
      );
    } finally {
      setReviewing('');
    }
  };

  const cardStyle = {
    background: 'var(--card, #fff)',
    border: '1px solid var(--border, #e3e6ed)',
    borderRadius: 12,
    padding: 22,
    marginBottom: 14
  };

  if (loading) {
    return <p>Loading documents...</p>;
  }

  return (
    <section style={{ width: '100%' }}>
      <div style={{ marginBottom: 22 }}>
        <h2 style={{ margin: '0 0 6px' }}>
          {isAdmin ? 'Document verification' : 'Upload your documents'}
        </h2>

        <p style={{ color: '#778092', margin: 0 }}>
          {isAdmin
            ? 'Review intern documents and approve or reject them.'
            : 'Upload the required documents for your internship application.'}
        </p>
      </div>

      {error && (
        <div role="alert" style={{
          ...cardStyle,
          color: '#b42318',
          background: '#fff1f0'
        }}>
          {error}
        </div>
      )}

      {message && (
        <div role="status" style={{
          ...cardStyle,
          color: '#16834a',
          background: '#eaf8ef'
        }}>
          {message}
        </div>
      )}

      {isAdmin ? (
        internGroups.map((intern) => (
          <section key={intern.key} style={{ marginBottom: 28 }}>
            <header style={{ ...cardStyle, marginBottom: 12 }}>
              <h3 style={{ margin: '0 0 6px' }}>{intern.name}</h3>
              <p style={{ color: '#667085', margin: 0, fontSize: 13 }}>
                {intern.applicationCode
                  ? `Intern ID: ${intern.applicationCode}`
                  : `Intern account ID: ${intern.userId || 'Unavailable'}`}
                {intern.email ? ` · ${intern.email}` : ''}
              </p>
            </header>

            {intern.documents.map((doc) => {
              const type = DOCUMENT_TYPES.find(
                (item) => item.value === doc.documentType
              );

              return (
                <article key={doc._id} style={cardStyle}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    flexWrap: 'wrap'
                  }}>
                    <div>
                      <div style={{ fontWeight: 600, marginBottom: 8 }}>
                        {type?.label || doc.documentType}
                      </div>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        flexWrap: 'wrap',
                        color: '#667085',
                        fontSize: 13
                      }}>
                        <FileText size={16} />
                        <span>{doc.originalName}</span>
                        <span>
                          ({(doc.size / 1024 / 1024).toFixed(2)} MB)
                        </span>
                      </div>
                    </div>

                    <Status status={doc.status} />
                  </div>

                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    marginTop: 16,
                    flexWrap: 'wrap'
                  }}>
                    <button
                      type="button"
                      onClick={() => openFile(doc)}
                    >
                      <Eye size={15} /> Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => openFile(doc, true)}
                    >
                      <Download size={15} /> Download
                    </button>
                    <button
                      type="button"
                      disabled={reviewing === doc._id}
                      onClick={() => reviewDocument(doc, 'approved')}
                    >
                      <CheckCircle2 size={15} /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={reviewing === doc._id}
                      onClick={() => reviewDocument(doc, 'rejected')}
                    >
                      <XCircle size={15} /> Reject
                    </button>
                  </div>

                  {doc.status === 'rejected' && doc.reviewComment && (
                    <p style={{
                      marginTop: 14,
                      color: '#b42318',
                      fontSize: 13
                    }}>
                      Rejection reason: {doc.reviewComment}
                    </p>
                  )}
                </article>
              );
            })}
          </section>
        ))
      ) : DOCUMENT_TYPES.map((type) => {
        const doc = findDocument(type.value);

        const busy = uploading === type.value;

        return (
          <article key={type.value} style={cardStyle}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap'
            }}>
              <div>
                <div style={{ fontWeight: 600, marginBottom: 8 }}>
                  {type.label}
                  {type.required && (
                    <span style={{ color: '#dc3545' }}> *</span>
                  )}
                </div>

                {doc && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                    color: '#667085',
                    fontSize: 13
                  }}>
                    <FileText size={16} />
                    <span>{doc.originalName}</span>
                    <span>
                      ({(doc.size / 1024 / 1024).toFixed(2)} MB)
                    </span>
                  </div>
                )}
              </div>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap'
              }}>
                {doc && <Status status={doc.status} />}

                <input
                  ref={(el) => {
                    inputRefs.current[type.value] = el;
                  }}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  hidden
                  onChange={(event) =>
                    handleUpload(event, type.value)
                  }
                />

                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    inputRefs.current[type.value]?.click()
                  }
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    border: '1px solid #d0d5dd',
                    background: '#fff',
                    color: '#344054',
                    padding: '10px 14px',
                    borderRadius: 7,
                    cursor: 'pointer'
                  }}
                >
                  {busy
                    ? <RefreshCw size={16} />
                    : <UploadCloud size={16} />}
                  {busy
                    ? 'Uploading...'
                    : doc
                      ? 'Replace file'
                      : 'Add file'}
                </button>
              </div>
            </div>

            {doc && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                marginTop: 16,
                flexWrap: 'wrap'
              }}>
                <button
                  type="button"
                  onClick={() => openFile(doc)}
                >
                  <Eye size={15} /> Preview
                </button>

                <button
                  type="button"
                  onClick={() => openFile(doc, true)}
                >
                  <Download size={15} /> Download
                </button>

                {doc.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => deleteDocument(doc)}
                  >
                    <Trash2 size={15} /> Delete
                  </button>
                )}
              </div>
            )}

            {doc?.status === 'rejected' && doc.reviewComment && (
              <p style={{
                marginTop: 14,
                color: '#b42318',
                fontSize: 13
              }}>
                Rejection reason: {doc.reviewComment}
              </p>
            )}

          </article>
        );
      })}

      {!isAdmin && (
        <p style={{
          color: '#778092',
          fontSize: 13,
          marginTop: 16
        }}>
          Accepted formats: PDF, JPG and PNG. Maximum size: 5 MB per file.
          Documents marked with * are required.
        </p>
      )}

      {isAdmin && documents.length === 0 && (
        <p>No documents have been uploaded yet.</p>
      )}
    </section>
  );
}
