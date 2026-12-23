
import React from 'react';
import {
  Routes,
  Route,
  Navigate,
  Link,
  useNavigate,
  useParams
} from 'react-router-dom';

import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  Settings,
  LogOut,
  BriefcaseBusiness,
  FileText,
  ChartNoAxesCombined,
  Bell,
  Plus,
  CheckCircle2,
  Clock3,
  CreditCard,
  Building2,
  CalendarDays
} from 'lucide-react';

import api from './api';

import {
  Button,
  PageHeader,
  StatusBadge,
  StatCard,
  DataTable,
  CommentPanel
} from './components/UI';

import {
  PerformanceTrend,
  SkillRadar
} from './components/Charts';

import Scene from './components/Scene';

import Documents from './pages/Documents';
import AdminDocuments from './pages/AdminDocuments';
import IdentityCard from './pages/IdentityCard';

import {
  ThemeToggle,
  NotificationCenter,
  ProgressPage,
  AdminPlatform,
  CompanyWorkspace,
  MentorWorkspace,
  MentorChat,
  CompanyRegister,
  PublicProfile,
  InternMediaProfile,
  AdminSettings
} from './pages/Platform';

import LetterSettings from './pages/LetterSettings';
import { BrandLogo } from './utils/branded_logo.jsx';
import InterviewCalendar from './pages/InterviewCalendar';
import InterviewQuestions from './pages/InterviewQuestions';

const AuthContext = React.createContext(null);

function useAuth() {
  return React.useContext(AuthContext);
}

// ========================================
// MAIN APPLICATION
// ========================================

function App() {
  const [user, setUser] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (localStorage.getItem('saandrone_token')) {
      api.get('/auth/me')
        .then(r => setUser(r.data.user))
        .catch(() => {
          localStorage.removeItem('saandrone_token');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', {
      email,
      password
    });

    localStorage.setItem('saandrone_token', data.token);
    setUser(data.user);
  };

  const logout = () => {
    localStorage.removeItem('saandrone_token');
    setUser(null);
  };

  if (loading) {
    return <div className="loading">Preparing your workspace…</div>;
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/" replace /> : <Login />}
        />

        <Route path="/register" element={<Register />} />

        <Route path="/company-register" element={<CompanyRegister />} />

        <Route path="/public/:publicId" element={<PublicProfile />} />

        <Route
          path="/*"
          element={user ? <Shell /> : <Navigate to="/login" replace />}
        />
      </Routes>
    </AuthContext.Provider>
  );
}

// ========================================
// LOGIN
// ========================================

function Login() {
  const { login } = useAuth();
  const nav = useNavigate();

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState('');

  return (
    <div className="auth-page">
      <div className="auth-card">

        <div className="brand">
          <BrandLogo className="auth-brand-logo" />
        </div>

        <div className="eyebrow">WELCOME BACK</div>

        <h1>Make every internship count.</h1>

        <p className="muted">
          Sign in to your workspace and continue building potential.
        </p>

        <form
          onSubmit={async e => {
            e.preventDefault();

            try {
              await login(email, password);
              nav('/');
            } catch (err) {
              setError(
                err.response?.data?.message || 'Unable to sign in'
              );
            }
          }}
        >
          <label>Email address</label>

          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <label>Password</label>

          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />

          {error && <p className="error">{error}</p>}

          <Button block>Sign in</Button>
        </form>

        <p className="auth-foot">
          New to the program? <br /><Link to="/register">Apply for an internship</Link>
          <Link to="/company-register">Register your company</Link>
        </p>
      </div>

      <div className="auth-art">
        <Scene />

        <div className="art-copy">
          <span>GROWTH, MEASURED.</span>
          <h2>
            Turn potential
            <br />
            into progress.
          </h2>
          <p>
            One connected space for people, performance and possibility.
          </p>
        </div>
      </div>
    </div>
  );
}

// ========================================
// INTERN REGISTRATION
// ========================================

function Register() {
  const nav = useNavigate();

  // ========================================
  // FORM DATA
  // ========================================
  const [institutions, setInstitutions] = React.useState([]);
  const [collegeSelection, setCollegeSelection] = React.useState('');
  const [collegeQuery, setCollegeQuery] = React.useState('');
  const [collegeSuggestionsOpen, setCollegeSuggestionsOpen] = React.useState(false);
  const [activeCollegeSuggestion, setActiveCollegeSuggestion] = React.useState(-1);
  const [otherDepartment, setOtherDepartment] = React.useState('');
  const [institutionError, setInstitutionError] = React.useState('');

  const [form, setForm] = React.useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    college: '',
    department: '',
    course: '',
    industry: '',
    applicationNote: ''
  });

  // ========================================
  // STATES
  // ========================================

  const [lightMode, setLightMode] = React.useState(
    () => localStorage.getItem('registration-theme') === 'light'
  );

  const [step, setStep] = React.useState('register');

  const [otp, setOtp] = React.useState([
    '', '', '', '', '', ''
  ]);

  const [error, setError] = React.useState('');
  const [success, setSuccess] = React.useState('');
  const [loading, setLoading] = React.useState('');
  const [timer, setTimer] = React.useState(0);

  const otpRefs = React.useRef([]);
  const requestLock = React.useRef(false);

  // ========================================
  // THEME SWITCH
  // ========================================

  const toggleTheme = () => {
    const newTheme = !lightMode;

    setLightMode(newTheme);

    localStorage.setItem(
      'registration-theme',
      newTheme ? 'light' : 'dark'
    );
  };

  React.useEffect(() => {
    let active = true;

    const loadInstitutions = async () => {
      let aicteInstitutions = [];

      try {
        const response = await fetch(
          'https://all-india-institutions-data.vercel.app/api/institutions/states/tamil-nadu'
        );
        if (!response.ok) {
          throw new Error(`AICTE institution API returned ${response.status}.`);
        }

        const payload = await response.json();
        if (!Array.isArray(payload.data)) {
          throw new Error('AICTE institution API returned an invalid response.');
        }

        const byNormalizedName = new Map();
        for (const record of payload.data) {
          if (!record || typeof record.institute_name !== 'string') continue;

          const name = record.institute_name.trim().replace(/\s+/g, ' ');
          if (!name) continue;

          const key = name.toLocaleLowerCase('en');
          const district = typeof record.district === 'string'
            ? record.district.trim().toLocaleLowerCase('en').replace(/\b[a-z]/g, letter => letter.toUpperCase())
            : '';
          const state = typeof record.state === 'string'
            ? record.state.trim()
            : 'Tamil Nadu';
          const institution = byNormalizedName.get(key) || {
            name,
            location: [district, state].filter(Boolean).join(', '),
            departments: new Map()
          };

          if (!institution.location && (district || state)) {
            institution.location = [district, state].filter(Boolean).join(', ');
          }

          for (const programme of Array.isArray(record.programmes) ? record.programmes : []) {
            if (typeof programme?.course !== 'string') continue;
            const department = programme.course.trim().replace(/\s+/g, ' ');
            if (department) {
              institution.departments.set(
                department.toLocaleLowerCase('en'),
                department
              );
            }
          }

          byNormalizedName.set(key, institution);
        }

        const collator = new Intl.Collator('en', {
          sensitivity: 'base',
          numeric: true
        });
        aicteInstitutions = [...byNormalizedName.values()].map(institution => ({
          ...institution,
          departments: [...institution.departments.values()]
            .sort((a, b) => collator.compare(a, b))
        }));
      } catch (loadError) {
        console.error('Unable to load Tamil Nadu AICTE institutions:', loadError);
        if (active) {
          setInstitutionError(
            'Unable to load the Tamil Nadu AICTE list. You can still enter yours as an unlisted institution.'
          );
        }
      }

      let listedInstitutions = [];

      try {
        const { data } = await api.get('/institutions');
        if (!Array.isArray(data)) {
          throw new Error('Institution directory response was invalid.');
        }
        listedInstitutions = data
          .filter(institution => typeof institution.name === 'string')
          .map(institution => ({
            name: institution.name.trim().replace(/\s+/g, ' '),
            location: '',
            departments: []
          }))
          .filter(institution => institution.name);
      } catch (loadError) {
        console.warn('Unable to load additional listed institutions:', loadError);
      }

      if (!active) return;

      const byNormalizedName = new Map();
      for (const institution of [...aicteInstitutions, ...listedInstitutions]) {
        const key = institution.name.toLocaleLowerCase('en');
        if (!byNormalizedName.has(key)) {
          byNormalizedName.set(key, institution);
        }
      }

      const collator = new Intl.Collator('en', {
        sensitivity: 'base',
        numeric: true
      });
      setInstitutions(
        [...byNormalizedName.values()]
          .sort((a, b) => collator.compare(a.name, b.name))
      );
    };

    loadInstitutions();

    return () => {
      active = false;
    };
  }, []);

  const matchingInstitutions = React.useMemo(() => {
    const query = collegeQuery.trim().toLocaleLowerCase('en');
    if (query.length < 2) return [];

    return institutions
      .filter(institution =>
        institution.name.toLocaleLowerCase('en').includes(query)
      )
      .slice(0, 10);
  }, [collegeQuery, institutions]);

  const selectCollege = institution => {
    setCollegeQuery(institution.name);
    setCollegeSelection(institution.name);
    setForm(current => ({ ...current, college: institution.name, department: '' }));
    setOtherDepartment('');
    setCollegeSuggestionsOpen(false);
    setActiveCollegeSuggestion(-1);
  };

  const selectedInstitution = institutions.find(
    institution =>
      institution.name.toLocaleLowerCase('en') ===
      collegeSelection.toLocaleLowerCase('en')
  );

  // ========================================
  // OTP COUNTDOWN TIMER
  // ========================================

  React.useEffect(() => {
    if (timer <= 0) return;

    const timeout = setTimeout(() => {
      setTimer(previous => Math.max(0, previous - 1));
    }, 1000);

    return () => clearTimeout(timeout);
  }, [timer]);

  // ========================================
  // FOCUS FIRST OTP BOX
  // ========================================

  React.useEffect(() => {
    if (step === 'otp') {
      otpRefs.current[0]?.focus();
    }
  }, [step]);

  // ========================================
  // HANDLE INPUT CHANGES
  // ========================================

  const change = e => {
    const { name, value } = e.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));

    setError('');
    setSuccess('');

    if (name === 'email') {
      setTimer(0);
    }
  };

  // ========================================
  // SUBMIT APPLICATION AND SEND OTP
  // ========================================

  const submitApplication = async e => {
    e.preventDefault();

    if (requestLock.current) return;

    if (
      Object.values(form).some(value => !value.trim()) ||
      (form.department === '__other__' && !otherDepartment.trim())
    ) {
      setError('Please complete all the required fields.');
      return;
    }

    if (form.password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    // Return to the existing OTP screen if a
    // code was already sent recently.

    if (timer > 0) {
      setError('');
      setSuccess('');
      setOtp(['', '', '', '', '', '']);
      setStep('otp');
      return;
    }

    requestLock.current = true;

    try {
      setLoading('send');
      setError('');
      setSuccess('');

      await api.post('/auth/send-otp', {
        email: form.email.trim()
      });

      setOtp(['', '', '', '', '', '']);
      setTimer(60);
      setStep('otp');

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to send OTP. Please try again.'
      );

    } finally {
      setLoading('');
      requestLock.current = false;
    }
  };

  // ========================================
  // VERIFY OTP AND REGISTER USER
  // ========================================

  const verifyAndRegister = async code => {
    if (requestLock.current) return;

    if (!/^\d{6}$/.test(code)) {
      setError('Please enter all six digits.');
      return;
    }

    requestLock.current = true;

    let verificationCompleted = false;

    try {
      setLoading('verify');
      setError('');
      setSuccess('');

      // Verify email OTP

      const response = await api.post(
        '/auth/verify-otp',
        {
          email: form.email.trim(),
          code
        }
      );

      const emailProof = response.data?.emailProof;

      if (!emailProof) {
        setError('Wrong OTP. Please enter again.');
        setOtp(['', '', '', '', '', '']);

        requestAnimationFrame(() => {
          otpRefs.current[0]?.focus();
        });

        return;
      }

      verificationCompleted = true;

      setLoading('register');
      setSuccess('Email verified! Submitting your application...');

      // Register the user after successful verification

      await api.post('/auth/register', {
        ...form,
        college: collegeSelection || collegeQuery.trim(),
        department: form.department === '__other__' ? otherDepartment.trim() : form.department.trim(),
        email: form.email.trim(),
        emailProof
      });

      // Redirect to login page

      nav('/login', { replace: true });

    } catch (err) {
      const data = err.response?.data;

      setSuccess('');
      setOtp(['', '', '', '', '', '']);

      if (verificationCompleted) {
        setStep('register');

        setTimer(0);

        setError(
          data?.message ||
          'Registration failed. Please try again.'
        );

      } else if (data?.code === 'NEW_OTP') {
        setTimer(0);

        setError(
          data.message ||
          'OTP expired. Please request a new OTP.'
        );

      } else if (err.response?.status === 400) {

        setError('Wrong OTP. Please enter again.');

      } else {

        setError(
          data?.message ||
          'Unable to verify OTP. Please try again.'
        );
      }

      requestAnimationFrame(() => {
        otpRefs.current[0]?.focus();
      });

    } finally {
      setLoading('');
      requestLock.current = false;
    }
  };

  // ========================================
  // HANDLE OTP INPUT
  // ========================================

  const handleOtpChange = (index, value) => {
    if (requestLock.current) return;

    const numbers = value.replace(/\D/g, '');

    const updatedOtp = [...otp];

    setError('');
    setSuccess('');

    if (!numbers) {
      updatedOtp[index] = '';

      setOtp(updatedOtp);
      return;
    }

    // Support browser OTP autofill

    if (numbers.length > 1) {
      const digits = numbers.slice(0, 6).split('');

      digits.forEach((digit, position) => {
        if (position < 6) {
          updatedOtp[position] = digit;
        }
      });

      setOtp(updatedOtp);

      otpRefs.current[
        Math.min(digits.length, 5)
      ]?.focus();

    } else {
      updatedOtp[index] = numbers;

      setOtp(updatedOtp);

      if (index < 5) {
        otpRefs.current[index + 1]?.focus();
      }
    }

    // Automatically verify when all boxes are filled

    if (updatedOtp.every(digit => digit !== '')) {
      verifyAndRegister(updatedOtp.join(''));
    }
  };

  // ========================================
  // HANDLE OTP BACKSPACE AND ARROW KEYS
  // ========================================

  const handleOtpKeyDown = (index, e) => {
    if (requestLock.current) return;

    if (
      e.key === 'Backspace' &&
      !otp[index] &&
      index > 0
    ) {
      e.preventDefault();

      const updatedOtp = [...otp];

      updatedOtp[index - 1] = '';

      setOtp(updatedOtp);

      otpRefs.current[index - 1]?.focus();
    }

    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      otpRefs.current[index - 1]?.focus();
    }

    if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  };

  // ========================================
  // PASTE COMPLETE OTP
  // ========================================

  const handleOtpPaste = e => {
    e.preventDefault();

    if (requestLock.current) return;

    const pastedCode = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, 6);

    if (!pastedCode) return;

    const updatedOtp = ['', '', '', '', '', ''];

    pastedCode.split('').forEach((digit, index) => {
      updatedOtp[index] = digit;
    });

    setOtp(updatedOtp);
    setError('');

    otpRefs.current[
      Math.min(pastedCode.length, 5)
    ]?.focus();

    if (pastedCode.length === 6) {
      verifyAndRegister(pastedCode);
    }
  };

  // ========================================
  // RESEND OTP
  // ========================================

  const resendOtp = async () => {
    if (requestLock.current || timer > 0) {
      return;
    }

    requestLock.current = true;

    try {
      setLoading('resend');
      setError('');
      setSuccess('');

      await api.post('/auth/send-otp', {
        email: form.email.trim()
      });

      setOtp(['', '', '', '', '', '']);
      setTimer(60);

      setSuccess('A new OTP has been sent to your email.');

      requestAnimationFrame(() => {
        otpRefs.current[0]?.focus();
      });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to resend OTP. Please try again.'
      );

    } finally {
      setLoading('');
      requestLock.current = false;
    }
  };

  // ========================================
  // BACK TO APPLICATION
  // ========================================

  const editApplication = () => {
    if (requestLock.current) return;

    setStep('register');
    setError('');
    setSuccess('');
    setOtp(['', '', '', '', '', '']);
  };

  // ========================================
  // REGISTRATION FORM FIELDS
  // ========================================

  const fields = [
    ['name', 'Full name', 'text', 'name'],
    ['email', 'Email address', 'email', 'email'],
    ['password', 'Password', 'password', 'new-password'],
    ['phone', 'Phone', 'tel', 'tel'],
    ['college', 'College / University', 'text', 'organization'],
    ['department', 'Branch', 'text'],
    ['course', 'Degree/Program', 'text'],
    ['industry', 'Industry of Interest', 'text']
  ];

  // ========================================
  // THEME BUTTON
  // ========================================

  const themeButton = (

    <button
      type="button"
      className="reg-theme-button"
      onClick={toggleTheme}
      title={
        lightMode
          ? 'Switch to dark mode'
          : 'Switch to light mode'
      }
      aria-label={
        lightMode
          ? 'Switch to dark mode'
          : 'Switch to light mode'
      }
    >

      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >

        {lightMode ? (

          <path
            d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"
          />

        ) : (

          <>
            <circle cx="12" cy="12" r="4" />

            <path
              d="
                M12 2v2
                m0 16v2
                M2 12h2
                m16 0h2
                M5 5l1.5 1.5
                m11 11L19 19
                M5 19l1.5-1.5
                m11-11L19 5
              "
            />
          </>

        )}

      </svg>

    </button>
  );

  return (

    <div
      className="reg-wrapper"
      data-light={lightMode}
    >

      <style>{`

        /* ========================================
           REGISTRATION THEME
        ======================================== */

        .reg-wrapper {
          --reg-bg: #090e20;
          --reg-text: #f3f6ff;
          --reg-muted: #a9b9d5;
          --reg-input: #111c32;
          --reg-border: #314261;
          --reg-accent: #a8baff;
          --reg-success: #50dfb0;
          --reg-error: #ff929c;
          --reg-card: #10182c;

          min-height: 100vh;
          min-height: 100dvh;

          background: var(--reg-bg);
          color: var(--reg-text);

          font-family: Inter, system-ui, sans-serif;

          color-scheme: dark;

          transition:
            background 0.35s ease,
            color 0.35s ease;
        }

        .reg-wrapper,
        .reg-wrapper * {
          box-sizing: border-box;
        }

        .college-autocomplete { position: relative; }
        .college-suggestions { position: absolute; z-index: 20; top: 100%; left: 0; right: 0; max-height: 220px; overflow-y: auto; background: var(--reg-card); border: 1px solid var(--reg-border); border-radius: 9px; }
        .college-suggestion, .college-suggestion-empty { padding: 9px 12px; font-size: 12px; }
        .college-suggestion { cursor: pointer; }
        .college-suggestion:hover, .college-suggestion.is-active { background: var(--reg-input); color: var(--reg-accent); }
        .college-suggestion small { display: block; color: var(--reg-muted); }
        /* LIGHT THEME */

        .reg-wrapper[data-light="true"] {
          --reg-bg: #f6f8ff;
          --reg-text: #14213d;
          --reg-muted: #50617f;
          --reg-input: #ffffff;
          --reg-border: #c6d1e5;
          --reg-accent: #5145cd;
          --reg-success: #07805b;
          --reg-error: #c62843;
          --reg-card: #ffffff;

          color-scheme: light;
        }

        /* ========================================
           MAIN REGISTRATION LAYOUT
        ======================================== */

        .reg-wrapper .reg-layout {
          background: var(--reg-bg);
          color: var(--reg-text);

          min-height: 100vh;
          min-height: 100dvh;
        }

        .reg-left {
          display: flex;
          align-items: center;
          justify-content: center;

          padding: 15px 7%;
          min-width: 0;
        }

        .reg-content {
          width: 100%;
          max-width: 590px;

          display: grid;
          gap: clamp(12px, 2vh, 24px);
        }

        /* ========================================
           HEADER
        ======================================== */

        .reg-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .reg-logo {
          display: flex;
          align-items: center;
          justify-content: center;

          max-width: 45%;
          min-height: 45px;

          background: #090e20;

          border-radius: 10px;
          padding: 4px 10px;
        }

        .reg-logo img,
        .reg-logo svg {
          max-width: 100%;
          max-height: 42px;
          object-fit: contain;
        }

        .reg-header-actions {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .reg-back {
          text-decoration: none;
          color: var(--reg-accent);
          font-size: 12px;
          font-weight: 500;
          white-space: nowrap;
        }

        .reg-back:hover {
          text-decoration: underline;
        }

        /* ========================================
           DARK / LIGHT THEME BUTTON
        ======================================== */

        .reg-wrapper .reg-theme-button {
          width: 38px;
          height: 38px;

          display: grid;
          place-items: center;

          padding: 0;
          flex-shrink: 0;

          border-radius: 50%;
          border: 1px solid var(--reg-border);

          background: var(--reg-input);
          color: var(--reg-accent);

          cursor: pointer;
          transition: 0.3s ease;
        }

        .reg-theme-button:hover {
          transform: rotate(20deg);

          box-shadow:
            0 0 16px rgba(128, 115, 255, 0.25);
        }

        /* ========================================
           REGISTRATION HEADING
        ======================================== */

        .reg-eyebrow {
          color: var(--reg-accent);

          font-size: 10px;
          font-weight: 700;

          letter-spacing: 1.8px;
          text-transform: uppercase;
        }

        .reg-title {
          color: var(--reg-text);

          font-family: var(--font-display, system-ui);
          font-size: clamp(28px, 4.6vh, 38px);
          font-weight: 800;

          line-height: 1.12;
          letter-spacing: -1.3px;

          margin: 6px 0;
        }

        .reg-description {
          color: var(--reg-muted);

          font-size: 12px;
          line-height: 1.5;

          margin: 0;
        }

        /* ========================================
           REGISTRATION FORM GRID
        ======================================== */

        .reg-form {
          display: grid;

          grid-template-columns:
            repeat(2, minmax(0, 1fr));

          gap: clamp(10px, 1.8vh, 18px) 16px;
        }

        .reg-field {
          min-width: 0;
        }

        .reg-full {
          grid-column: 1 / -1;
        }

        .reg-field label {
          display: block;

          color: var(--reg-text);

          font-size: 12px;
          font-weight: 600;

          margin: 0 0 5px;
        }

        .reg-required {
          color: var(--reg-accent);
        }

        /* ========================================
           INPUT BOXES
        ======================================== */

        .reg-field input,
        .reg-field select,
        .reg-field textarea {
          display: block;

          width: 100%;
          min-width: 0;

          height: clamp(36px, 5.4vh, 44px);

          padding: 0 12px;

          background: var(--reg-input);
          color: var(--reg-text);

          border: 1px solid var(--reg-border);
          border-radius: 9px;

          font-family: inherit;
          font-size: 13px;

          outline: none;

          transition:
            border-color 0.25s ease,
            box-shadow 0.25s ease,
            background 0.25s ease;
        }

        .reg-field input:focus,
        .reg-field textarea:focus {
          border-color: #8177ff;

          box-shadow:
            0 0 0 3px rgba(129,119,255,0.14);
        }

        .reg-field input::placeholder,
        .reg-field textarea::placeholder {
          color: var(--reg-muted);
          opacity: 0.75;
        }

        .reg-field textarea {
          height: clamp(60px, 9vh, 90px);

          padding: 10px 12px;

          resize: none;
          line-height: 1.5;
        }

        /* ========================================
           SUBMIT APPLICATION BUTTON
        ======================================== */

        .reg-wrapper .reg-submit {
          width: 100%;

          min-height: 43px;

          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;

          padding: 12px 16px;

          background: linear-gradient(
            105deg,
            #8172f9,
            #5795f5
          );

          border: none;
          border-radius: 10px;

          color: #ffffff;

          font-family: inherit;
          font-size: 14px;
          font-weight: 700;

          cursor: pointer;

          transition:
            transform 0.25s ease,
            box-shadow 0.25s ease,
            opacity 0.25s ease;
        }

        .reg-wrapper .reg-submit:hover:enabled {
          transform: translateY(-2px);

          box-shadow:
            0 8px 25px rgba(104,76,223,0.32);
        }

        .reg-wrapper button:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .reg-error {
          color: var(--reg-error);
          font-size: 13px;
          font-weight: 500;
          margin: 0;
        }

        .reg-success {
          color: var(--reg-success);
          font-size: 13px;
          font-weight: 600;
          margin: 0;
        }

        /* ========================================
           OTP VERIFICATION PAGE
        ======================================== */

        .reg-otp-page {
          min-height: 100vh;
          min-height: 100dvh;

          display: flex;
          align-items: center;
          justify-content: center;

          padding: 30px 20px;

          background:
            radial-gradient(
              circle at 50% 30%,
              rgba(115,100,255,0.15),
              transparent 48%
            ),
            var(--reg-bg);
        }

        .reg-otp-card {
          position: relative;

          width: 100%;
          max-width: 490px;

          padding: 44px 38px;

          border-radius: 24px;
          border: 1px solid var(--reg-border);

          background: var(--reg-card);

          text-align: center;

          box-shadow:
            0 20px 70px rgba(0,0,0,0.15);

          animation: regFadeIn 0.4s ease;
        }

        .reg-otp-theme {
          position: absolute;

          top: 18px;
          right: 18px;
        }

        .reg-otp-logo {
          width: fit-content;

          display: flex;
          align-items: center;
          justify-content: center;

          margin: 0 auto 24px;

          background: #090e20;

          border-radius: 10px;
          padding: 5px 12px;
        }

        .reg-otp-logo img,
        .reg-otp-logo svg {
          max-width: 160px;
          max-height: 44px;
          object-fit: contain;
        }

        /* EMAIL ICON */

        .reg-mail-icon {
          width: 78px;
          height: 78px;

          display: grid;
          place-items: center;

          margin: 0 auto 22px;

          border-radius: 50%;

          background: rgba(129,119,255,0.13);

          color: var(--reg-accent);

          border: 1px solid rgba(129,119,255,0.24);
        }

        .reg-otp-title {
          color: var(--reg-text);

          font-family: var(--font-display, system-ui);
          font-size: 30px;
          font-weight: 800;
          letter-spacing: -1px;

          margin: 0 0 12px;
        }

        .reg-otp-description {
          color: var(--reg-muted);

          font-size: 14px;
          line-height: 1.6;

          margin: 0;

          text-align: center;
        }

        .reg-otp-email {
          display: block;

          color: var(--reg-text);

          margin-top: 5px;

          font-size: 14px;
          font-weight: 700;

          overflow-wrap: anywhere;
        }

        /* ========================================
           SIX OTP INPUT BOXES
        ======================================== */

        .reg-otp-boxes {
          width: 100%;

          display: grid;

          grid-template-columns:
            repeat(6, minmax(0, 1fr));

          gap: 10px;

          margin: 28px auto 18px;
        }

        .reg-otp-boxes input {
          width: 100%;
          min-width: 0;

          height: 60px;

          padding: 0;

          border: 1.5px solid var(--reg-border);
          border-radius: 12px;

          background: var(--reg-input);
          color: var(--reg-text);

          font-family: inherit;
          font-size: 25px;
          font-weight: 700;

          text-align: center;

          outline: none;

          caret-color: #8177ff;

          transition: 0.25s ease;
        }

        .reg-otp-boxes input:focus {
          border-color: #8177ff;

          box-shadow:
            0 0 0 4px rgba(129,119,255,0.15);

          transform: translateY(-3px);
        }

        .reg-otp-boxes input.reg-filled {
          border-color: #8177ff;
          background: rgba(129,119,255,0.1);
        }

        .reg-otp-boxes input.reg-invalid {
          border-color: var(--reg-error);
        }

        .reg-otp-message {
          min-height: 42px;

          display: flex;
          align-items: center;
          justify-content: center;

          text-align: center;

          margin-bottom: 10px;
        }

        .reg-otp-expiry {
          font-size: 12px;
          color: var(--reg-muted);
          margin: 0;
        }

        /* ========================================
           RESEND OTP
        ======================================== */

        .reg-resend {
          margin-top: 22px;

          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;

          gap: 7px;

          color: var(--reg-muted);

          font-size: 13px;
          text-align: center;
        }

        .reg-wrapper .reg-text-button {
          background: transparent;
          border: none;

          padding: 0;

          color: var(--reg-accent);

          font-family: inherit;
          font-size: 13px;
          font-weight: 650;

          cursor: pointer;
        }

        .reg-text-button:hover:enabled {
          text-decoration: underline;
        }

        .reg-edit {
          margin-top: 22px;
          text-align: center;
        }

        .reg-wrapper button:focus-visible,
        .reg-wrapper a:focus-visible {
          outline: 2px solid var(--reg-accent);
          outline-offset: 4px;
        }

        /* ========================================
           PAGE ANIMATION
        ======================================== */

        @keyframes regFadeIn {
          from {
            opacity: 0;
            transform: translateY(15px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* ========================================
           LAPTOP RESPONSIVE DESIGN
        ======================================== */

        @media (max-height: 700px) {
          .reg-content {
            gap: 10px;
          }

          .reg-form {
            row-gap: 9px;
          }

          .reg-title {
            margin: 4px 0;
          }

          .reg-left {
            padding-top: 12px;
            padding-bottom: 12px;
          }

          .reg-otp-card {
            padding-top: 30px;
            padding-bottom: 30px;
          }

          .reg-otp-logo {
            margin-bottom: 16px;
          }

          .reg-mail-icon {
            width: 64px;
            height: 64px;
            margin-bottom: 16px;
          }
        }

        /* ========================================
           TABLET RESPONSIVE DESIGN
        ======================================== */

        @media (max-width: 960px) {
          .reg-wrapper .reg-layout {
            display: block;
          }

          .reg-wrapper .reg-layout .auth-art {
            display: none;
          }

          .reg-left {
            min-height: 100vh;
            min-height: 100dvh;
            padding: 24px;
          }
        }

        /* ========================================
           MOBILE RESPONSIVE DESIGN
        ======================================== */

        @media (max-width: 560px) {
          .reg-form {
            grid-template-columns: 1fr;
          }

          .reg-left {
            padding: 24px 18px;
          }

          .reg-header-actions {
            gap: 8px;
          }

          .reg-back {
            font-size: 11px;
          }

          .reg-logo {
            max-width: 42%;
          }

          .reg-field input,
          .reg-field textarea {
            font-size: 16px;
          }

          .reg-otp-card {
            padding: 40px 18px 28px;
            border-radius: 18px;
          }

          .reg-otp-boxes {
            gap: 6px;
          }

          .reg-otp-boxes input {
            height: 50px;
            font-size: 21px;
            border-radius: 9px;
          }

          .reg-otp-title {
            font-size: 26px;
          }

          .reg-otp-logo {
            margin-top: 16px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .reg-otp-card {
            animation: none;
          }
        }

      `}</style>

      {/* ========================================
          PAGE 1 — REGISTRATION FORM
      ======================================== */}

      {step === 'register' ? (

        <div className="auth-page reg-layout">

          {/* LEFT SIDE */}

          <div className="reg-left">

            <div className="reg-content">

              {/* HEADER */}

              <div className="reg-header">

                <div className="reg-logo">
                  <BrandLogo />
                </div>

                <div className="reg-header-actions">

                  <Link
                    to="/login"
                    className="reg-back"
                  >
                    ← Back to sign in
                  </Link>

                  {themeButton}

                </div>

              </div>

              {/* HEADING */}

              <div>

                <div className="reg-eyebrow">
                  INTERNSHIP APPLICATION
                </div>

                <h1 className="reg-title">
                  Start your journey.
                </h1>

                <p className="reg-description">
                  Complete your details. Your application
                  will be reviewed by an administrator.
                </p>

              </div>

              {/* REGISTRATION FORM */}

              <form
                className="reg-form"
                onSubmit={submitApplication}
              >

                {fields.map(
                  ([name, label, type, autoComplete]) => {
                    if (name === 'college') return <React.Fragment key={name}>
                      <div className="reg-field">
                        <label htmlFor="college-search">College / University</label>

                        <div
                          className="college-autocomplete"
                          onBlur={event => {
                            if (!event.currentTarget.contains(event.relatedTarget)) {
                              setCollegeSuggestionsOpen(false);
                            }
                          }}
                        >
                          <input
                            id="college-search"
                            role="combobox"
                            aria-autocomplete="list"
                            aria-expanded={collegeSuggestionsOpen && collegeQuery.trim().length >= 2}
                            aria-controls="college-suggestions"
                            aria-activedescendant={
                              activeCollegeSuggestion >= 0
                                ? `college-option-${activeCollegeSuggestion}`
                                : undefined
                            }
                            autoComplete="off"
                            placeholder="Type at least 2 letters to search"
                            maxLength={200}
                            value={collegeQuery}
                            required
                            readOnly={Boolean(loading)}
                            onFocus={() => setCollegeSuggestionsOpen(true)}
                            onChange={event => {
                              setCollegeQuery(event.target.value);
                              setCollegeSelection('');
                              setForm(current => ({ ...current, college: event.target.value, department: '' }));
                              setOtherDepartment('');
                              setCollegeSuggestionsOpen(true);
                              setActiveCollegeSuggestion(-1);
                            }}
                            onKeyDown={event => {
                              if (!collegeSuggestionsOpen || !matchingInstitutions.length) {
                                if (event.key === 'Escape') setCollegeSuggestionsOpen(false);
                                return;
                              }

                              if (event.key === 'ArrowDown') {
                                event.preventDefault();
                                setActiveCollegeSuggestion(index =>
                                  (index + 1) % matchingInstitutions.length
                                );
                              } else if (event.key === 'ArrowUp') {
                                event.preventDefault();
                                setActiveCollegeSuggestion(index =>
                                  index <= 0 ? matchingInstitutions.length - 1 : index - 1
                                );
                              } else if (event.key === 'Enter' && activeCollegeSuggestion >= 0) {
                                event.preventDefault();
                                selectCollege(matchingInstitutions[activeCollegeSuggestion]);
                              } else if (event.key === 'Escape') {
                                setCollegeSuggestionsOpen(false);
                              }
                            }}
                          />

                          {collegeSuggestionsOpen && collegeQuery.trim().length >= 2 && (
                            <div
                              className="college-suggestions"
                              id="college-suggestions"
                              role="listbox"
                            >
                              {matchingInstitutions.map((institution, index) => (
                                <div
                                  id={`college-option-${index}`}
                                  className={`college-suggestion ${index === activeCollegeSuggestion ? 'is-active' : ''
                                    }`}
                                  key={institution.name}
                                  role="option"
                                  aria-selected={collegeSelection === institution.name}
                                  onMouseDown={event => event.preventDefault()}
                                  onClick={() => selectCollege(institution)}
                                >
                                  <span>{institution.name}</span>
                                  {institution.location && (
                                    <small>({institution.location})</small>
                                  )}
                                </div>
                              ))}

                              {!matchingInstitutions.length && (
                                <div className="college-suggestion-empty">
                                  No matches. You can enter this institution name as-is.
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {institutionError && <small className="muted">{institutionError}</small>}
                      </div>
                    </React.Fragment>;
                    if (name === 'department') return <React.Fragment key={name}>
                      <div className="reg-field">
                        <label htmlFor="department">Department</label>

                        {selectedInstitution?.departments.length ? (
                          <select
                            id="department"
                            required
                            disabled={Boolean(loading)}
                            name="department"
                            value={form.department === '__other__' ? '__other__' : form.department}
                            onChange={event => {
                              setForm({ ...form, department: event.target.value });
                              if (event.target.value !== '__other__') {
                                setOtherDepartment('');
                              }
                            }}
                          >
                            <option value="">Select a department</option>
                            {selectedInstitution.departments.map(department => (
                              <option key={department} value={department}>
                                {department}
                              </option>
                            ))}
                            <option value="__other__">Other (not listed)</option>
                          </select>
                        ) : (
                          <input
                            id="department"
                            required
                            disabled={Boolean(loading)}
                            name="department"
                            type="text"
                            value={form.department}
                            onChange={change}
                          />
                        )}

                        {form.department === '__other__' && (
                          <input
                            aria-label="Enter another department"
                            placeholder="Enter department"
                            value={otherDepartment}
                            required
                            readOnly={Boolean(loading)}
                            onChange={event => setOtherDepartment(event.target.value)}
                            className = "mt-2"
                          />
                        )}
                      </div>
                    </React.Fragment>;
                    return (

                      <div
                        className="reg-field"
                        key={name}
                      >

                        <label htmlFor={'reg-' + name}>

                          {label}

                          <span className="reg-required">
                            {' '}*
                          </span>

                        </label>

                        <input
                          id={'reg-' + name}
                          name={name}
                          type={type}
                          autoComplete={autoComplete}
                          value={form[name]}
                          onChange={change}
                          readOnly={Boolean(loading)}
                          minLength={
                            name === 'password'
                              ? 8
                              : undefined
                          }
                          placeholder={
                            name === 'password'
                              ? 'Minimum 8 characters'
                              : ''
                          }
                          required
                        />

                      </div>

                    );
                  }
                )}

                {/* EXPECTED OUTCOMES OF THIS INTERNSHIP */}

                <div className="reg-field reg-full">

                  <label htmlFor="reg-applicationNote">
                    Expected outcomes of this internship
                    <span className="reg-required"> *</span>
                  </label>

                  <textarea
                    id="reg-applicationNote"
                    name="applicationNote"
                    rows="2"
                    value={form.applicationNote}
                    onChange={change}
                    readOnly={Boolean(loading)}
                    placeholder="What do you hope to learn or achieve during this internship?"
                    required
                  />

                </div>

                {/* ERROR MESSAGE */}

                {error && (

                  <p
                    className="reg-error reg-full"
                    role="alert"
                  >
                    {error}
                  </p>

                )}

                {/* SUBMIT APPLICATION */}

                <button
                  type="submit"
                  className="reg-submit reg-full"
                  disabled={Boolean(loading)}
                >

                  {loading === 'send'
                    ? 'Sending verification code...'
                    : 'Submit application →'}

                </button>

              </form>

            </div>

          </div>

          {/* ========================================
              RIGHT SIDE
              SAME ANIMATION AS LOGIN PAGE
          ======================================== */}

          <div className="auth-art">

            <Scene />

            <div className="art-copy">

              <span>
                GROWTH, MEASURED.
              </span>

              <h2>
                Turn potential
                <br />
                into progress.
              </h2>

              <p>
                One connected space for people,
                performance and possibility.
              </p>

            </div>

          </div>

        </div>

      ) : (

        /* ========================================
           PAGE 2 — EMAIL OTP VERIFICATION
        ======================================== */

        <div className="reg-otp-page">

          <div className="reg-otp-card">

            {/* THEME SWITCH */}
            <div className="reg-otp-theme">
              {themeButton}
            </div>

            {/* COMPANY LOGO */}

            <div className="reg-otp-logo">
              <BrandLogo />
            </div>

            {/* EMAIL ICON */}

            <div className="reg-mail-icon">

              <svg
                width="36"
                height="36"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >

                <rect
                  x="3"
                  y="5"
                  width="18"
                  height="14"
                  rx="3"
                />

                <path d="M3 7L12 13L21 7" />

              </svg>

            </div>

            {/* OTP HEADING */}

            <h1 className="reg-otp-title">
              Verify your email
            </h1>

            <p className="reg-otp-description">

              We have sent a 6-digit verification
              code to

              <strong className="reg-otp-email">
                {form.email.trim()}
              </strong>

            </p>

            {/* OTP FORM */}

            <form
              onSubmit={e => {
                e.preventDefault();
                verifyAndRegister(otp.join(''));
              }}
            >

              {/* SIX OTP BOXES */}

              <div
                className="reg-otp-boxes"
                role="group"
                aria-label="Six-digit verification code"
              >

                {otp.map((digit, index) => (

                  <input
                    key={index}

                    ref={element => {
                      otpRefs.current[index] = element;
                    }}

                    type="text"
                    inputMode="numeric"

                    autoComplete={
                      index === 0
                        ? 'one-time-code'
                        : 'off'
                    }

                    aria-label={
                      'OTP digit ' + (index + 1)
                    }

                    className={
                      error
                        ? 'reg-invalid'
                        : digit
                          ? 'reg-filled'
                          : ''
                    }

                    value={digit}

                    maxLength={index === 0 ? 6 : 1}

                    readOnly={Boolean(loading)}

                    onFocus={e => {
                      e.target.select();
                    }}

                    onChange={e => {
                      handleOtpChange(
                        index,
                        e.target.value
                      );
                    }}

                    onKeyDown={e => {
                      handleOtpKeyDown(index, e);
                    }}

                    onPaste={handleOtpPaste}

                  />

                ))}

              </div>

              {/* OTP STATUS MESSAGE */}

              <div
                className="reg-otp-message"
                aria-live="polite"
              >

                {error ? (

                  <p className="reg-error">
                    {error}
                  </p>

                ) : success ? (

                  <p className="reg-success">
                    {success}
                  </p>

                ) : (

                  <p className="reg-otp-expiry">
                    Your verification code expires in 5 minutes.
                  </p>

                )}

              </div>

              {/* VERIFY BUTTON */}

              <button
                type="submit"
                className="reg-submit"
                disabled={
                  Boolean(loading) ||
                  otp.some(digit => !digit)
                }
              >

                {loading === 'verify'
                  ? 'Verifying OTP...'
                  : loading === 'register'
                    ? 'Submitting application...'
                    : 'Verify & Continue →'}

              </button>

            </form>

            {/* RESEND OTP */}

            <div className="reg-resend">

              <span>
                Didn't receive the code?
              </span>

              <button
                type="button"
                className="reg-text-button"
                onClick={resendOtp}
                disabled={
                  timer > 0 ||
                  Boolean(loading)
                }
              >

                {loading === 'resend'
                  ? 'Sending...'
                  : timer > 0
                    ? `Resend in ${timer}s`
                    : 'Resend OTP'}

              </button>

            </div>

            {/* BACK TO APPLICATION */}

            <div className="reg-edit">

              <button
                type="button"
                className="reg-text-button"
                onClick={editApplication}
                disabled={Boolean(loading)}
              >

                ← Edit application

              </button>

            </div>
          </div>
        </div>

      )}

    </div>
  );
}

// ========================================
// APPLICATION SHELL
// ========================================

function Shell() {
  const { user, logout } = useAuth();

  const [collapsed, setCollapsed] = React.useState(false);

  // ========================================
  // ROLE-BASED NAVIGATION
  // ========================================

  const nav = [
    ['Overview', '/', LayoutDashboard],

    // Administrative and mentor workspaces
    ...(['admin', 'supervisor'].includes(user.role)
      ? [
        ['Intern registry', '/interns', Users],
        ['Reviews', '/reviews', ClipboardCheck],
        ['Performance', '/performance', ChartNoAxesCombined]
      ]
      : []),

    // Shared scheduling workspace
    ...(user.role !== 'company'
      ? [['Interviews & calendar', '/calendar', CalendarDays]]
      : []),

    // Intern navigation
    ...(user.role === 'intern'
      ? [
        ['Approval letters', '/letters', FileText],
        ['My progress', '/progress', ChartNoAxesCombined],
        ['Mentor chat', '/mentor-chat', Bell],
        ['Profile & voice', '/profile-media', Users],
        ['Professional ID', '/identity-card', CreditCard],
        ['My Documents', '/documents', FileText],
        ['My performance', '/performance', ChartNoAxesCombined]
      ]
      : []),

    // Admin navigation
    ...(user.role === 'admin'
      ? [
        ['Allocation & companies', '/admin/platform', Building2],
        ['System settings', '/admin/settings', Settings],
        ['Approval letter settings', '/admin/letter-settings', FileText],
        ['Interview question bank', '/interviews/questions', ClipboardCheck],
        ['Document Verification', '/admin/documents', ClipboardCheck]
      ]
      : []),

    // Supervisor navigation
    ...(user.role === 'supervisor'
      ? [
        ['Mentor desk', '/mentor-desk', ClipboardCheck],
        ['Document Verification', '/admin/documents', ClipboardCheck]
      ]
      : []),

    // Company navigation
    ...(user.role === 'company'
      ? [
        ['Company workspace', '/company', BriefcaseBusiness]
      ]
      : [])
  ];

  return (
    <div className={`app-shell ${collapsed ? 'collapsed' : ''}`}>

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="brand">
          <BrandLogo />
        </div>

        <div className="side-label">WORKSPACE</div>

        {nav.map(([label, path, Icon]) => (
          <Link
            key={path}
            to={path}
            className="nav-link"
          >
            <Icon size={18} />
            <span>{label}</span>
          </Link>
        ))}

        <div className="sidebar-bottom">

          <div className="user-chip">
            <div className="avatar">
              {user.name?.[0]}
            </div>

            <div>
              <b>{user.name}</b>
              <small>{user.role}</small>
            </div>
          </div>

          <button
            className="nav-link logout"
            onClick={logout}
          >
            <LogOut size={18} />
            <span>Sign out</span>
          </button>

        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="main-area">

        {/* TOP NAVBAR */}

        <header className="topbar">

          <div>
            <span className="breadcrumb">Workspace /</span>

            <b>
              {user.role === 'admin'
                ? 'Administration'
                : user.role === 'supervisor'
                  ? 'Mentor workspace'
                  : user.role === 'company'
                    ? 'Company portal'
                    : user.role === 'interviewer'
                      ? 'Interviewer workspace'
                      : 'Intern portal'}
            </b>
          </div>

          <div className="top-actions">

            <span className="online-dot" />
            <span>Workspace active</span>

            {user.role !== 'company' && (
              <Link to="/calendar" className="icon-btn" title="Open calendar" aria-label="Open calendar">
                <CalendarDays size={17} />
              </Link>
            )}

            <ThemeToggle />

            <NotificationCenter />

            <div className="avatar">
              {user.name?.[0]}
            </div>

          </div>
        </header>

        {/* PAGE ROUTES */}

        <div className="content">

          <Routes>

            {/* DASHBOARD */}

            <Route
              path="/"
              element={<Dashboard />}
            />

            {/* INTERN REGISTRY */}

            <Route
              path="/interns"
              element={
                ['admin', 'supervisor'].includes(user.role)
                  ? <Interns />
                  : <Navigate to="/" replace />
              }
            />

            <Route
              path="/interns/:id"
              element={
                ['admin', 'supervisor'].includes(user.role)
                  ? <InternDetail />
                  : <Navigate to="/" replace />
              }
            />

            {/* REVIEWS */}

            <Route
              path="/reviews"
              element={
                user.role !== 'company'
                  ? <Reviews />
                  : <Navigate to="/" replace />
              }
            />

            {/* PERFORMANCE */}

            <Route
              path="/performance"
              element={
                user.role !== 'company'
                  ? <Performance />
                  : <Navigate to="/" replace />
              }
            />

            {/* INTERN PROFILE */}

            <Route
              path="/profile-media"
              element={
                user.role === 'intern'
                  ? <InternMediaProfile />
                  : <Navigate to="/" replace />
              }
            />

            {/* INTERN PROGRESS */}

            <Route
              path="/progress"
              element={
                user.role === 'intern'
                  ? <ProgressPage />
                  : <Navigate to="/" replace />
              }
            />

            {/* ADMIN PLATFORM */}

            <Route
              path="/admin/platform"
              element={
                user.role === 'admin'
                  ? <AdminPlatform />
                  : <Navigate to="/" replace />
              }
            />

            {/* SYSTEM SETTINGS */}

            <Route
              path="/admin/settings"
              element={
                user.role === 'admin'
                  ? <AdminSettings />
                  : <Navigate to="/" replace />
              }
            />

            {/* ADMIN APPROVAL LETTER SETTINGS */}

            <Route
              path="/admin/letter-settings"
              element={
                user.role === 'admin'
                  ? <LetterSettings />
                  : <Navigate to="/" replace />
              }
            />

            {/* INTERN PERSONAL APPROVAL LETTER */}

            <Route
              path="/letters"
              element={
                user.role === 'intern'
                  ? <Letters />
                  : <Navigate to="/" replace />
              }
            />

            {/* ADMIN INTERVIEW QUESTION BANK */}

            <Route
              path="/interviews/questions"
              element={user.role === 'admin' ? <InterviewQuestions /> : <Navigate to="/" replace />}
            />

            {/* INTERVIEW & CALENDAR WORKSPACE */}

            <Route
              path="/calendar"
              element={
                user.role !== 'company'
                  ? <InterviewCalendar user={user} />
                  : <Navigate to="/" replace />
              }
            />

            {/* COMPANY WORKSPACE */}

            <Route
              path="/company"
              element={
                user.role === 'company'
                  ? <CompanyWorkspace />
                  : <Navigate to="/" replace />
              }
            />

            {/* MENTOR DESK */}

            <Route
              path="/mentor-desk"
              element={
                user.role === 'supervisor'
                  ? <MentorWorkspace />
                  : <Navigate to="/" replace />
              }
            />

            {/* INTERN MENTOR CHAT */}

            <Route
              path="/mentor-chat"
              element={
                user.role === 'intern'
                  ? <InternMentorChat />
                  : <Navigate to="/" replace />
              }
            />

            <Route
              path="/mentor-chat/:internId"
              element={
                ['intern', 'supervisor', 'admin'].includes(user.role)
                  ? <MentorChat />
                  : <Navigate to="/" replace />
              }
            />

            {/* PROFESSIONAL ID */}

            <Route
              path="/identity-card"
              element={
                user.role === 'intern'
                  ? <IdentityCard user={user} />
                  : <Navigate to="/" replace />
              }
            />

            {/* DOCUMENTS */}

            <Route
              path="/documents"
              element={
                user.role === 'intern'
                  ? <Documents />
                  : <Navigate to="/" replace />
              }
            />

            {/* DOCUMENT VERIFICATION */}

            <Route
              path="/admin/documents"
              element={
                ['admin', 'supervisor'].includes(user.role)
                  ? <AdminDocuments />
                  : <Navigate to="/" replace />
              }
            />

            {/* UNKNOWN ROUTES */}

            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />

          </Routes>

        </div>
      </main>
    </div>
  );
}

// ========================================
// INTERN MENTOR CHAT
// ========================================

function InternMentorChat() {
  const [id, setId] = React.useState('');

  React.useEffect(() => {
    api.get('/interns/me')
      .then(r => setId(r.data._id))
      .catch(() => setId(''));
  }, []);

  return id
    ? <MentorChatWrapper internId={id} />
    : <p className="muted">Your intern record is not available.</p>;
}

function MentorChatWrapper({ internId }) {
  const nav = useNavigate();

  React.useEffect(() => {
    nav(`/mentor-chat/${internId}`, {
      replace: true
    });
  }, [internId, nav]);

  return <div className="loading">Opening mentor chat…</div>;
}

// ========================================
// DASHBOARD
// ========================================

function Dashboard() {
  const { user } = useAuth();

  const [interns, setInterns] = React.useState([]);
  const [interviews, setInterviews] = React.useState([]);

  React.useEffect(() => {
    if (user.role === 'interviewer') {
      api.get('/interviews').then(r => setInterviews(r.data || [])).catch(() => { });
    }
    if (['admin', 'supervisor', 'intern'].includes(user.role)) {
      api.get('/interns')
        .then(r => setInterns(r.data))
        .catch(() => { });
    }
  }, [user.role]);

  const pending = interns.filter(
    i => i.status === 'pending'
  ).length;

  const approved = interns.filter(
    i => ['approved', 'active'].includes(i.status)
  ).length;

  if (user.role === 'interviewer') {
    const now = new Date();
    const upcoming = interviews.filter(item => new Date(item.startAt) >= now && !['cancelled', 'completed'].includes(item.status));
    const pending = interviews.filter(item => !item.assessment?.submittedAt && !['cancelled', 'absent'].includes(item.status));
    return (
      <>
        <PageHeader
          eyebrow="INTERVIEWER WORKSPACE"
          title={`Welcome, ${user.name.split(' ')[0]}`}
          subtitle="Review your assigned candidates, prepare for upcoming interviews and submit assessments."
          action={<Link to="/calendar" className="btn btn-primary">Open interview calendar</Link>}
        />
        <div className="stats-grid">
          <StatCard label="Assigned interviews" value={interviews.length} change="Your interview history" icon={CalendarDays} />
          <StatCard label="Upcoming" value={upcoming.length} change="Scheduled appointments" icon={Clock3} />
          <StatCard label="Pending assessments" value={pending.length} change="Require your review" icon={ClipboardCheck} />
          <StatCard label="Completed" value={interviews.filter(item => item.status === 'completed').length} change="Submitted interviews" icon={CheckCircle2} />
        </div>
        <section className="panel">
          <div className="panel-title"><div><span className="eyebrow">MY SCHEDULE</span><h3>Assigned interviews</h3></div><Link to="/calendar">Open calendar →</Link></div>
          <DataTable
            rows={interviews}
            columns={[
              { key: 'candidate', label: 'Candidate', render: row => <div className="person-cell"><div className="avatar">{row.candidate?.fullName?.[0] || 'C'}</div><div><b>{row.candidate?.fullName || 'Candidate'}</b><small>{row.candidate?.email || '—'}</small></div></div> },
              { key: 'startAt', label: 'Date & time', render: row => new Date(row.startAt).toLocaleString('en-IN', { timeZone: row.timezone || 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) },
              { key: 'industry', label: 'Industry' },
              { key: 'status', label: 'Status', render: row => <StatusBadge status={row.status} /> }
            ]}
          />
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="OVERVIEW"
        title={`Good day, ${user.name.split(' ')[0]}`}
        subtitle="Here’s what’s happening across your internship program."
        action={
          user.role === 'admin'
            ? (
              <Link to="/interns" className="btn btn-primary">
                <Plus size={16} />
                Review applications
              </Link>
            )
            : null
        }
      />

      <div className="hero-banner">
        <div>
          <span className="hero-tag">YOUR PEOPLE. THEIR POTENTIAL.</span>

          <h2>
            Progress happens
            <br />
            one milestone at a time.
          </h2>

          <p>
            Track growth, keep conversations moving and celebrate every win.
          </p>
        </div>

        <Scene />

        <div className="hero-orb-label">
          INTERN
          <br />
          GROWTH
        </div>
      </div>

      {user.role !== 'intern' && (
        <div className="stats-grid">
          <StatCard
            label="Total interns"
            value={interns.length}
            change="Registered in the program"
            icon={Users}
          />

          <StatCard
            label="Awaiting review"
            value={pending}
            change="Applications to review"
            icon={Clock3}
          />

          <StatCard
            label="Approved / active"
            value={approved}
            change="Moving forward"
            icon={CheckCircle2}
          />

          <StatCard
            label="Completed"
            value={interns.filter(i => i.status === 'completed').length}
            change="Finished internships"
            icon={BriefcaseBusiness}
          />
        </div>
      )}

      <div
        className={
          user.role === 'intern'
            ? 'dashboard-grid dashboard-grid-intern'
            : 'dashboard-grid'
        }
      >

        <section className="panel">
          <div className="panel-title">
            <div>
              <span className="eyebrow">PROGRAM HEALTH</span>
              <h3>Intern performance trend</h3>
            </div>

            <span className="pill">Illustrative trend</span>
          </div>

          <PerformanceTrend />
        </section>

        {user.role !== 'intern' && (
          <section className="panel">
            <div className="panel-title">
              <div>
                <span className="eyebrow">LATEST ACTIVITY</span>
                <h3>Recent applications</h3>
              </div>

              <Link to="/interns">View all →</Link>
            </div>

            {interns.slice(0, 5).map(i => (
              <Link
                to={`/interns/${i._id}`}
                className="activity-row"
                key={i._id}
              >
                <div className="avatar">
                  {i.fullName?.[0]}
                </div>

                <div>
                  <b>{i.fullName}</b>
                  <small>{i.college || 'College not added'}</small>
                </div>

                <StatusBadge status={i.status} />
              </Link>
            ))}

            {!interns.length && (
              <p className="muted">No applications yet.</p>
            )}
          </section>
        )}

      </div>
    </>
  );
}

// ========================================
// INTERN REGISTRY
// ========================================

function Interns() {
  const [rows, setRows] = React.useState([]);

  const load = () => {
    api.get('/interns')
      .then(r => setRows(r.data))
      .catch(() => { });
  };

  React.useEffect(() => {
    load();
  }, []);

  return (
    <>
      <PageHeader
        eyebrow="PEOPLE"
        title="Intern registry"
        subtitle="A single view of applications, active interns and completed placements."
      />

      <div className="filter-row">
        <span className="pill">
          {rows.length} total records
        </span>

        <span className="muted">
          Search, open a profile, and manage the internship lifecycle.
        </span>
      </div>

      <DataTable
        rows={rows}
        columns={[
          {
            key: 'fullName',
            label: 'Intern',
            render: r => (
              <div className="person-cell">
                <div className="avatar">
                  {r.fullName?.[0]}
                </div>

                <div>
                  <b>{r.fullName}</b>
                  <small>{r.email}</small>
                </div>
              </div>
            )
          },
          { key: 'college', label: 'Institution' },
          { key: 'department', label: 'Department' },
          { key: 'industry', label: 'Industry' },
          {
            key: 'voiceIntroUrl',
            label: 'Voice intro',
            render: r => r.voiceIntroUrl
              ? <audio controls src={r.voiceIntroUrl} />
              : <span>—</span>
          },
          {
            key: 'status',
            label: 'Status',
            render: r => <StatusBadge status={r.status} />
          },
          {
            key: 'createdAt',
            label: 'Applied',
            render: r => new Date(r.createdAt).toLocaleDateString()
          },
          {
            key: 'actions',
            label: 'Action',
            render: r => (
              <Link className="table-link" to={`/interns/${r._id}`}>
                Open profile →
              </Link>
            )
          }
        ]}
      />
    </>
  );
}

// ========================================
// INTERN DETAIL
// ========================================

function InternDetail() {
  const { id } = useParams();
  const { user } = useAuth();

  const [intern, setIntern] = React.useState(null);
  const [comments, setComments] = React.useState([]);
  const [reviews, setReviews] = React.useState([]);
  const [note, setNote] = React.useState('');

  const load = () => {
    api.get(`/interns/${id}`)
      .then(r => setIntern(r.data));
  };

  React.useEffect(() => {
    load();

    api.get('/comments', { params: { internId: id } })
      .then(r => setComments(r.data))
      .catch(() => { });

    api.get('/reviews', { params: { internId: id } })
      .then(r => setReviews(r.data))
      .catch(() => { });
  }, [id]);

  if (!intern) {
    return <div className="loading">Loading intern profile…</div>;
  }

  const updateStatus = async status => {
    await api.patch(`/interns/${id}/status`, {
      status,
      adminNote: note
    });

    load();
  };

  const send = async body => {
    const { data } = await api.post('/comments', {
      internId: id,
      body
    });

    setComments(c => [...c, data]);
  };

  const avg = reviews.length
    ? reviews.reduce(
      (s, r) => s + Object.values(r.scores).reduce((a, b) => a + b, 0) / 5,
      0
    ) / reviews.length
    : 0;

  return (
    <>
      <PageHeader
        eyebrow="INTERN PROFILE"
        title={intern.fullName}
        subtitle={`${intern.course || 'Intern'} · ${intern.college || 'Institution not specified'}`}
        action={
          <Link className="btn btn-ghost" to="/interns">
            ← Registry
          </Link>
        }
      />

      <div className="detail-grid">

        <div className="main-stack">

          <section className="panel profile-panel">

            <div className="profile-head">
              <div className="profile-avatar">
                {intern.fullName?.[0]}
              </div>

              <div>
                <h2>{intern.fullName}</h2>

                <p>
                  {intern.email} · {intern.phone || 'Phone not added'}
                </p>

                <StatusBadge status={intern.status} />
              </div>
            </div>

            <div className="profile-fields">
              {[
                ['College', intern.college],
                ['Department', intern.department],
                ['Course', intern.course],
                [
                  'Start date',
                  intern.startDate
                    ? new Date(intern.startDate).toLocaleDateString()
                    : 'Not assigned'
                ],
                [
                  'End date',
                  intern.endDate
                    ? new Date(intern.endDate).toLocaleDateString()
                    : 'Not assigned'
                ],
                ['Skills', intern.skills?.join(', ') || 'Not added']
              ].map(([k, v]) => (
                <div key={k}>
                  <small>{k}</small>
                  <b>{v || '—'}</b>
                </div>
              ))}
            </div>

            {intern.applicationNote && (
              <div className="note-block">
                <b>Application note</b>
                <p>{intern.applicationNote}</p>
              </div>
            )}

          </section>

          <CommentPanel
            internId={id}
            comments={comments}
            onSend={send}
          />

        </div>

        <div className="side-stack">

          {user.role === 'admin' && (
            <section className="panel">
              <span className="eyebrow">ADMIN CONTROLS</span>

              <h3>Application decision</h3>

              <label>Internal note</label>

              <textarea
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="Add context for this decision..."
              />

              <div className="decision-buttons">
                <Button onClick={() => updateStatus('approved')}>
                  Approve
                </Button>

                <Button
                  variant="danger"
                  onClick={() => updateStatus('rejected')}
                >
                  Reject
                </Button>

                <Button
                  variant="secondary"
                  onClick={() => updateStatus('active')}
                >
                  Mark active
                </Button>
              </div>
            </section>
          )}

          <section className="panel">
            <span className="eyebrow">PERFORMANCE SNAPSHOT</span>

            <h3>Growth profile</h3>

            <div className="score-number">
              {avg.toFixed(1)}
              <small>/ 5</small>
            </div>

            <SkillRadar scores={reviews[0]?.scores} />

            <Link to="/reviews" className="table-link">
              Open review center →
            </Link>
          </section>

        </div>
      </div>
    </>
  );
}

// ========================================
// REVIEWS
// ========================================

function Reviews() {
  const { user } = useAuth();

  const [interns, setInterns] = React.useState([]);
  const [internId, setInternId] = React.useState('');

  const [scores, setScores] = React.useState({
    technical: 4,
    communication: 4,
    teamwork: 4,
    punctuality: 4,
    initiative: 4
  });

  const [feedback, setFeedback] = React.useState('');
  const [reviews, setReviews] = React.useState([]);

  const load = () => {
    api.get('/interns')
      .then(r => setInterns(r.data))
      .catch(() => { });

    api.get('/reviews')
      .then(r => setReviews(r.data))
      .catch(() => { });
  };

  React.useEffect(() => {
    load();
  }, []);

  const submit = async e => {
    e.preventDefault();

    await api.post('/reviews', {
      internId,
      scores,
      feedback
    });

    setFeedback('');
    load();
  };

  return (
    <>
      <PageHeader
        eyebrow="DEVELOPMENT"
        title="Performance reviews"
        subtitle="Structured feedback that helps interns understand where they shine and where to grow."
      />

      <div className="detail-grid">

        <section className="panel">
          <span className="eyebrow">NEW REVIEW</span>

          <h3>Record a performance review</h3>

          {user.role === 'intern' ? (
            <p className="muted">
              Your supervisor or administrator can submit reviews.
            </p>
          ) : (
            <form onSubmit={submit}>
              <label>Intern</label>

              <select
                value={internId}
                onChange={e => setInternId(e.target.value)}
                required
              >
                <option value="">Choose an intern</option>

                {interns.map(i => (
                  <option key={i._id} value={i._id}>
                    {i.fullName}
                  </option>
                ))}
              </select>

              <div className="score-inputs">
                {Object.entries(scores).map(([key, value]) => (
                  <label key={key}>
                    {key}

                    <div>
                      <input
                        type="range"
                        min="1"
                        max="5"
                        value={value}
                        onChange={e =>
                          setScores({
                            ...scores,
                            [key]: Number(e.target.value)
                          })
                        }
                      />

                      <b>{value}/5</b>
                    </div>
                  </label>
                ))}
              </div>

              <label>Written feedback</label>

              <textarea
                value={feedback}
                onChange={e => setFeedback(e.target.value)}
                required
              />

              <Button>Save review</Button>
            </form>
          )}
        </section>

        <section className="panel">
          <span className="eyebrow">REVIEW HISTORY</span>

          <h3>Recent feedback</h3>

          {reviews.map(r => (
            <div className="review-row" key={r._id}>
              <b>
                {interns.find(i => i._id === r.intern)?.fullName || 'Intern'}

                <span>
                  {(Object.values(r.scores).reduce((a, b) => a + b, 0) / 5).toFixed(1)}/5
                </span>
              </b>

              <small>
                {r.reviewer?.name || 'Reviewer'} · {new Date(r.createdAt).toLocaleDateString()}
              </small>

              <p>{r.feedback}</p>

              {user.role === 'admin' && r.status !== 'approved' && (
                <Button
                  onClick={async () => {
                    await api.patch(`/reviews/${r._id}/approve`);
                    load();
                  }}
                >
                  Approve for public profile
                </Button>
              )}
            </div>
          ))}

          {!reviews.length && (
            <p className="muted">No reviews recorded yet.</p>
          )}
        </section>

      </div>
    </>
  );
}

// ========================================
// PERFORMANCE
// ========================================

function Performance() {
  const [reviews, setReviews] = React.useState([]);

  React.useEffect(() => {
    api.get('/reviews')
      .then(r => setReviews(r.data))
      .catch(() => { });
  }, []);

  const scores = reviews[0]?.scores || {
    technical: 4,
    communication: 4,
    teamwork: 4,
    punctuality: 4,
    initiative: 4
  };

  return (
    <>
      <PageHeader
        eyebrow="GROWTH & INSIGHTS"
        title="My performance"
        subtitle="Understand your progress across the skills that matter."
      />

      <div className="stats-grid">
        <StatCard
          label="Reviews received"
          value={reviews.length}
          change="Feedback checkpoints"
          icon={ClipboardCheck}
        />

        <StatCard
          label="Latest average"
          value={`${(Object.values(scores).reduce((a, b) => a + b, 0) / 5).toFixed(1)} / 5`}
          change="Across five skill areas"
          icon={ChartNoAxesCombined}
        />
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <span className="eyebrow">SKILL BALANCE</span>
          <h3>Performance spider graph</h3>
          <SkillRadar scores={scores} />
        </section>

        <section className="panel">
          <span className="eyebrow">PROGRESS OVER TIME</span>
          <h3>Performance trend</h3>
          <PerformanceTrend />

          <p className="muted tiny">
            Trend line is a sample visual until enough dated reviews are available.
          </p>
        </section>
      </div>
    </>
  );
}

// ========================================
// INTERN APPROVAL LETTER VIEWER
// ========================================

function Letters() {
  const { user } = useAuth();

  const [letter, setLetter] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    const loadLetter = async () => {
      try {
        const { data } = await api.get('/letters/me');
        setLetter(data);
      } catch (err) {
        if (err.response?.status === 404) {
          setLetter(null);
        } else {
          setError(
            err.response?.data?.message ||
            'Unable to load your approval letter.'
          );
        }
      } finally {
        setLoading(false);
      }
    };

    loadLetter();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        Loading your approval letter...
      </div>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="DOCUMENTS"
        title="My Approval Letter"
        subtitle="View and download your official internship approval letter."
      />

      <section className="panel">

        {!letter ? (
          <div className="empty-state">
            <Clock3 size={32} />

            <h3>No approval letter available</h3>

            <p className="muted">
              Your approval letter will appear here once it has been issued.
            </p>
          </div>
        ) : (
          <div className="letter-paper" id="approval-letter">

            <div className="letter-brand">
              {letter.branding?.organizationName || 'Saandrone'}

              <span>
                {letter.branding?.tagline || 'PEOPLE & PERFORMANCE'}
              </span>
            </div>

            {letter.branding?.logoUrl && (
              <img
                src={letter.branding.logoUrl}
                alt="Organization logo"
                className="letter-logo"
              />
            )}

            <h2>
              {letter.title || 'INTERNSHIP APPROVAL LETTER'}
            </h2>

            <p>
              Letter No: {letter.letterNo}
            </p>

            <p>
              Date: {new Date(letter.issuedAt).toLocaleDateString()}
            </p>

            {letter.subject && (
              <p>
                <b>Subject: {letter.subject}</b>
              </p>
            )}

            <p>Dear {letter.internSnapshot?.fullName || user.name},</p>

            <p style={{ whiteSpace: 'pre-wrap' }}>
              {letter.body}
            </p>

            <p>
              Yours sincerely,
              <br />
              <br />

              {letter.branding?.signatureUrl && (
                <img
                  src={letter.branding.signatureUrl}
                  alt="Authorized signature"
                  className="letter-signature"
                />
              )}

              <br />

              <b>
                {letter.branding?.signatoryName ||
                  letter.issuedBy?.name ||
                  'Administration'}
              </b>

              <br />

              {letter.branding?.designation ||
                'Internship Program Administrator'}

              <br />

              {letter.branding?.tagline || ''}

              <br />

              {letter.branding?.address || ''}
            </p>

            <Button
              variant="secondary"
              onClick={() => {
                const printContent = document.getElementById('approval-letter');

                if (!printContent) {
                  alert('Approval letter not found.');
                  return;
                }

                window.print();
              }}
            >
              Print / Save as PDF
            </Button>

          </div>
        )}

        {error && <p className="error">{error}</p>}

      </section>
    </>
  );
}

export default App;
