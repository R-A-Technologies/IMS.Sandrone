import React from 'react';
import api from '../api';
import {
  ArrowDownToLine,
  BadgeCheck,
  Building2,
  CalendarDays,
  FlipHorizontal2,
  ShieldCheck,
  Sparkles,
  UserRound,
  QrCode,
  AlertCircle,
  Fingerprint,
  GraduationCap,
  Clock3,
  ExternalLink,
} from 'lucide-react';
import '../styles/identity-card.css';
import { QRCodeSVG } from 'qrcode.react';
import { toPng } from 'html-to-image';

const formatDate = (date) => {
  if (!date) return 'Not assigned';

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return 'Not assigned';

  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getInitials = (name = 'Candidate') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

const statusLabels = {
  active: 'ACTIVE INTERN',
  approved: 'APPROVED INTERN',
  completed: 'PROGRAM COMPLETED',
  pending: 'APPLICATION PENDING',
  rejected: 'APPLICATION REJECTED',
};

export default function IdentityCard({ user }) {
  const [intern, setIntern] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [side, setSide] = React.useState('front');
  const [theme, setTheme] = React.useState('midnight');
  const [photoError, setPhotoError] = React.useState(false);
  const [downloading, setDownloading] = React.useState(false);
  const cardStageRef = React.useRef(null);

  React.useEffect(() => {
    let mounted = true;

    const loadIntern = async () => {
      try {
        const { data } = await api.get('/interns');
        const records = Array.isArray(data) ? data : [data];
        const currentUserId = String(user?._id || user?.id || '');

        const record = records.find((item) => {
          const linkedUser = item.user?._id || item.user || item.userId;
          return currentUserId && String(linkedUser) === currentUserId;
        }) || (records.length === 1 ? records[0] : null);

        if (!record) {
          throw new Error('Your internship profile could not be found.');
        }

        if (mounted) setIntern(record);
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message ||
              err.message ||
              'Unable to load your profile.'
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadIntern();
    return () => {
      mounted = false;
    };
  }, [user?._id, user?.id]);

  const publicId =
    intern?.publicProfile?.shortId ||
    intern?.shortId ||
    intern?.publicProfile?.publicId ||
    intern?.publicId ||
    '';

  const publicProfileBase =
    import.meta.env.VITE_PUBLIC_PROFILE_URL ||
    `${window.location.origin}/public`;

  const profileUrl = publicId
    ? `${publicProfileBase.replace(/\/+$/, '')}/${encodeURIComponent(publicId)}`
    : '';

  const status = String(intern?.status || 'pending').toLowerCase();
  const statusLabel = statusLabels[status] || status.toUpperCase();
  const photoUrl = intern?.profilePhotoUrl || intern?.profilePhoto;
  const validThrough = formatDate(intern?.endDate);
  const issuedDate = formatDate(intern?.createdAt);

  const downloadCard = async () => {
    const node = cardStageRef.current?.querySelector(
      side === 'front' ? '.id-card-front' : '.id-card-back'
    );

    if (!node || downloading) return;

    setDownloading(true);
    try {
      const dataUrl = await toPng(node, {
        pixelRatio: 3,
        backgroundColor: '#0b1428',
        cacheBust: true,
        skipFonts: false,
      });

      const link = document.createElement('a');
      link.download = `saandrone-digital-id-${intern.applicationCode || publicId || 'profile'}-${side}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Digital ID download failed:', err);
      window.print();
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="identity-state identity-loading">
        <span className="identity-loader" />
        <div>
          <b>Preparing your digital identity</b>
          <p>Loading your verified profile details...</p>
        </div>
      </div>
    );
  }

  if (error || !intern) {
    return (
      <div className="identity-state identity-alert" role="alert">
        <AlertCircle size={22} />
        <div>
          <b>Digital identity unavailable</b>
          <p>{error || 'Intern profile not found.'}</p>
        </div>
      </div>
    );
  }

  return (
    <main className="identity-page">
      <header className="identity-heading">
        <div>
          <div className="identity-kicker">
            <Sparkles size={14} />
            SAANDRONE · DIGITAL CREDENTIAL
          </div>
          <h1>Your digital identity</h1>
          <p>A secure, shareable view of your internship identity and approved profile.</p>
        </div>

        <button
          type="button"
          className="identity-download"
          onClick={downloadCard}
          disabled={downloading}
        >
          <ArrowDownToLine size={17} />
          {downloading ? 'Preparing...' : `Download ${side === 'front' ? 'profile' : 'verification'} PNG`}
        </button>
      </header>

      <div className="identity-layout">
        <section className="identity-preview-panel">
          <div className="identity-preview-top">
            <div>
              <span className="identity-overline">LIVE DIGITAL PASS</span>
              <h2>Professional identity</h2>
            </div>
            <span className="identity-live"><i /> LIVE PREVIEW</span>
          </div>

          <div ref={cardStageRef} className="id-stage">
            <div className={`saandrone-id-card theme-${theme}`}>
              {/* FRONT: digital profile screen */}
              <section
                className="id-card-face id-card-front"
                style={{ display: side === 'front' ? 'flex' : 'none' }}
                aria-label="Digital identity front"
              >
                <div className="id-orbit id-orbit-one" />
                <div className="id-orbit id-orbit-two" />

                <div className="id-card-topline">
                  <div className="id-brand-lockup">
                    <div className="id-brand-symbol">S</div>
                    <div>
                      <b>SAANDRONE</b>
                      <small>PEOPLE · LEARNING · GROWTH</small>
                    </div>
                  </div>
                  <span className="id-card-chip"><ShieldCheck size={13} /> VERIFIED PORTAL</span>
                </div>

                <div className="id-identity-label">
                  <Fingerprint size={15} />
                  <span>DIGITAL IDENTITY PROFILE</span>
                </div>

                <div className="id-profile-block">
                  <div className="id-photo-wrap">
                    {photoUrl && !photoError ? (
                      <img
                        src={photoUrl}
                        alt={`${intern.fullName || 'Candidate'} profile`}
                        onError={() => setPhotoError(true)}
                      />
                    ) : (
                      <div className="id-photo-fallback">
                        <UserRound size={37} />
                        <span>{getInitials(intern.fullName)}</span>
                      </div>
                    )}
                    <span className="id-photo-ring" />
                  </div>

                  <div className="id-person-info">
                    <span className="id-section-label">IDENTITY HOLDER</span>
                    <h3>{intern.fullName || 'Candidate'}</h3>
                    <p className="id-role">
                      {intern.course || 'Intern'}
                      {intern.department ? ` · ${intern.department}` : ''}
                    </p>
                    <span className={`id-status status-${status}`}>
                      <i /> {statusLabel}
                    </span>
                  </div>
                </div>

                <div className="id-data-grid">
                  <div className="id-data-item id-data-wide">
                    <span>PERMANENT ID</span>
                    <b>{publicId ? publicId.toUpperCase() : 'ISSUANCE PENDING'}</b>
                  </div>
                  <div className="id-data-item">
                    <span>INSTITUTION</span>
                    <b>{intern.college || 'Not provided'}</b>
                  </div>
                  <div className="id-data-item">
                    <span>VALID THROUGH</span>
                    <b>{validThrough}</b>
                  </div>
                </div>

                <div className="id-card-bottom">
                  <div>
                    <span className="id-bottom-caption">ISSUED BY</span>
                    <b>SAANDRONE INTERNSHIP PROGRAM</b>
                  </div>
                  <span className="id-card-seal"><BadgeCheck size={20} /></span>
                </div>
              </section>

              {/* BACK: verification screen */}
              <section
                className="id-card-face id-card-back"
                style={{ display: side === 'back' ? 'flex' : 'none' }}
                aria-label="Digital identity verification back"
              >
                <div className="id-back-topline">
                  <div className="id-brand-lockup">
                    <div className="id-brand-symbol">S</div>
                    <div>
                      <b>SAANDRONE</b>
                      <small>IDENTITY & VERIFICATION</small>
                    </div>
                  </div>
                  <span className="id-back-secure"><ShieldCheck size={14} /> SECURE</span>
                </div>

                <div className="id-back-title">
                  <span className="id-section-label">PUBLIC VERIFICATION</span>
                  <h3>One scan.<br />Verified identity.</h3>
                  <p>Share this digital credential to let others view the information approved for your public profile.</p>
                </div>

                <div className="id-verification-panel">
                  <div className="id-qr-box">
                    {profileUrl ? (
                      <QRCodeSVG
                        value={profileUrl}
                        size={168}
                        level="H"
                        includeMargin
                        bgColor="#ffffff"
                        fgColor="#071225"
                        style={{ width: '100%', height: '100%', display: 'block' }}
                      />
                    ) : (
                      <div className="id-qr-pending">
                        <QrCode size={40} />
                        <span>QR ACTIVATION<br />PENDING</span>
                      </div>
                    )}
                  </div>
                  <div className="id-verification-copy">
                    <b>{publicId ? 'PROFILE LINKED' : 'PROFILE NOT LINKED'}</b>
                    <span>{publicId ? publicId.toUpperCase() : 'Your permanent ID is awaiting issuance.'}</span>
                    {profileUrl && <small>Scan with a phone camera to open the public profile.</small>}
                  </div>
                </div>

                <div className="id-back-meta">
                  <div><span>PROGRAMME</span><b>INTERNSHIP</b></div>
                  <div><span>ISSUED</span><b>{issuedDate}</b></div>
                </div>

                <div className="id-back-footer">
                  <span>AUTHORISED DIGITAL CREDENTIAL</span>
                  <span>SAANDRONE</span>
                </div>
              </section>
            </div>
          </div>

          <div className="identity-card-controls">
            <button
              type="button"
              className="identity-control-btn"
              onClick={() => setSide((current) => current === 'front' ? 'back' : 'front')}
            >
              <FlipHorizontal2 size={16} />
              {side === 'front' ? 'Open verification side' : 'Back to identity profile'}
            </button>

            <div className="identity-dots" aria-label="Credential view">
              <button type="button" aria-label="Identity profile" aria-pressed={side === 'front'} className={side === 'front' ? 'active' : ''} onClick={() => setSide('front')} />
              <button type="button" aria-label="Verification details" aria-pressed={side === 'back'} className={side === 'back' ? 'active' : ''} onClick={() => setSide('back')} />
            </div>
          </div>

          <div className="identity-print-note">
            <Fingerprint size={15} />
            Digital profile pass · Optimised for screen viewing and sharing
          </div>
        </section>

        <aside className="identity-settings">
          <div className="identity-settings-card">
            <span className="identity-overline">PERSONALISE</span>
            <h3>Credential appearance</h3>
            <p>Choose the visual finish for your digital identity.</p>

            <div className="identity-theme-options">
              {[
                ['midnight', 'Midnight', 'Navy · electric blue · aqua'],
                ['royal', 'Royal', 'Deep indigo · violet · blue'],
                ['emerald', 'Emerald', 'Forest · teal · mint'],
              ].map(([value, label, description]) => (
                <button
                  type="button"
                  key={value}
                  className={`identity-theme-option ${theme === value ? 'selected' : ''}`}
                  onClick={() => setTheme(value)}
                  aria-pressed={theme === value}
                >
                  <span className={`theme-swatch swatch-${value}`} />
                  <span><b>{label}</b><small>{description}</small></span>
                  {theme === value && <BadgeCheck size={17} />}
                </button>
              ))}
            </div>
          </div>

          <div className="identity-settings-card identity-details-card">
            <span className="identity-overline">PROFILE SNAPSHOT</span>
            <h3>Identity details</h3>
            <div className="identity-detail-row">
              <span><UserRound size={15} /> Full name</span>
              <b>{intern.fullName || '—'}</b>
            </div>
            <div className="identity-detail-row">
              <span><Building2 size={15} /> Institution</span>
              <b>{intern.college || 'Not provided'}</b>
            </div>
            <div className="identity-detail-row">
              <span><GraduationCap size={15} /> Programme</span>
              <b>{intern.course || 'Not assigned'}</b>
            </div>
            <div className="identity-detail-row">
              <span><CalendarDays size={15} /> Internship period</span>
              <b>{formatDate(intern.startDate)} – {formatDate(intern.endDate)}</b>
            </div>
            <div className="identity-detail-row">
              <span><Clock3 size={15} /> Current status</span>
              <b className={`identity-status-text ${status}`}>{statusLabel}</b>
            </div>
            {profileUrl && (
              <a className="identity-profile-link" href={profileUrl} target="_blank" rel="noreferrer">
                Open public profile <ExternalLink size={14} />
              </a>
            )}
          </div>

          <div className="identity-notice">
            <ShieldCheck size={19} />
            <div>
              <b>Privacy comes first</b>
              <p>Your credential displays approved identity details only. Private reviews, internal comments, confidential documents and contact information are not included.</p>
            </div>
          </div>

          {!publicId && (
            <div className="identity-pending-note">
              <AlertCircle size={17} />
              <span>Your permanent public ID and QR verification will activate once your digital profile is issued.</span>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
