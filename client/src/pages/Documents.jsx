
import React from 'react';
import api from '../api';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  Clock3,
  XCircle,
  Eye,
  RefreshCw,
  ShieldCheck,
  FileCheck2,
  GraduationCap,
  IdCard,
  Award,
  FolderOpen,
  FileBadge,
  Download,
  Trash2
} from 'lucide-react';

const documentTypes = [
  {
    value: 'institution_id',
    label: 'Institution ID Card',
    description: 'Upload your college or institution identity card.',
    required: true,
    Icon: GraduationCap
  },
  {
    value: 'government_id',
    label: 'Government ID Card',
    description: 'Upload a valid government-issued identity proof.',
    required: true,
    Icon: IdCard
  },
  {
    value: 'bonafide',
    label: 'Bonafide Certificate',
    description: 'Certificate issued by your educational institution.',
    required: true,
    Icon: Award
  },
  {
    value: 'resume',
    label: 'Updated Resume / CV',
    description: 'Upload your latest professional resume.',
    required: true,
    Icon: FileBadge
  },
  {
    value: 'noc',
    label: 'NOC Certificate',
    description: 'No Objection Certificate from your institution.',
    required: false,
    Icon: FileCheck2
  },
  {
    value: 'other',
    label: 'Other Certificates',
    description: 'Upload any additional supporting documents.',
    required: false,
    Icon: FolderOpen
  }
];

const statusInfo = {
  pending: {
    label: 'Pending review',
    Icon: Clock3,
    className: 'pending'
  },
  approved: {
    label: 'Approved',
    Icon: CheckCircle2,
    className: 'approved'
  },
  rejected: {
    label: 'Rejected',
    Icon: XCircle,
    className: 'rejected'
  }
};

export default function Documents() {
  const [documents, setDocuments] = React.useState([]);
  const [uploading, setUploading] = React.useState('');
  const [error, setError] = React.useState('');
  const [success, setSuccess] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [deleting, setDeleting] = React.useState('');

  const loadDocuments = async () => {
    try {
      const { data } = await api.get('/documents');
      setDocuments(data.documents || []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load documents.'
      );
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadDocuments();
  }, []);

  const getDocument = (type) =>
    documents.find(doc => doc.documentType === type);

  const uploadedRequired = documentTypes.filter(
    item => item.required && getDocument(item.value)
  ).length;

  const totalRequired = documentTypes.filter(
    item => item.required
  ).length;

  const completion = Math.round(
    (uploadedRequired / totalRequired) * 100
  );

  const uploadDocument = async (event, type) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError('');
    setSuccess('');

    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png'
    ];

    if (!allowedTypes.includes(file.type)) {
      setError('Only PDF, JPG and PNG files are accepted.');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File size must not exceed 5 MB.');
      event.target.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('documentType', type);
    formData.append('file', file);

    try {
      setUploading(type);

      await api.post('/documents', formData);

      setSuccess('Document uploaded successfully.');
      await loadDocuments();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Document upload failed.'
      );
    } finally {
      setUploading('');
      event.target.value = '';
    }
  };

  const previewDocument = async (doc, download = false) => {
    try {
      const response = await api.get(
        `/documents/${doc._id}/file`,
        {
          params: download ? { download: 'true' } : {},
          responseType: 'blob'
        }
      );

      const url = URL.createObjectURL(response.data);

      if (download) {
        const link = document.createElement('a');
        link.href = url;
        link.download = doc.originalName;
        document.body.appendChild(link);
        link.click();
        link.remove();
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }

      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      setError('Unable to open the document.');
    }
  };

  const deleteDocument = async (doc) => {
    if (!window.confirm(`Delete ${doc.originalName}?`)) return;

    setError('');
    setSuccess('');

    try {
      setDeleting(doc._id);
      await api.delete(`/documents/${doc._id}`);
      setDocuments(current =>
        current.filter(item => item._id !== doc._id)
      );
      setSuccess('Document deleted successfully.');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to delete document.'
      );
    } finally {
      setDeleting('');
    }
  };

  if (loading) {
    return (
      <div className="documents-loading">
        <RefreshCw size={24} className="documents-spin" />
        <p>Loading your documents...</p>
      </div>
    );
  }

  return (
    <div className="documents-page">

      {/* Page Header */}
      <div className="documents-header">
        <div>
          <span className="documents-eyebrow">
            INTERN PORTAL / DOCUMENTS
          </span>

          <h1>My Documents</h1>

          <p>
            Upload and manage your documents for internship verification.
          </p>
        </div>

        <div className="documents-secure">
          <ShieldCheck size={19} />
          <span>Secure document submission</span>
        </div>
      </div>

      {/* Progress Card */}
      <div className="documents-progress-card">
        <div className="documents-progress-info">
          <div className="documents-progress-icon">
            <FileCheck2 size={23} />
          </div>

          <div>
            <h3>Document submission progress</h3>
            <p>
              {uploadedRequired} of {totalRequired} required documents uploaded
            </p>
          </div>
        </div>

        <div className="documents-progress-value">
          <strong>{completion}%</strong>
          <span>Completed</span>
        </div>

        <div className="documents-progress-track">
          <div
            className="documents-progress-fill"
            style={{ width: `${completion}%` }}
          />
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="documents-alert documents-error">
          <XCircle size={18} />
          {error}
          <button onClick={() => setError('')} aria-label="Dismiss error">
            ×
          </button>
        </div>
      )}

      {success && (
        <div className="documents-alert documents-success">
          <CheckCircle2 size={18} />
          {success}
          <button onClick={() => setSuccess('')} aria-label="Dismiss message">
            ×
          </button>
        </div>
      )}

      {/* Section Heading */}
      <div className="documents-section-heading">
        <div>
          <h2>Required & Supporting Documents</h2>
          <p>Select a document card to upload your file.</p>
        </div>

        <span className="documents-file-limit">
          PDF, JPG, PNG · Max 5 MB
        </span>
      </div>

      {/* Three Column Grid */}
      <div className="documents-grid">
        {documentTypes.map(item => {
          const doc = getDocument(item.value);
          const status = doc
            ? statusInfo[doc.status] || statusInfo.pending
            : null;

          const StatusIcon = status?.Icon;
          const Icon = item.Icon;
          const isUploading = uploading === item.value;

          return (
            <article className="documents-card" key={item.value}>

              <div className="documents-card-top">
                <div className="documents-type-icon">
                  <Icon size={24} strokeWidth={1.8} />
                </div>

                <span className={
                  item.required
                    ? 'documents-required'
                    : 'documents-optional'
                }>
                  {item.required ? 'Required' : 'Optional'}
                </span>
              </div>

              <div className="documents-card-content">
                <h3>{item.label}</h3>
                <p>{item.description}</p>
              </div>

              {doc ? (
                <div className="documents-selected-file">
                  <div className="documents-file-icon">
                    <FileText size={20} />
                  </div>

                  <div className="documents-file-details">
                    <strong title={doc.originalName}>
                      {doc.originalName}
                    </strong>
                    <span>
                      {(doc.size / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </div>
                </div>
              ) : (
                <label className="documents-dropzone">
                  <UploadCloud size={24} />
                  <strong>Click to upload</strong>
                  <span>Choose PDF, JPG or PNG</span>

                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    hidden
                    disabled={!!uploading}
                    onChange={event =>
                      uploadDocument(event, item.value)
                    }
                  />
                </label>
              )}

              {doc && status && (
                <div className={`documents-status ${status.className}`}>
                  <StatusIcon size={15} />
                  {status.label}
                </div>
              )}

              {doc?.status === 'rejected' && doc.reviewComment && (
                <div className="documents-rejection">
                  <strong>Admin feedback</strong>
                  <p>{doc.reviewComment}</p>
                </div>
              )}

              <div className="documents-card-footer">
                {doc && (
                  <>
                    <button
                      type="button"
                      className="documents-action"
                      onClick={() => previewDocument(doc)}
                    >
                      <Eye size={16} />
                      Preview
                    </button>

                    <button
                      type="button"
                      className="documents-action"
                      onClick={() => previewDocument(doc, true)}
                    >
                      <Download size={16} />
                      Download
                    </button>

                    {doc.status !== 'approved' && (
                      <button
                        type="button"
                        className="documents-action"
                        disabled={deleting === doc._id}
                        onClick={() => deleteDocument(doc)}
                      >
                        {deleting === doc._id
                          ? <RefreshCw size={16} className="documents-spin" />
                          : <Trash2 size={16} />}
                        {deleting === doc._id ? 'Deleting...' : 'Delete'}
                      </button>
                    )}
                  </>
                )}

                <label className={`documents-upload-btn ${
                  isUploading ? 'is-uploading' : ''
                }`}>
                  {isUploading
                    ? <RefreshCw size={16} className="documents-spin" />
                    : <UploadCloud size={16} />}

                  {isUploading
                    ? 'Uploading...'
                    : doc
                      ? 'Replace'
                      : 'Add File'}

                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    hidden
                    disabled={!!uploading}
                    onChange={event =>
                      uploadDocument(event, item.value)
                    }
                  />
                </label>
              </div>

            </article>
          );
        })}
      </div>

      {/* Footer */}
      <div className="documents-bottom-note">
        <ShieldCheck size={18} />
        Your uploaded documents are securely stored and accessible only
        to authorized users.
      </div>
    </div>
  );
}
