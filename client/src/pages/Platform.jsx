
import React from 'react';
import { useParams, Link } from 'react-router-dom';

import {
  Bell,
  Send,
  Sun,
  Moon,
  Check,
  Users,
  Building2,
  ClipboardList,
  MessageCircle,
  Volume2,
  ShieldCheck,
  GraduationCap,
  BriefcaseBusiness,
  Code2,
  Star,
  CalendarDays,
  Award,
  Link as LinkIcon,
  CheckCircle2,
  LockKeyhole,
  LoaderCircle,
  Printer,
  Mic2,
  Sparkles,
  Trophy,
  RefreshCw,
  Eye,
  EyeOff
} from 'lucide-react';

import api from '../api';
import { PageHeader, Button, StatusBadge } from '../components/UI';

import '../styles/PublicProfile.css';


// ============================================================
// COMMON HELPERS
// ============================================================

const safeText = value =>
  typeof value === 'string' ? value.trim() : '';

const formatDate = value => {
  if (!value) return '';

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
};

const formatDateTime = value => {
  if (!value) return '';

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString('en-IN');
};

const getError = (error, fallback) =>
  error.response?.data?.message || fallback;


// ============================================================
// THEME TOGGLE
// ============================================================

export function ThemeToggle() {
  const [theme, setTheme] = React.useState(
    () => localStorage.getItem('saandrone_theme') || 'dark'
  );

  React.useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('saandrone_theme', theme);
  }, [theme]);

  return (
    <button
      className="icon-btn"
      title="Toggle theme"
      aria-label="Toggle theme"
      onClick={() =>
        setTheme(current =>
          current === 'dark' ? 'light' : 'dark'
        )
      }
    >
      {theme === 'dark'
        ? <Sun size={17} />
        : <Moon size={17} />}
    </button>
  );
}


// ============================================================
// NOTIFICATION CENTER
// ============================================================

export function NotificationCenter() {
  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState([]);
  const [unread, setUnread] = React.useState(0);
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const { data } = await api.get('/platform/notifications');

      setItems(data.items || []);
      setUnread(data.unread || 0);
    } catch (error) {
      console.error('Notification loading failed:', error);
    }
  }, []);

  React.useEffect(() => {
    load();

    const timer = setInterval(load, 30000);

    return () => clearInterval(timer);
  }, [load]);

  const read = async id => {
    try {
      await api.patch(`/platform/notifications/${id}/read`);
      load();
    } catch (error) {
      console.error('Unable to mark notification as read:', error);
    }
  };

  const readAll = async () => {
    try {
      setBusy(true);

      await api.patch('/platform/notifications/read-all');

      await load();
    } catch (error) {
      console.error(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="notification-wrap">

      <button
        className="icon-btn notification-trigger"
        onClick={() => setOpen(value => !value)}
        aria-label="Notifications"
      >
        <Bell size={18} />

        {unread > 0 && (
          <i>{unread > 99 ? '99+' : unread}</i>
        )}
      </button>

      {open && (
        <div className="notification-popover">

          <div className="notification-head">
            <b>Notifications</b>

            <button
              disabled={busy || unread === 0}
              onClick={readAll}
            >
              Mark all read
            </button>
          </div>

          <div className="notification-items">

            {items.map(notification => (
              <button
                className={`notification-item ${
                  notification.readAt ? 'is-read' : ''
                }`}
                key={notification._id}
                onClick={() => read(notification._id)}
              >
                <b>{notification.title}</b>

                <span>{notification.message}</span>

                <small>
                  {formatDateTime(notification.createdAt)}
                </small>
              </button>
            ))}

            {!items.length && (
              <p className="muted">
                No notifications yet.
              </p>
            )}

          </div>

          <small className="notification-expiry">
            Notifications are retained for 7 days.
            Historical records should be archived separately
            if they must remain available.
          </small>

        </div>
      )}

    </div>
  );
}


// ============================================================
// INTERN PROGRESS PAGE
// ============================================================

export function ProgressPage() {
  const [period, setPeriod] = React.useState('daily');
  const [summary, setSummary] = React.useState('');
  const [tasks, setTasks] = React.useState('');
  const [hours, setHours] = React.useState('');
  const [blockers, setBlockers] = React.useState('');

  const [rows, setRows] = React.useState([]);
  const [activity, setActivity] = React.useState([]);

  const [msg, setMsg] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const load = async () => {
    setLoading(true);

    try {
      const [progressRes, activityRes] = await Promise.all([
        api.get('/platform/progress'),
        api.get('/platform/activity')
      ]);

      setRows(
        Array.isArray(progressRes.data)
          ? progressRes.data
          : []
      );

      setActivity(
        Array.isArray(activityRes.data)
          ? activityRes.data
          : activityRes.data?.items || []
      );
    } catch (error) {
      console.error('Progress loading failed:', error);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    load();
  }, []);

  const submit = async event => {
    event.preventDefault();

    setSubmitting(true);
    setMsg('');

    try {
      await api.post('/platform/progress', {
        period,
        summary,
        tasks: tasks
          .split('\n')
          .map(item => item.trim())
          .filter(Boolean),
        hours: Number(hours) || 0,
        blockers
      });

      setSummary('');
      setTasks('');
      setHours('');
      setBlockers('');

      setMsg('Progress update submitted successfully.');

      await load();
    } catch (error) {
      setMsg(getError(error, 'Unable to submit update.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="INTERN JOURNAL"
        title="Progress updates"
        subtitle="Record your daily, weekly or monthly learning and delivery progress."
      />

      <div className="platform-grid">

        <section className="panel">
          <h3>Submit a progress update</h3>

          <form onSubmit={submit}>

            <label>Reporting period</label>

            <select
              value={period}
              onChange={event => setPeriod(event.target.value)}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>

            <label>What did you work on?</label>

            <textarea
              required
              value={summary}
              onChange={event => setSummary(event.target.value)}
              placeholder="Summarise your progress..."
            />

            <label>Tasks completed (one per line)</label>

            <textarea
              value={tasks}
              onChange={event => setTasks(event.target.value)}
              placeholder={'Task 1\nTask 2\nTask 3'}
            />

            <label>Hours spent</label>

            <input
              type="number"
              min="0"
              max="24"
              step="0.5"
              value={hours}
              onChange={event => setHours(event.target.value)}
            />

            <label>Blockers / support needed</label>

            <textarea
              value={blockers}
              onChange={event => setBlockers(event.target.value)}
            />

            <Button disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit update'}
            </Button>

            {msg && <p className="muted">{msg}</p>}

          </form>
        </section>

        <section className="panel">

          <div className="record-line">
            <h3>Progress history</h3>

            <button
              className="icon-btn"
              onClick={load}
              disabled={loading}
              title="Refresh"
            >
              <RefreshCw size={16} />
            </button>
          </div>

          {rows.map(row => (
            <article
              className="platform-record"
              key={row._id}
            >
              <div className="record-line">
                <b>{row.period} update</b>

                <small>
                  {formatDateTime(
                    row.submittedAt || row.createdAt
                  )}
                </small>
              </div>

              <p>{row.summary}</p>

              {row.tasks?.length > 0 && (
                <ul>
                  {row.tasks.map((task, index) => (
                    <li key={index}>{task}</li>
                  ))}
                </ul>
              )}

              {row.hours > 0 && (
                <small>{row.hours} hours recorded</small>
              )}

              {row.blockers && (
                <div className="mentor-feedback">
                  <b>Support needed</b>
                  <p>{row.blockers}</p>
                </div>
              )}

              {row.mentorFeedback && (
                <div className="mentor-feedback">
                  <b>Mentor feedback</b>
                  <p>{row.mentorFeedback}</p>
                </div>
              )}
            </article>
          ))}

          {!rows.length && (
            <p className="muted">
              {loading
                ? 'Loading progress...'
                : 'No progress updates submitted yet.'}
            </p>
          )}

          <h3>Application activity history</h3>

          {activity.map(item => (
            <div
              className="platform-record record-line"
              key={item._id}
            >
              <div>
                <b>
                  {(item.action || 'Activity').replaceAll('_', ' ')}
                </b>

                <small>{item.detail || ''}</small>
              </div>

              <small>
                {formatDateTime(item.createdAt)}
              </small>
            </div>
          ))}

          {!activity.length && (
            <p className="muted">
              No activity recorded yet.
            </p>
          )}

        </section>

      </div>
    </>
  );
}


// ============================================================
// ADMIN PLATFORM
// ============================================================

export function AdminPlatform() {
  const [interns, setInterns] = React.useState([]);
  const [mentors, setMentors] = React.useState([]);
  const [companies, setCompanies] = React.useState([]);
  const [requirements, setRequirements] = React.useState([]);
  const [institutions, setInstitutions] = React.useState([]);
  const [institutionName, setInstitutionName] = React.useState('');

  const [selected, setSelected] = React.useState([]);
  const [mentorMap, setMentorMap] = React.useState({});

  const [companyId, setCompanyId] = React.useState('');
  const [requirementId, setRequirementId] = React.useState('');
  const [stipend, setStipend] = React.useState('');

  const [industryFilter, setIndustryFilter] = React.useState('');

  const [mentorForm, setMentorForm] = React.useState({
    name: '',
    email: '',
    password: ''
  });

  const [notice, setNotice] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const load = async () => {
    setLoading(true);

    try {
      const [a, b, c, d, e] = await Promise.all([
        api.get('/interns'),
        api.get('/platform/mentors'),
        api.get('/platform/companies'),
        api.get('/platform/requirements'),
        api.get('/institutions/admin')
      ]);

      setInterns(a.data || []);
      setMentors(b.data || []);
      setCompanies(c.data || []);
      setRequirements(d.data || []);
      setInstitutions(e.data || []);
    } catch (error) {
      setNotice(getError(error, 'Unable to load administration data.'));
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    load();
  }, []);

  const approve = async (id, approval) => {
    try {
      await api.patch(
        `/platform/companies/${id}/approval`,
        { approval }
      );

      await load();
    } catch (error) {
      setNotice(getError(error, 'Company approval failed.'));
    }
  };

  const publish = async (id, status) => {
    try {
      await api.patch(
        `/platform/requirements/${id}/status`,
        { status }
      );

      await load();
    } catch (error) {
      setNotice(getError(error, 'Requirement update failed.'));
    }
  };

  const addInstitution = async event => {
    event.preventDefault();

    try {
      await api.post('/institutions', { name: institutionName });
      setInstitutionName('');
      setNotice('Institution added to the directory.');
      await load();
    } catch (error) {
      setNotice(getError(error, 'Unable to add institution.'));
    }
  };

  const updateInstitutionStatus = async (id, status) => {
    try {
      await api.patch(`/institutions/${id}`, { status });
      setNotice(status === 'listed' ? 'Institution listed.' : 'Institution unlisted.');
      await load();
    } catch (error) {
      setNotice(getError(error, 'Unable to update institution.'));
    }
  };

  const assignMentor = async id => {
    try {
      await api.patch(
        `/platform/interns/${id}/mentor`,
        { mentorId: mentorMap[id] }
      );

      setNotice('Mentor assignment updated.');
      await load();
    } catch (error) {
      setNotice(getError(error, 'Mentor assignment failed.'));
    }
  };

  const createMentor = async event => {
    event.preventDefault();

    try {
      await api.post('/platform/mentors', mentorForm);

      setMentorForm({
        name: '',
        email: '',
        password: ''
      });

      setNotice('Mentor account created.');

      await load();
    } catch (error) {
      setNotice(getError(error, 'Could not create mentor.'));
    }
  };

  const bulk = async () => {
    try {
      const { data } = await api.post(
        '/platform/assignments/bulk',
        {
          internIds: selected,
          companyId,
          requirementId,
          stipend: stipend === ''
            ? undefined
            : Number(stipend)
        }
      );

      setSelected([]);

      setNotice(
        `${data.assigned} intern allocation(s) saved.`
      );

      await load();
    } catch (error) {
      setNotice(getError(error, 'Allocation failed.'));
    }
  };

  const industries = [
    ...new Set(
      interns.map(item => item.industry).filter(Boolean)
    )
  ];

  const eligible = interns.filter(item =>
    ['approved', 'active'].includes(item.status) &&
    (!industryFilter || item.industry === industryFilter)
  );

  const approvedCompanies = companies.filter(
    company => company.approval === 'approved'
  );

  const publishedRequirements = requirements.filter(
    requirement =>
      requirement.status === 'published' &&
      (!companyId || requirement.company?._id === companyId)
  );

  return (
    <>
      <PageHeader
        eyebrow="ADMIN CONTROL"
        title="Allocation & company control"
        subtitle="Approve companies and requirements, create mentors, and allocate interns."
      />

      <div className="record-line">
        <span className="muted">
          {interns.length} interns · {companies.length} companies
        </span>

        <button
          className="icon-btn"
          onClick={load}
          disabled={loading}
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {/* COMPANY REGISTRATIONS */}

      <section className="panel">

        <h3>
          <Building2 size={18} /> Company registrations
        </h3>

        {companies.map(company => (
          <div
            className="platform-record record-line"
            key={company._id}
          >
            <div>
              <b>{company.name}</b>
              <small>
                {company.industry} · {company.user?.email}
              </small>
            </div>

            <div>
              <StatusBadge status={company.approval} />

              {company.approval === 'pending' && (
                <>
                  <Button
                    onClick={() => approve(company._id, 'approved')}
                  >
                    Approve
                  </Button>

                  <Button
                    variant="danger"
                    onClick={() => approve(company._id, 'rejected')}
                  >
                    Reject
                  </Button>
                </>
              )}
            </div>
          </div>
        ))}

        {!companies.length && (
          <p className="muted">No company registrations.</p>
        )}

      </section>

      {/* INSTITUTION DIRECTORY */}

      <section className="panel">
        <h3>
          <GraduationCap size={18} /> Institution directory
        </h3>

        <p className="muted">
          Listed institutions appear in intern registration. New entries submitted by applicants need admin review.
        </p>

        <form className="form-grid" onSubmit={addInstitution}>
          <div className="field">
            <label htmlFor="institution-name">Add an institution</label>
            <input
              id="institution-name"
              required
              maxLength={200}
              value={institutionName}
              onChange={event => setInstitutionName(event.target.value)}
              placeholder="College or university name"
            />
          </div>
          <div className="full">
            <Button type="submit">Add and list institution</Button>
          </div>
        </form>

        {institutions.map(institution => (
          <div className="platform-record record-line" key={institution._id}>
            <div>
              <b>{institution.name}</b>
            </div>

            <div>
              <StatusBadge status={institution.status} />
              <Button
                onClick={() => updateInstitutionStatus(
                  institution._id,
                  institution.status === 'listed' ? 'unlisted' : 'listed'
                )}
              >
                {institution.status === 'listed' ? 'Unlist' : 'List'}
              </Button>
              {institution.status === 'pending' && (
                <Button
                  variant="danger"
                  onClick={() => updateInstitutionStatus(institution._id, 'unlisted')}
                >
                  Dismiss
                </Button>
              )}
            </div>
          </div>
        ))}

        {!institutions.length && (
          <p className="muted">No institutions have been added yet.</p>
        )}
      </section>

      {/* REQUIREMENTS */}

      <section className="panel">

        <h3>
          <ClipboardList size={18} /> Company requirements
        </h3>

        {requirements.map(requirement => (
          <div
            className="platform-record record-line"
            key={requirement._id}
          >
            <div>
              <b>{requirement.title}</b>

              <small>
                {requirement.company?.name} ·
                {' '}{requirement.industry} ·
                {' '}₹{requirement.stipend}/month ·
                {' '}{requirement.duration}
              </small>
            </div>

            <div>
              <StatusBadge status={requirement.status} />

              {requirement.status === 'pending' && (
                <Button
                  onClick={() =>
                    publish(requirement._id, 'published')
                  }
                >
                  Publish
                </Button>
              )}
            </div>
          </div>
        ))}

        {!requirements.length && (
          <p className="muted">
            No company requirements submitted.
          </p>
        )}

      </section>

      {/* CREATE MENTOR */}

      <section className="panel">

        <h3>Create mentor account</h3>

        <form
          className="form-grid"
          onSubmit={createMentor}
        >
          {[
            ['name', 'Mentor name'],
            ['email', 'Mentor email'],
            ['password', 'Temporary password']
          ].map(([key, label]) => (
            <div key={key}>
              <label>{label}</label>

              <input
                required
                type={
                  key === 'password'
                    ? 'password'
                    : key === 'email'
                      ? 'email'
                      : 'text'
                }
                minLength={key === 'password' ? 10 : undefined}
                value={mentorForm[key]}
                onChange={event =>
                  setMentorForm({
                    ...mentorForm,
                    [key]: event.target.value
                  })
                }
              />
            </div>
          ))}

          <div className="full">
            <Button>Create mentor</Button>
          </div>
        </form>

      </section>

      {/* MENTOR ASSIGNMENT */}

      <section className="panel">

        <h3>Assign mentor to intern</h3>

        {interns.map(intern => (
          <div
            className="record-line mentor-assign"
            key={intern._id}
          >
            <div>
              <b>{intern.fullName}</b>

              <small>
                {intern.industry || 'Industry not selected'}
                {' · '}{intern.status}
              </small>
            </div>

            <select
              value={
                mentorMap[intern._id] ||
                intern.supervisor?._id ||
                ''
              }
              onChange={event =>
                setMentorMap({
                  ...mentorMap,
                  [intern._id]: event.target.value
                })
              }
            >
              <option value="">Choose mentor</option>

              {mentors.map(mentor => (
                <option
                  key={mentor._id}
                  value={mentor._id}
                >
                  {mentor.name}
                </option>
              ))}
            </select>

            <Button
              disabled={!mentorMap[intern._id]}
              onClick={() => assignMentor(intern._id)}
            >
              Save
            </Button>
          </div>
        ))}

      </section>

      {/* BULK ALLOCATION */}

      <section className="panel">

        <h3>Bulk company allocation</h3>

        <p className="muted">
          Only approved or active interns can be selected.
          The backend must validate industry compatibility.
        </p>

        <label>Filter interns by industry</label>

        <select
          value={industryFilter}
          onChange={event => {
            setIndustryFilter(event.target.value);
            setSelected([]);
          }}
        >
          <option value="">All industries</option>

          {industries.map(industry => (
            <option key={industry} value={industry}>
              {industry}
            </option>
          ))}
        </select>

        <div className="selection-list">

          {eligible.map(intern => (
            <label key={intern._id}>
              <input
                type="checkbox"
                checked={selected.includes(intern._id)}
                onChange={event =>
                  setSelected(current =>
                    event.target.checked
                      ? [...current, intern._id]
                      : current.filter(id => id !== intern._id)
                  )
                }
              />

              {intern.fullName} ·
              {' '}{intern.industry || 'Uncategorised'}
            </label>
          ))}

        </div>

        <div className="form-grid">

          <div>
            <label>Approved company</label>

            <select
              value={companyId}
              onChange={event => {
                setCompanyId(event.target.value);
                setRequirementId('');
              }}
            >
              <option value="">Select company</option>

              {approvedCompanies.map(company => (
                <option key={company._id} value={company._id}>
                  {company.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Published requirement</label>

            <select
              value={requirementId}
              onChange={event =>
                setRequirementId(event.target.value)
              }
            >
              <option value="">Select requirement</option>

              {publishedRequirements.map(requirement => (
                <option
                  key={requirement._id}
                  value={requirement._id}
                >
                  {requirement.title} · {requirement.industry}
                  {' '}· ₹{requirement.stipend}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Agreed stipend override (₹)</label>

            <input
              type="number"
              min="0"
              value={stipend}
              onChange={event => setStipend(event.target.value)}
              placeholder="Use requirement stipend"
            />
          </div>

        </div>

        <Button
          disabled={
            !selected.length ||
            !companyId ||
            !requirementId
          }
          onClick={bulk}
        >
          Assign {selected.length} selected interns
        </Button>

      </section>

      {notice && <p className="muted">{notice}</p>}

    </>
  );
}


// ============================================================
// COMPANY WORKSPACE
// ============================================================

export function CompanyWorkspace() {
  const [requirements, setRequirements] = React.useState([]);
  const [interns, setInterns] = React.useState([]);

  const [form, setForm] = React.useState({
    title: '',
    role: '',
    responsibilities: '',
    stipend: '',
    duration: '',
    industry: '',
    skills: '',
    openings: 1
  });

  const [message, setMessage] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  const load = async () => {
    try {
      const [requirementsRes, internsRes] = await Promise.all([
        api.get('/platform/requirements'),
        api.get('/platform/company/interns')
      ]);

      setRequirements(requirementsRes.data || []);
      setInterns(internsRes.data || []);
    } catch (error) {
      setMessage(getError(error, 'Unable to load company workspace.'));
    }
  };

  React.useEffect(() => {
    load();
  }, []);

  const submit = async event => {
    event.preventDefault();
    setSubmitting(true);

    try {
      await api.post('/platform/requirements', {
        ...form,
        stipend: Number(form.stipend),
        openings: Number(form.openings),
        skills: form.skills
          .split(',')
          .map(item => item.trim())
          .filter(Boolean)
      });

      setMessage('Requirement submitted for admin review.');

      setForm({
        title: '',
        role: '',
        responsibilities: '',
        stipend: '',
        duration: '',
        industry: '',
        skills: '',
        openings: 1
      });

      await load();
    } catch (error) {
      setMessage(
        getError(error, 'Unable to submit requirement.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="COMPANY PORTAL"
        title="Company workspace"
        subtitle="Submit roles and review only interns assigned to your company."
      />

      <div className="platform-grid">

        <section className="panel">

          <h3>Post an internship requirement</h3>

          <form onSubmit={submit}>

            {[
              ['title', 'Internship title'],
              ['role', 'Role'],
              ['industry', 'Industry'],
              ['duration', 'Duration'],
              ['stipend', 'Monthly stipend (₹)'],
              ['skills', 'Required skills (comma separated)']
            ].map(([key, label]) => (
              <React.Fragment key={key}>
                <label>{label}</label>

                <input
                  required
                  type={key === 'stipend' ? 'number' : 'text'}
                  value={form[key]}
                  onChange={event =>
                    setForm({
                      ...form,
                      [key]: event.target.value
                    })
                  }
                />
              </React.Fragment>
            ))}

            <label>Roles & responsibilities</label>

            <textarea
              required
              value={form.responsibilities}
              onChange={event =>
                setForm({
                  ...form,
                  responsibilities: event.target.value
                })
              }
            />

            <label>Number of openings</label>

            <input
              type="number"
              min="1"
              value={form.openings}
              onChange={event =>
                setForm({
                  ...form,
                  openings: event.target.value
                })
              }
            />

            <Button disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit for admin approval'}
            </Button>

            {message && <p className="muted">{message}</p>}

          </form>

        </section>

        <section className="panel">

          <h3>My requirements</h3>

          {requirements.map(requirement => (
            <article
              className="platform-record"
              key={requirement._id}
            >
              <div className="record-line">
                <b>{requirement.title}</b>
                <StatusBadge status={requirement.status} />
              </div>

              <p>
                {requirement.role} ·
                {' '}{requirement.industry} ·
                {' '}₹{requirement.stipend} ·
                {' '}{requirement.duration}
              </p>

              <small>
                {requirement.skills?.join(', ')}
              </small>
            </article>
          ))}

          {!requirements.length && (
            <p className="muted">
              No requirements submitted yet.
            </p>
          )}

        </section>

      </div>

      <section className="panel">

        <h3>Interns assigned by administrator</h3>

        {interns.map(intern => (
          <div
            className="platform-record record-line"
            key={intern._id}
          >
            <div>

              {intern.profilePhotoUrl && (
                <img
                  className="assigned-photo"
                  src={intern.profilePhotoUrl}
                  alt="Intern profile"
                />
              )}

              <b>{intern.fullName}</b>

              <small>
                {intern.industry} ·
                {' '}{intern.skills?.join(', ')}
              </small>

              {intern.publicProfile?.visibility === 'public' && (
                <Link
                  className="table-link"
                  to={`/public/${intern.publicProfile.publicId}`}
                >
                  Open public profile
                </Link>
              )}

            </div>

            <StatusBadge status={intern.status} />
          </div>
        ))}

        {!interns.length && (
          <p className="muted">
            No interns have been assigned to your company.
          </p>
        )}

      </section>
    </>
  );
}


// ============================================================
// MENTOR WORKSPACE
// ============================================================

export function MentorWorkspace() {
  const [progress, setProgress] = React.useState([]);
  const [feedback, setFeedback] = React.useState({});
  const [message, setMessage] = React.useState('');

  const load = async () => {
    try {
      const { data } = await api.get('/platform/progress');
      setProgress(Array.isArray(data) ? data : []);
    } catch (error) {
      setMessage(getError(error, 'Unable to load assigned progress.'));
    }
  };

  React.useEffect(() => {
    load();
  }, []);

  const save = async id => {
    try {
      await api.patch(
        `/platform/progress/${id}/feedback`,
        { feedback: feedback[id] || '' }
      );

      setMessage('Mentor feedback saved.');
      await load();
    } catch (error) {
      setMessage(getError(error, 'Unable to save feedback.'));
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="MENTOR DESK"
        title="Assigned intern progress"
        subtitle="Review updates from assigned interns and provide timestamped guidance."
      />

      {progress.map(item => (
        <section
          className="panel mentor-card"
          key={item._id}
        >

          <div className="record-line">

            <b>
              {item.intern?.fullName} · {item.period}
            </b>

            <div>
              <small>
                {formatDateTime(
                  item.submittedAt || item.createdAt
                )}
              </small>

              {item.intern?._id && (
                <Link
                  className="table-link"
                  to={`/mentor-chat/${item.intern._id}`}
                >
                  Open chat
                </Link>
              )}
            </div>

          </div>

          <p>{item.summary}</p>

          {item.tasks?.map((task, index) => (
            <li key={index}>{task}</li>
          ))}

          {item.blockers && (
            <div className="mentor-feedback">
              <b>Support needed</b>
              <p>{item.blockers}</p>
            </div>
          )}

          <label>Mentor feedback</label>

          <textarea
            value={
              feedback[item._id] ??
              item.mentorFeedback ??
              ''
            }
            onChange={event =>
              setFeedback({
                ...feedback,
                [item._id]: event.target.value
              })
            }
          />

          <Button onClick={() => save(item._id)}>
            Save feedback
          </Button>

        </section>
      ))}

      {!progress.length && (
        <p className="muted">
          No progress updates from assigned interns.
        </p>
      )}

      {message && <p className="muted">{message}</p>}
    </>
  );
}


// ============================================================
// MENTOR CHAT
// ============================================================

export function MentorChat() {
  const { internId } = useParams();

  const [messages, setMessages] = React.useState([]);
  const [body, setBody] = React.useState('');
  const [sending, setSending] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const { data } = await api.get(
        `/platform/chat/${internId}`
      );

      setMessages(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Chat loading failed:', error);
    }
  }, [internId]);

  React.useEffect(() => {
    load();

    const timer = setInterval(load, 12000);

    return () => clearInterval(timer);
  }, [load]);

  const send = async event => {
    event.preventDefault();

    if (!body.trim()) return;

    setSending(true);

    try {
      await api.post(
        `/platform/chat/${internId}`,
        { body: body.trim() }
      );

      setBody('');
      await load();
    } catch (error) {
      console.error('Message sending failed:', error);
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="panel chat-window">

      <h3>
        <MessageCircle size={18} />
        Mentor chat
      </h3>

      <div className="chat-messages">

        {messages.map(message => (
          <div
            className="chat-message"
            key={message._id}
          >
            <b>{message.sender?.name || 'User'}</b>

            <p>{message.body}</p>

            <small>
              {formatDateTime(message.createdAt)}
            </small>
          </div>
        ))}

        {!messages.length && (
          <p className="muted">
            No messages yet.
          </p>
        )}

      </div>

      <form
        onSubmit={send}
        className="chat-compose"
      >
        <input
          value={body}
          onChange={event => setBody(event.target.value)}
          placeholder="Write a message..."
        />

        <Button disabled={sending || !body.trim()}>
          <Send size={15} />
          {sending ? 'Sending...' : 'Send'}
        </Button>
      </form>

      <small className="muted">
        Messages are timestamped. The backend must enforce
        the configured retention policy.
      </small>

    </section>
  );
}


// ============================================================
// COMPANY REGISTRATION
// ============================================================

export function CompanyRegister() {
  const [form, setForm] = React.useState({
    name: '',
    email: '',
    password: '',
    companyName: '',
    industry: '',
    website: '',
    description: '',
    location: ''
  });

  const [message, setMessage] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  const submit = async event => {
    event.preventDefault();
    setSubmitting(true);

    try {
      const { data } = await api.post(
        '/platform/companies/register',
        form
      );

      setMessage(data.message);
    } catch (error) {
      setMessage(getError(error, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">

      <div className="auth-card wide-auth">

        <h1>Company registration</h1>

        <p className="muted">
          Register your organisation. Admin approval is required
          before posting internship roles.
        </p>

        <form
          onSubmit={submit}
          className="form-grid"
        >

          {Object.entries({
            name: 'Contact person',
            email: 'Work email',
            password: 'Password (10+ characters)',
            companyName: 'Company name',
            industry: 'Industry',
            website: 'Website',
            location: 'Location',
            description: 'Company description'
          }).map(([key, label]) => (
            <div className="field" key={key}>

              <label>{label}</label>

              {key === 'description' ? (
                <textarea
                  value={form[key]}
                  onChange={event =>
                    setForm({
                      ...form,
                      [key]: event.target.value
                    })
                  }
                />
              ) : (
                <input
                  required={!['website', 'location'].includes(key)}
                  minLength={key === 'password' ? 10 : undefined}
                  type={
                    key === 'email'
                      ? 'email'
                      : key === 'password'
                        ? 'password'
                        : 'text'
                  }
                  value={form[key]}
                  onChange={event =>
                    setForm({
                      ...form,
                      [key]: event.target.value
                    })
                  }
                />
              )}

            </div>
          ))}

          <div className="full">
            <Button disabled={submitting}>
              {submitting
                ? 'Submitting...'
                : 'Submit company registration'}
            </Button>
          </div>

        </form>

        {message && <p className="muted">{message}</p>}

      </div>

    </div>
  );
}


// ============================================================
// INTERN MEDIA AND PROFILE SETTINGS
// ============================================================

export function InternMediaProfile() {
  const [intro, setIntro] = React.useState('');
  const [industry, setIndustry] = React.useState('');
  const [skills, setSkills] = React.useState('');

  const [message, setMessage] = React.useState('');
  const [uploading, setUploading] = React.useState(false);

  const [privacy, setPrivacy] = React.useState({
    visibility: 'private',
    showEducation: true,
    showSkills: true,
    showExperience: true,
    showPortfolio: true,
    showProjects: true,
    showReviews: true,
    showVoiceIntro: true
  });

  React.useEffect(() => {
    let active = true;

    api.get('/profile/me')
      .then(({ data }) => {
        if (!active) return;

        const profile = data.profile || {};
        const intern = data.intern || {};

        setPrivacy(current => ({
          ...current,
          visibility: profile.visibility || 'private',
          showEducation: profile.showEducation ?? true,
          showSkills: profile.showSkills ?? true,
          showExperience: profile.showExperience ?? true,
          showPortfolio: profile.showPortfolio ?? true,
          showProjects: profile.showProjects ?? true,
          showReviews: profile.showReviews ?? true,
          showVoiceIntro: profile.showVoiceIntro ?? true
        }));

        setIntro(profile.summary || '');
        setIndustry(intern.industry || '');
        setSkills((intern.skills || []).join(', '));
      })
      .catch(error => {
        console.error('Profile settings loading failed:', error);
      });

    return () => {
      active = false;
    };
  }, []);

  const upload = async (file, kind) => {
    if (!file) return;

    const maxSize = 6 * 1024 * 1024;

    if (file.size > maxSize) {
      setMessage('File size must not exceed 6 MB.');
      return;
    }

    if (
      kind === 'photo' &&
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    ) {
      setMessage('Please upload a JPG, PNG or WEBP image.');
      return;
    }

    if (
      kind === 'voice' &&
      !file.type.startsWith('audio/')
    ) {
      setMessage('Please upload a valid audio file.');
      return;
    }

    const fd = new FormData();

    fd.append('kind', kind);
    fd.append('file', file);

    setUploading(true);

    try {
      await api.post('/media', fd);

      setMessage(
        kind === 'photo'
          ? 'Profile picture uploaded.'
          : 'Voice introduction uploaded.'
      );
    } catch (error) {
      setMessage(getError(error, 'Upload failed.'));
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    try {
      await api.patch('/platform/intern-profile', {
        industry,
        skills: skills
          .split(',')
          .map(item => item.trim())
          .filter(Boolean),
        summary: intro
      });

      await api.patch('/profile/me', privacy);

      setMessage('Profile details and privacy settings saved.');
    } catch (error) {
      setMessage(
        getError(error, 'Unable to save profile settings.')
      );
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="PROFILE SETTINGS"
        title="Professional profile"
        subtitle="Manage your professional identity, photograph, voice introduction and public visibility."
      />

      <section className="panel">

        <label>Industry</label>

        <input
          value={industry}
          onChange={event => setIndustry(event.target.value)}
          placeholder="e.g. Software Development"
        />

        <label>Skills (comma separated)</label>

        <input
          value={skills}
          onChange={event => setSkills(event.target.value)}
          placeholder="React, Node.js, MongoDB"
        />

        <label>Short self introduction</label>

        <textarea
          value={intro}
          onChange={event => setIntro(event.target.value)}
          placeholder="Introduce yourself professionally..."
        />

        <label>Profile picture (JPG / PNG / WEBP, max 6 MB)</label>

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={event =>
            upload(event.target.files?.[0], 'photo')
          }
        />

        <label>
          Voice introduction (MP3 / WAV / WEBM / M4A, max 6 MB)
        </label>

        <input
          type="file"
          accept="audio/*"
          onChange={event =>
            upload(event.target.files?.[0], 'voice')
          }
        />

        {uploading && (
          <p className="muted">Uploading media...</p>
        )}

        <h3>Public QR profile visibility</h3>

        <p className="muted">
          Only selected professional information will be displayed.
          Personal contact information and confidential records
          must never be included in the public profile API.
        </p>

        <div className="privacy-grid">

          <label>
            <input
              type="checkbox"
              checked={privacy.visibility === 'public'}
              onChange={event =>
                setPrivacy({
                  ...privacy,
                  visibility: event.target.checked
                    ? 'public'
                    : 'private'
                })
              }
            />

            Make my QR profile public
          </label>

          {Object.entries(privacy)
            .filter(([key]) => key !== 'visibility')
            .map(([key, value]) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={Boolean(value)}
                  onChange={event =>
                    setPrivacy({
                      ...privacy,
                      [key]: event.target.checked
                    })
                  }
                />

                {key.replace('show', 'Show ')}
              </label>
            ))}

        </div>

        <Button onClick={save} disabled={uploading}>
          Save profile details
        </Button>

        {message && <p className="muted">{message}</p>}

      </section>
    </>
  );
}


// ============================================================
// ADMIN SETTINGS
// ============================================================

export function AdminSettings() {
  const [smtp, setSmtp] = React.useState({
    host: '',
    port: 587,
    secure: false,
    username: '',
    password: '',
    fromName: 'Saandrone',
    fromEmail: '',
    enabled: false
  });

  const [users, setUsers] = React.useState([]);

  const [form, setForm] = React.useState({
    name: '',
    email: '',
    password: '',
    role: 'supervisor'
  });

  const [testTo, setTestTo] = React.useState('');
  const [message, setMessage] = React.useState('');

  const load = async () => {
    try {
      const [smtpRes, usersRes] = await Promise.all([
        api.get('/admin/smtp'),
        api.get('/admin/users')
      ]);

      setSmtp(current => ({
        ...current,
        ...smtpRes.data,
        password: ''
      }));

      setUsers(usersRes.data || []);
    } catch (error) {
      setMessage(getError(error, 'Unable to load settings.'));
    }
  };

  React.useEffect(() => {
    load();
  }, []);

  const save = async event => {
    event.preventDefault();

    try {
      const { data } = await api.put('/admin/smtp', smtp);

      setMessage(data.message);

      setSmtp(current => ({
        ...current,
        password: ''
      }));

      await load();
    } catch (error) {
      setMessage(
        getError(error, 'Could not save SMTP settings.')
      );
    }
  };

  const test = async () => {
    try {
      const { data } = await api.post(
        '/admin/smtp/test',
        { to: testTo }
      );

      setMessage(data.message);
    } catch (error) {
      setMessage(getError(error, 'SMTP test failed.'));
    }
  };

  const create = async event => {
    event.preventDefault();

    try {
      await api.post('/admin/users', form);

      setForm({
        name: '',
        email: '',
        password: '',
        role: 'supervisor'
      });

      setMessage('Application user created.');

      await load();
    } catch (error) {
      setMessage(getError(error, 'Could not create user.'));
    }
  };

  const toggle = async user => {
    try {
      await api.patch(
        `/admin/users/${user._id}`,
        { active: !user.active }
      );

      await load();
    } catch (error) {
      setMessage(getError(error, 'Could not update user.'));
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="ADMINISTRATION"
        title="System settings & user access"
        subtitle="Configure outgoing email and manage administrator and mentor accounts."
      />

      {/* SMTP SETTINGS */}

      <section className="panel">

        <h3>SMTP server configuration</h3>

        <p className="muted">
          Credentials must be encrypted on the backend.
          Use your provider's SMTP host, port and app password.
        </p>

        <form
          className="form-grid"
          onSubmit={save}
        >

          {[
            ['host', 'SMTP host', 'text'],
            ['port', 'SMTP port', 'number'],
            ['username', 'SMTP username', 'text'],
            ['password', 'SMTP password / app password', 'password'],
            ['fromName', 'Sender display name', 'text'],
            ['fromEmail', 'Sender email address', 'email']
          ].map(([key, label, type]) => (
            <div key={key}>
              <label>{label}</label>

              <input
                type={type}
                required={
                  ['host', 'port', 'fromEmail'].includes(key) &&
                  smtp.enabled
                }
                value={smtp[key] ?? ''}
                placeholder={
                  key === 'password' && smtp.passwordConfigured
                    ? 'Saved password (leave blank to keep current)'
                    : ''
                }
                onChange={event =>
                  setSmtp({
                    ...smtp,
                    [key]: type === 'number'
                      ? Number(event.target.value)
                      : event.target.value
                  })
                }
              />
            </div>
          ))}

          <div className="full">

            <label>
              <input
                type="checkbox"
                checked={smtp.secure}
                onChange={event =>
                  setSmtp({
                    ...smtp,
                    secure: event.target.checked
                  })
                }
              />

              Use secure TLS connection (usually port 465)
            </label>

            <label>
              <input
                type="checkbox"
                checked={smtp.enabled}
                onChange={event =>
                  setSmtp({
                    ...smtp,
                    enabled: event.target.checked
                  })
                }
              />

              Enable outgoing email
            </label>

          </div>

          <div className="full">
            <Button>Save SMTP settings</Button>
          </div>

        </form>

        <div
          className="form-grid"
          style={{ marginTop: 18 }}
        >

          <div>
            <label>Send test email to</label>

            <input
              type="email"
              value={testTo}
              onChange={event => setTestTo(event.target.value)}
              placeholder="Enter test recipient"
            />
          </div>

          <div style={{ alignSelf: 'end' }}>
            <Button
              type="button"
              variant="secondary"
              onClick={test}
              disabled={!testTo}
            >
              Send test email
            </Button>
          </div>

        </div>

      </section>

      {/* CREATE USERS */}

      <section className="panel">

        <h3>Create admin / mentor account</h3>

        <form
          className="form-grid"
          onSubmit={create}
        >

          {[
            ['name', 'Full name', 'text'],
            ['email', 'Email address', 'email'],
            ['password', 'Temporary password (10+ characters)', 'password']
          ].map(([key, label, type]) => (
            <div key={key}>
              <label>{label}</label>

              <input
                type={type}
                required
                minLength={key === 'password' ? 10 : undefined}
                value={form[key]}
                onChange={event =>
                  setForm({
                    ...form,
                    [key]: event.target.value
                  })
                }
              />
            </div>
          ))}

          <div>
            <label>Account role</label>

            <select
              value={form.role}
              onChange={event =>
                setForm({
                  ...form,
                  role: event.target.value
                })
              }
            >
              <option value="supervisor">Mentor</option>
              <option value="admin">Administrator</option>
            </select>
          </div>

          <div className="full">
            <Button>Create account</Button>
          </div>

        </form>

      </section>

      {/* USER MANAGEMENT */}

      <section className="panel">

        <h3>Manage application users</h3>

        {users.map(user => (
          <div
            className="platform-record record-line"
            key={user._id}
          >

            <div>
              <b>{user.name}</b>

              <small>
                {user.email} · {user.role} ·
                {' '}Created {formatDate(user.createdAt)}
              </small>
            </div>

            <div>
              <StatusBadge
                status={user.active ? 'active' : 'inactive'}
              />

              {user.role !== 'intern' &&
                user.role !== 'company' && (
                  <Button
                    variant={user.active ? 'danger' : 'secondary'}
                    onClick={() => toggle(user)}
                  >
                    {user.active ? 'Deactivate' : 'Activate'}
                  </Button>
                )}
            </div>

          </div>
        ))}

        {!users.length && (
          <p className="muted">No user records available.</p>
        )}

      </section>

      {message && <p className="muted">{message}</p>}

    </>
  );
}


// ============================================================
// PUBLIC PROFESSIONAL PROFILE
// ============================================================

export function PublicProfile() {
  const { publicId } = useParams();

  const [data, setData] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError('');
      setData(null);

      try {
        const { data: response } = await api.get(
          `/public/${encodeURIComponent(publicId)}`
        );

        const profile = response?.profile;

        if (!profile || profile.visibility !== 'public') {
          throw new Error('This professional profile is unavailable.');
        }

        // Respect the existing privacy settings from your platform.
        // Never use the full response directly in the UI.

        const publicProfile = {
          publicId: safeText(profile.publicId),
          fullName: safeText(profile.fullName),
          headline: safeText(profile.headline),
          profilePhoto: safeText(profile.profilePhotoUrl || profile.profilePhoto),
          summary: safeText(profile.summary),

          showEducation: profile.showEducation !== false,
          showSkills: profile.showSkills !== false,
          showExperience: profile.showExperience !== false,
          showPortfolio: profile.showPortfolio !== false,
          showProjects: profile.showProjects !== false,
          showReviews: profile.showReviews === true,
          showVoiceIntro: profile.showVoiceIntro !== false,

          education: profile.education
            ? {
                college: safeText(profile.education.college),
                department: safeText(profile.education.department),
                course: safeText(profile.education.course)
              }
            : null,

          skills: Array.isArray(profile.skills)
            ? profile.skills.filter(item => typeof item === 'string')
            : [],

          experience: Array.isArray(profile.experience)
            ? profile.experience
                .filter(item => item.isPublic === true && item.status === 'approved')
                .map(item => ({
                  organisation: safeText(item.organisation),
                  role: safeText(item.role),
                  duration: safeText(item.duration),
                  status: safeText(item.status)
                }))
            : [],

          projects: Array.isArray(profile.projects)
            ? profile.projects
                .filter(item => item.isPublic === true && item.status === 'approved')
                .map(item => ({
                  name: safeText(item.name),
                  description: safeText(item.description),
                  technologies: Array.isArray(item.technologies)
                    ? item.technologies.filter(
                        tech => typeof tech === 'string'
                      )
                    : []
                }))
            : [],

          achievements: Array.isArray(profile.achievements)
            ? profile.achievements
                .filter(item => item.isPublic === true && item.status === 'approved')
                .map(item => ({
                  title: safeText(item.title),
                  description: safeText(item.description),
                  date: item.date
                }))
            : [],

          reviews: Array.isArray(profile.reviews)
            ? profile.reviews
                .filter(item => item.isPublic === true && item.status === 'approved')
                .map(item => ({
                  rating: Math.max(
                    0,
                    Math.min(5, Number(item.rating) || 0)
                  ),
                  feedback: safeText(item.feedback),
                  createdAt: item.createdAt
                }))
            : [],

          voiceIntroUrl: safeText(profile.voiceIntroUrl)
        };

        if (active) setData(publicProfile);
      } catch (err) {
        if (active) {
          setError(
            getError(err, 'Unable to load this professional profile.')
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [publicId]);

  React.useEffect(() => {
    if (!copied) return;

    const timer = setTimeout(() => setCopied(false), 2000);

    return () => clearTimeout(timer);
  }, [copied]);

  const copyProfile = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setError('Unable to copy profile link.');
    }
  };

  const initials = (data?.fullName || 'SP')
    .split(/\s+/)
    .filter(Boolean)
    .map(word => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const validPhoto = /^https:\/\//i.test(data?.profilePhoto || '');
  const validAudio = /^https:\/\//i.test(data?.voiceIntroUrl || '');

  if (loading) {
    return (
      <div className="pp-state">
        <LoaderCircle className="pp-loader" size={36} />
        <h2>Preparing professional profile</h2>
        <p>Loading the public professional identity.</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="pp-state">

        <div className="pp-error-icon">
          <ShieldCheck size={34} />
        </div>

        <h2>{error || 'Profile unavailable'}</h2>

        <p>
          This professional profile may be unpublished or unavailable.
        </p>

        <Link to="/" className="pp-home-link">
          Return to homepage
        </Link>

      </div>
    );
  }

  return (
    <main className="pp-page">

      {/* PUBLIC PROFILE HEADER */}

      <nav className="pp-navbar">

        <Link to="/" className="pp-brand">

          <span className="pp-brand-icon">
            <Sparkles size={21} />
          </span>

          <span>
            SAANDRONE
            <small>PROFESSIONAL IDENTITY</small>
          </span>

        </Link>

        <div className="pp-nav-actions">

          <button
            onClick={copyProfile}
            className="pp-outline-btn"
          >
            <LinkIcon size={16} />
            {copied ? 'Copied!' : 'Share Profile'}
          </button>

          <button
            onClick={() => window.print()}
            className="pp-primary-btn"
          >
            <Printer size={16} />
            Print Profile
          </button>

        </div>

      </nav>

      <div className="pp-container">

        {/* HERO */}

        <section className="pp-hero">

          <div className="pp-hero-decoration pp-decoration-one" />
          <div className="pp-hero-decoration pp-decoration-two" />

          <div className="pp-hero-content">

            <div className="pp-avatar">

              {validPhoto ? (
                <img
                  src={data.profilePhoto}
                  alt="Professional profile"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span>{initials}</span>
              )}

            </div>

            <div className="pp-hero-details">

              <div className="pp-verified">
                <ShieldCheck size={15} />
                PUBLIC PROFESSIONAL PROFILE
              </div>

              <h1>{data.fullName || 'Professional'}</h1>

              <p className="pp-headline">
                {data.headline || 'Emerging Professional'}
              </p>

              <div className="pp-identity">

                <span>
                  <CheckCircle2 size={15} />
                  SAANDRONE Professional Identity
                </span>

                {data.publicId && (
                  <span className="pp-id">
                    ID: {data.publicId}
                  </span>
                )}

              </div>

            </div>

          </div>

          <div className="pp-hero-bottom">

            <div>
              <small>PROFESSIONAL PORTFOLIO</small>
              <strong>SAANDRONE CAREERS</strong>
            </div>

            <ShieldCheck size={27} />

          </div>

        </section>

        {/* PROFILE STATISTICS */}

        <section className="pp-overview">

          {data.showEducation && (
            <div className="pp-overview-item">
              <GraduationCap size={22} />
              <div>
                <small>EDUCATION</small>
                <strong>
                  {data.education?.course || 'Not specified'}
                </strong>
              </div>
            </div>
          )}

          {data.showExperience && (
            <div className="pp-overview-item">
              <BriefcaseBusiness size={22} />
              <div>
                <small>EXPERIENCE</small>
                <strong>{data.experience.length} Records</strong>
              </div>
            </div>
          )}

          {data.showProjects && (
            <div className="pp-overview-item">
              <Code2 size={22} />
              <div>
                <small>PROJECTS</small>
                <strong>{data.projects.length} Projects</strong>
              </div>
            </div>
          )}

          {data.showSkills && (
            <div className="pp-overview-item">
              <Award size={22} />
              <div>
                <small>SKILLS</small>
                <strong>{data.skills.length} Skills</strong>
              </div>
            </div>
          )}

        </section>

        <div className="pp-layout">

          {/* MAIN CONTENT */}

          <div className="pp-main">

            {/* INTRODUCTION */}

            {data.showPortfolio && data.summary && (
              <section className="pp-card">

                <div className="pp-section-heading">

                  <div className="pp-section-icon">
                    <Sparkles size={19} />
                  </div>

                  <div>
                    <h2>Professional Introduction</h2>
                    <p>About this professional</p>
                  </div>

                </div>

                <p className="pp-description">
                  {data.summary}
                </p>

              </section>
            )}

            {/* EDUCATION */}

            {data.showEducation && data.education && (
              <section className="pp-card">

                <div className="pp-section-heading">

                  <div className="pp-section-icon">
                    <GraduationCap size={19} />
                  </div>

                  <div>
                    <h2>Academic Background</h2>
                    <p>Educational qualifications</p>
                  </div>

                </div>

                <div className="pp-timeline">

                  <div className="pp-timeline-item">

                    <span className="pp-timeline-dot" />

                    <div>
                      <h3>
                        {data.education.course || 'Course not specified'}
                      </h3>

                      <p>{data.education.department}</p>

                      <small>{data.education.college}</small>
                    </div>

                  </div>

                </div>

              </section>
            )}

            {/* EXPERIENCE */}

            {data.showExperience && data.experience.length > 0 && (
              <section className="pp-card">

                <div className="pp-section-heading">

                  <div className="pp-section-icon">
                    <BriefcaseBusiness size={19} />
                  </div>

                  <div>
                    <h2>Internship Experience</h2>
                    <p>Approved professional records</p>
                  </div>

                </div>

                <div className="pp-experience-list">

                  {data.experience.map((item, index) => (
                    <article
                      className="pp-experience"
                      key={index}
                    >

                      <div className="pp-experience-icon">
                        <BriefcaseBusiness size={20} />
                      </div>

                      <div>
                        <h3>{item.role || 'Internship'}</h3>
                        <p>{item.organisation}</p>

                        <div className="pp-meta">

                          {item.duration && (
                            <span>{item.duration}</span>
                          )}

                          {item.status && (
                            <span>{item.status}</span>
                          )}

                        </div>
                      </div>

                    </article>
                  ))}

                </div>

              </section>
            )}

            {/* PROJECTS */}

            {data.showProjects && data.projects.length > 0 && (
              <section className="pp-card">

                <div className="pp-section-heading">

                  <div className="pp-section-icon">
                    <Code2 size={19} />
                  </div>

                  <div>
                    <h2>Projects & Portfolio</h2>
                    <p>Selected professional work</p>
                  </div>

                </div>

                <div className="pp-project-grid">

                  {data.projects.map((project, index) => (
                    <article
                      className="pp-project"
                      key={index}
                    >

                      <div className="pp-project-top">
                        <Code2 size={21} />

                        <span>
                          PROJECT {String(index + 1).padStart(2, '0')}
                        </span>
                      </div>

                      <h3>{project.name}</h3>

                      <p>{project.description}</p>

                      {project.technologies.length > 0 && (
                        <div className="pp-skills pp-project-tech">
                          {project.technologies.map((tech, i) => (
                            <span key={i}>{tech}</span>
                          ))}
                        </div>
                      )}

                    </article>
                  ))}

                </div>

              </section>
            )}

            {/* ACHIEVEMENTS */}

            {data.showPortfolio && data.achievements.length > 0 && (
              <section className="pp-card">

                <div className="pp-section-heading">

                  <div className="pp-section-icon">
                    <Trophy size={19} />
                  </div>

                  <div>
                    <h2>Achievements</h2>
                    <p>Published accomplishments</p>
                  </div>

                </div>

                {data.achievements.map((item, index) => (
                  <article
                    className="pp-achievement"
                    key={index}
                  >

                    <Award size={21} />

                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>

                      {item.date && (
                        <small>{formatDate(item.date)}</small>
                      )}
                    </div>

                  </article>
                ))}

              </section>
            )}

            {/* APPROVED REVIEWS */}

            {data.showReviews && data.reviews.length > 0 && (
              <section className="pp-card">

                <div className="pp-section-heading">

                  <div className="pp-section-icon">
                    <Star size={19} />
                  </div>

                  <div>
                    <h2>Published Mentor Assessments</h2>
                    <p>Approved public performance feedback</p>
                  </div>

                </div>

                {data.reviews.map((review, index) => (
                  <article
                    className="pp-review"
                    key={index}
                  >

                    <div className="pp-review-top">

                      <div className="pp-stars">

                        {[1, 2, 3, 4, 5].map(star => (
                          <Star
                            key={star}
                            size={16}
                            fill={
                              star <= Math.round(review.rating)
                                ? 'currentColor'
                                : 'none'
                            }
                          />
                        ))}

                      </div>

                      <strong>
                        {review.rating.toFixed(1)} / 5
                      </strong>

                    </div>

                    <p>{review.feedback}</p>

                    {formatDate(review.createdAt) && (
                      <small>
                        <CalendarDays size={13} />
                        {formatDate(review.createdAt)}
                      </small>
                    )}

                  </article>
                ))}

              </section>
            )}

          </div>

          {/* SIDEBAR */}

          <aside className="pp-sidebar">

            {/* SKILLS */}

            {data.showSkills && data.skills.length > 0 && (
              <section className="pp-card">

                <div className="pp-section-heading">

                  <div className="pp-section-icon">
                    <Code2 size={19} />
                  </div>

                  <div>
                    <h2>Skills & Expertise</h2>
                    <p>Professional capabilities</p>
                  </div>

                </div>

                <div className="pp-skills">

                  {data.skills.map((skill, index) => (
                    <span key={index}>{skill}</span>
                  ))}

                </div>

              </section>
            )}

            {/* VOICE INTRODUCTION */}

            {data.showVoiceIntro && validAudio && (
              <section className="pp-card pp-voice-card">

                <div className="pp-voice-icon">
                  <Mic2 size={22} />
                </div>

                <h2>Voice Introduction</h2>

                <p>Listen to the candidate's introduction.</p>

                <audio
                  controls
                  preload="none"
                  src={data.voiceIntroUrl}
                >
                  Your browser does not support audio.
                </audio>

              </section>
            )}

            {/* PRIVACY */}

            <section className="pp-privacy">

              <div>
                <LockKeyhole size={21} />
                <h3>Privacy Protected</h3>
              </div>

              <p>
                This professional portfolio displays selected
                public information only. Personal contact details,
                private documents and confidential records are
                not displayed.
              </p>

              <div className="pp-privacy-footer">
                <ShieldCheck size={15} />
                YOUR PRIVACY MATTERS
              </div>

            </section>

          </aside>

        </div>

        {/* FOOTER */}

        <footer className="pp-footer">

          <div>
            <strong>SAANDRONE</strong>
            <p>People · Learning · Growth</p>
          </div>

          <span>Professional Identity Platform</span>

        </footer>

      </div>

    </main>
  );
}
