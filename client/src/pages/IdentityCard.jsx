
import React from 'react';
import api from '../api';
import {
  ArrowDownToLine,
  BadgeCheck,
  Building2,
  CalendarDays,
  CreditCard,
  FlipHorizontal2,
  ShieldCheck,
  Sparkles,
  UserRound,
  QrCode,
  AlertCircle
} from 'lucide-react';
import '../styles/identity-card.css';
import { QRCodeSVG } from 'qrcode.react';
import { toPng } from 'html-to-image';

const formatDate = (date) => {
  if (!date) return 'Not assigned';

  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const getInitials = (name = 'Candidate') =>
  name.split(' ').filter(Boolean).slice(0, 2)
    .map(word => word[0]).join('').toUpperCase();

export default function IdentityCard({ user }) {
  const [intern, setIntern] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [side, setSide] = React.useState('front');
  const [theme, setTheme] = React.useState('midnight');
  const [photoError, setPhotoError] = React.useState(false);
  const cardStageRef = React.useRef(null);

  React.useEffect(() => {
    let mounted = true;

    const loadIntern = async () => {
      try {
        const { data } = await api.get('/interns');
        const records = Array.isArray(data) ? data : [data];

        const currentUserId = String(user?._id || user?.id || '');

        const record = records.find(item => {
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
  }, [user]);

  const publicId =
    intern?.publicProfile?.shortId ||
    intern?.shortId || intern?.publicProfile?.publicId || intern?.publicId ||
    '';

  const publicProfileBase =
    import.meta.env.VITE_PUBLIC_PROFILE_URL ||
    `${window.location.origin}/public`;

  const profileUrl = publicId
    ? `${publicProfileBase.replace(/\/+$/, '')}/${encodeURIComponent(publicId)}`
    : '';

  const status = intern?.status || 'pending';

  const statusLabel = {
    active: 'ACTIVE INTERN',
    approved: 'APPROVED INTERN',
    completed: 'PROGRAM COMPLETED',
    pending: 'APPLICATION PENDING',
    rejected: 'APPLICATION REJECTED'
  }[status] || status.toUpperCase();

  const downloadCard = async () => {
    const node = cardStageRef.current?.querySelector(
      side === 'front' ? '.id-card-front' : '.id-card-back'
    );

    if (!node) return;

    try {
      const dataUrl = await toPng(node, {
        pixelRatio: 3,
        backgroundColor: '#101a31',
        cacheBust: true
      });

      const link = document.createElement('a');
      link.download = `saandrone-id-${intern.applicationCode || publicId || 'card'}-${side}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Card download failed:', err);
      window.print();
    }
  };

  if (loading) {
    return (
      <div className="identity-loading">
        <div className="identity-loader" />
        Preparing your professional ID...
      </div>
    );
  }

  if (error || !intern) {
    return (
      <div className="identity-alert">
        <AlertCircle size={22} />
        <div>
          <b>Identity card unavailable</b>
          <p>{error || 'Intern profile not found.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="identity-page">

      <header className="identity-heading">
        <div>
          <div className="identity-kicker">
            <Sparkles size={14} />
            DIGITAL IDENTITY
          </div>

          <h1>Professional ID Card</h1>

          <p>
            Your official digital identity for your professional journey.
          </p>
        </div>

        <button className="identity-download" onClick={downloadCard}>
          <ArrowDownToLine size={17} />
          Download {side === 'front' ? 'Front' : 'Back'} PNG
        </button>
      </header>

      <div className="identity-layout">

        <section className="identity-preview-panel">

          <div className="identity-preview-top">
            <div>
              <span className="identity-overline">LIVE PREVIEW</span>
              <h2>Saandrone Identity</h2>
            </div>

            <span className="identity-live">
              <i /> LIVE PREVIEW
            </span>
          </div>

          {/* CARD PREVIEW */}

          <div
            ref={cardStageRef}
            className="id-stage"
          >

            <div className={`saandrone-id-card theme-${theme}`}>

              {/* FRONT SIDE */}

              <div
                className="id-card-face id-card-front"
                style={{ display: side === 'front' ? 'flex' : 'none' }}
              >

                <div className="id-card-topline">
                  <div className="id-brand-lockup">
                    <div className="id-brand-symbol">S</div>
                    <div>
                      <b>SAANDRONE</b>
                      <small>INTERNSHIP PROGRAM</small>
                    </div>
                  </div>

                  <span className="id-card-chip">
                    <ShieldCheck size={13} />
                    OFFICIAL
                  </span>
                </div>

                <div className="id-front-main">

                  <div className="id-photo-wrap">
                    {(intern.profilePhotoUrl || intern.profilePhoto) && !photoError ? (
                      <img
                        src={intern.profilePhotoUrl || intern.profilePhoto}
                        alt="Candidate"
                        onError={() => setPhotoError(true)}
                      />
                    ) : (
                      <div className="id-photo-fallback">
                        <UserRound size={35} />
                        <span>{getInitials(intern.fullName)}</span>
                      </div>
                    )}
                  </div>

                  <div className="id-person-info">
                    <span className="id-section-label">
                      PROFESSIONAL IDENTITY
                    </span>

                    <h3>{intern.fullName}</h3>

                    <p className="id-role">
                      {intern.course || 'Intern'}
                      {intern.department && ` · ${intern.department}`}
                    </p>

                    <span className={`id-status status-${status}`}>
                      <i />
                      {statusLabel}
                    </span>
                  </div>

                </div>

                <div className="id-front-meta">
                  <div>
                    <small>IDENTITY NUMBER</small>
                    <b>
                      {publicId ? publicId.toUpperCase() : 'PENDING ISSUANCE'}
                    </b>
                  </div>

                  <div>
                    <small>VALID THROUGH</small>
                    <b>{formatDate(intern.endDate)}</b>
                  </div>
                </div>

                <div className="id-bottom-line">
                  <span>PEOPLE · LEARNING · GROWTH</span>
                  <span>NON-TRANSFERABLE</span>
                </div>

                <div className="id-card-glow" />

              </div>

              {/* BACK SIDE */}

              <div
                className="id-card-face id-card-back"
                style={{ display: side === 'back' ? 'flex' : 'none' }}
              >

                <div className="id-back-header">
                  <div className="id-brand-lockup">
                    <div className="id-brand-symbol">S</div>
                    <div>
                      <b>SAANDRONE</b>
                      <small>IDENTITY & VERIFICATION</small>
                    </div>
                  </div>

                  <BadgeCheck size={22} />
                </div>

                <div className="id-back-content">

                  <div className="id-qr-box">
                    {profileUrl ? (
                      <QRCodeSVG
                        value={profileUrl}
                        size={150}
                        level="H"
                        includeMargin
                        bgColor="#ffffff"
                        fgColor="#000000"
                        style={{
                          width: '100%',
                          height: '100%',
                          display: 'block'
                        }}
                      />
                    ) : (
                      <div className="id-qr-pending">
                        <QrCode size={42} />
                        <span>QR ACTIVATION<br />PENDING</span>
                      </div>
                    )}
                  </div>

                  <div className="id-back-copy">
                    <span className="id-section-label">
                      SCAN TO VERIFY
                    </span>

                    <h3>Digital Profile</h3>

                    <p>
                      Scan this code to view the holder's approved
                      professional identity and verified experience.
                    </p>

                    <b>
                      {publicId ? 'PROFILE LINKED' : 'PROFILE NOT YET LINKED'}
                    </b>
                  </div>

                </div>

                <div className="id-back-rules">
                  <p>
                    This card is issued for identification within
                    the internship program.
                  </p>
                  <p>
                    If found, please return it to the issuing organisation.
                  </p>
                </div>

                <div className="id-back-footer">
                  <span>AUTHORISED PROGRAMME ID</span>
                  <span>SAANDRONE</span>
                </div>

              </div>

            </div>
          </div>

          {/* CARD CONTROLS */}

          <div className="identity-card-controls">

            <button
              className="identity-control-btn"
              onClick={() => setSide(current =>
                current === 'front' ? 'back' : 'front'
              )}
            >
              <FlipHorizontal2 size={16} />
              {side === 'front' ? 'View back side' : 'View front side'}
            </button>

            <div className="identity-dots">
              <button
                aria-label="Front side"
                className={side === 'front' ? 'active' : ''}
                onClick={() => setSide('front')}
              />

              <button
                aria-label="Back side"
                className={side === 'back' ? 'active' : ''}
                onClick={() => setSide('back')}
              />
            </div>

          </div>

          <div className="identity-print-note">
            <CreditCard size={15} />
            Standard CR80 ID card · Landscape format
          </div>

        </section>

        {/* SETTINGS */}

        <aside className="identity-settings">

          <div className="identity-settings-card">
            <span className="identity-overline">PERSONALISE</span>
            <h3>Card appearance</h3>
            <p>Choose your preferred professional finish.</p>

            <div className="identity-theme-options">
              {[
                ['midnight', 'Midnight', 'Deep navy with blue accents'],
                ['royal', 'Royal', 'Indigo with violet accents'],
                ['emerald', 'Emerald', 'Deep green with mint accents']
              ].map(([value, label, description]) => (
                <button
                  key={value}
                  className={`identity-theme-option ${theme === value ? 'selected' : ''}`}
                  onClick={() => setTheme(value)}
                >
                  <span className={`theme-swatch swatch-${value}`} />

                  <span>
                    <b>{label}</b>
                    <small>{description}</small>
                  </span>

                  {theme === value && <BadgeCheck size={17} />}
                </button>
              ))}
            </div>
          </div>

          <div className="identity-settings-card identity-details-card">
            <span className="identity-overline">CARD INFORMATION</span>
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
              <span><CalendarDays size={15} /> Internship period</span>
              <b>
                {formatDate(intern.startDate)} – {formatDate(intern.endDate)}
              </b>
            </div>

            <div className="identity-detail-row">
              <span><ShieldCheck size={15} /> Current status</span>
              <b className={`identity-status-text ${status}`}>
                {statusLabel}
              </b>
            </div>
          </div>

          <div className="identity-notice">
            <ShieldCheck size={18} />
            <div>
              <b>Privacy comes first</b>
              <p>
                Your card only displays approved identity details.
                Internal reviews, comments, private documents and
                confidential contact information are not printed.
              </p>
            </div>
          </div>

          {!publicId && (
            <div className="identity-pending-note">
              <AlertCircle size={17} />
              <span>
                Your permanent public ID and QR code will activate
                once your digital profile is issued.
              </span>
            </div>
          )}

        </aside>
      </div>
    </div>
  );
}
