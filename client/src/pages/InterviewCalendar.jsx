import React from 'react';
import {
  CalendarDays, ChevronLeft, ChevronRight, Plus, Clock3, Video, MapPin,
  UserRound, Users, X, CheckCircle2, AlertCircle, ClipboardCheck, Mail,
  BriefcaseBusiness, CalendarClock, RefreshCw
} from 'lucide-react';
import api from '../api';
import InterviewSlotBooking from '../components/InterviewSlotBooking';
import { Button, PageHeader, StatusBadge } from '../components/UI';
import '../styles/interview-calendar.css';

const pad = value => String(value).padStart(2, '0');
const asDateInput = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const asTimeInput = date => `${pad(date.getHours())}:${pad(date.getMinutes())}`;
const localDateTimeInput = (date = new Date()) => `${asDateInput(date)}T${asTimeInput(date)}`;

function dateTimeInZoneToIso(value, timezone) {
  if (!value) return '';
  const [datePart, timePart] = value.split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);
  const guess = new Date(Date.UTC(year, month - 1, day, hour, minute));
  const getOffset = instant => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    }).formatToParts(instant).reduce((acc, part) => {
      if (part.type !== 'literal') acc[part.type] = Number(part.value);
      return acc;
    }, {});
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - instant.getTime();
  };
  const offset = getOffset(guess);
  let result = new Date(guess.getTime() - offset);
  const correctedOffset = getOffset(result);
  result = new Date(guess.getTime() - correctedOffset);
  return result.toISOString();
}
function formatDate(date, timezone = 'Asia/Kolkata', options = {}) {
  try {
    return new Intl.DateTimeFormat('en-IN', { timeZone: timezone, ...options }).format(new Date(date));
  } catch {
    return new Date(date).toLocaleString('en-IN');
  }
}
function startOfWeek(date) {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  value.setDate(value.getDate() - ((value.getDay() + 6) % 7));
  return value;
}
function sameDay(a, b) {
  const x = new Date(a), y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
}
function titleForItem(item) {
  return item.kind === 'interview' ? item.candidate?.fullName || 'Interview' : item.title;
}
function getItemDate(item) { return new Date(item.startAt); }

const blankInterview = () => ({
  candidateId: '', interviewerId: '', startAt: localDateTimeInput(new Date(Date.now() + 86400000)),
  endAt: localDateTimeInput(new Date(Date.now() + 86400000 + 30 * 60000)), timezone: 'Asia/Kolkata', questionIds: [],
  mode: 'online', meetingLink: '', location: '', instructions: '', industry: '', degree: '', course: ''
});
const blankEvent = () => ({
  title: '', description: '', eventType: 'general', startAt: localDateTimeInput(new Date(Date.now() + 86400000)),
  endAt: localDateTimeInput(new Date(Date.now() + 86400000 + 60 * 60000)), timezone: 'Asia/Kolkata',
  location: '', meetingLink: '', instructions: '', visibility: 'workspace', priority: 'normal'
});

export default function InterviewCalendar({ user }) {
  const canSchedule = ['admin', 'supervisor'].includes(user?.role);
  const isAdmin = user?.role === 'admin';
  const isInterviewer = user?.role === 'interviewer';
  const [cursor, setCursor] = React.useState(() => new Date());
  const [selectedDate, setSelectedDate] = React.useState(() => new Date());
  const [view, setView] = React.useState('month');
  const [items, setItems] = React.useState([]);
  const [interns, setInterns] = React.useState([]);
  const [interviewers, setInterviewers] = React.useState([]);
  const [questions, setQuestions] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [showInterviewForm, setShowInterviewForm] = React.useState(false);
  const [showEventForm, setShowEventForm] = React.useState(false);
  const [showInterviewerForm, setShowInterviewerForm] = React.useState(false);
  const [interviewForm, setInterviewForm] = React.useState(blankInterview);
  const [eventForm, setEventForm] = React.useState(blankEvent);
  const [interviewerForm, setInterviewerForm] = React.useState({ name: '', email: '', password: '', designation: '', department: '' });
  const [activeItem, setActiveItem] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const [assessment, setAssessment] = React.useState({ communication: 3, technical: 3, industryKnowledge: 3, problemSolving: 3, professionalBehaviour: 3, overallPerformance: 3, strengths: '', improvementAreas: '', comments: '', recommendation: 'recommended', responses: [] });

  const range = React.useMemo(() => {
    let from, to;
    if (view === 'day') {
      from = new Date(selectedDate); from.setHours(0, 0, 0, 0);
      to = new Date(from); to.setDate(to.getDate() + 1);
    } else if (view === 'week') {
      from = startOfWeek(selectedDate); to = new Date(from); to.setDate(to.getDate() + 7);
    } else {
      from = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
      from = startOfWeek(from);
      to = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
      to = startOfWeek(to); to.setDate(to.getDate() + 7);
    }
    return { from, to };
  }, [cursor, selectedDate, view]);

  const load = React.useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = { from: range.from.toISOString(), to: range.to.toISOString() };
      const { data } = await api.get('/calendar', { params });
      const merged = [
        ...(data.interviews || []).map(item => ({ ...item, kind: 'interview' })),
        ...(data.events || []).map(item => ({ ...item, kind: 'event' }))
      ];
      setItems(merged);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load calendar events.');
    } finally { setLoading(false); }
  }, [range.from, range.to]);

  React.useEffect(() => { load(); }, [load]);
  React.useEffect(() => {
    let cancelled = false;
    async function loadOptions() {
      if (canSchedule) {
        try {
          const [internResult, interviewerResult, questionResult] = await Promise.all([
            api.get('/interns'),
            api.get('/interviews/interviewers'),
            api.get('/interviews/questions')
          ]);
          if (!cancelled) { setInterns(internResult.data || []); setInterviewers(interviewerResult.data || []); setQuestions(questionResult.data || []); }
        } catch (err) {
          if (!cancelled) setError(err.response?.data?.message || 'Unable to load candidates or interviewers.');
        }
      }
    }
    loadOptions();
    return () => { cancelled = true; };
  }, [canSchedule]);

  React.useEffect(() => {
    if (!activeItem || activeItem.kind !== 'interview') return;
    const existing = activeItem.assessment || {};
    const responses = activeItem.questions?.map(question => {
      const prior = existing.responses?.find(row => String(row.questionId) === String(question.questionId));
      return prior || {
        questionId: String(question.questionId || ''), questionTitle: question.title,
        covered: false, score: 0, maxMarks: question.maxMarks || 0, observations: '',
        pointScores: (question.evaluationPoints || []).map(point => ({ label: point.label, score: 0, maxMarks: point.maxMarks || 0, rating: '', comment: '' }))
      };
    }) || [];
    setAssessment(current => ({
      ...current, ...existing, responses,
      communication: existing.communication ?? 3,
      technical: existing.technical ?? 3,
      industryKnowledge: existing.industryKnowledge ?? 3,
      problemSolving: existing.problemSolving ?? 3,
      professionalBehaviour: existing.professionalBehaviour ?? 3,
      overallPerformance: existing.overallPerformance ?? 3,
      recommendation: existing.recommendation || 'recommended'
    }));
  }, [activeItem]);

  const days = React.useMemo(() => {
    if (view === 'day') return [new Date(selectedDate)];
    const first = view === 'week' ? startOfWeek(selectedDate) : startOfWeek(new Date(cursor.getFullYear(), cursor.getMonth(), 1));
    const count = view === 'week' ? 7 : 42;
    return Array.from({ length: count }, (_, index) => {
      const d = new Date(first); d.setDate(first.getDate() + index); return d;
    });
  }, [cursor, selectedDate, view]);
  const selectedItems = items.filter(item => sameDay(item.startAt, selectedDate)).sort((a, b) => new Date(a.startAt) - new Date(b.startAt));

  const movePeriod = direction => {
    if (view === 'day') { const next = new Date(selectedDate); next.setDate(next.getDate() + direction); setSelectedDate(next); setCursor(next); }
    else if (view === 'week') { const next = new Date(selectedDate); next.setDate(next.getDate() + 7 * direction); setSelectedDate(next); setCursor(next); }
    else { const next = new Date(cursor); next.setMonth(next.getMonth() + direction); setCursor(next); setSelectedDate(new Date(next.getFullYear(), next.getMonth(), Math.min(selectedDate.getDate(), new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()))); }
  };

  const submitInterview = async event => {
    event.preventDefault(); setSaving(true); setError('');
    try {
      await api.post('/interviews', {
        ...interviewForm,
        startAt: dateTimeInZoneToIso(interviewForm.startAt, interviewForm.timezone),
        endAt: dateTimeInZoneToIso(interviewForm.endAt, interviewForm.timezone)
      });
      setShowInterviewForm(false); setInterviewForm(blankInterview()); await load();
    } catch (err) { setError(err.response?.data?.message || 'Unable to schedule interview.'); }
    finally { setSaving(false); }
  };
  const submitEvent = async event => {
    event.preventDefault(); setSaving(true); setError('');
    try {
      await api.post('/calendar/events', {
        ...eventForm,
        startAt: dateTimeInZoneToIso(eventForm.startAt, eventForm.timezone),
        endAt: dateTimeInZoneToIso(eventForm.endAt, eventForm.timezone)
      });
      setShowEventForm(false); setEventForm(blankEvent()); await load();
    } catch (err) { setError(err.response?.data?.message || 'Unable to create calendar event.'); }
    finally { setSaving(false); }
  };
  const createInterviewer = async event => {
    event.preventDefault(); setSaving(true); setError('');
    try {
      await api.post('/interviews/interviewers', interviewerForm);
      setShowInterviewerForm(false); setInterviewerForm({ name: '', email: '', password: '', designation: '', department: '' });
      const { data } = await api.get('/interviews/interviewers'); setInterviewers(data || []);
    } catch (err) { setError(err.response?.data?.message || 'Unable to create interviewer account.'); }
    finally { setSaving(false); }
  };
  const updateInterviewStatus = async status => {
    if (!activeItem || activeItem.kind !== 'interview') return;
    setSaving(true);
    try {
      await api.patch(`/interviews/${activeItem._id}/status`, { status });
      setActiveItem(null); await load();
    } catch (err) { setError(err.response?.data?.message || 'Unable to update interview status.'); }
    finally { setSaving(false); }
  };
  const saveAssessment = async submit => {
    if (!activeItem || activeItem.kind !== 'interview') return;
    setSaving(true);
    try {
      await api.put(`/interviews/${activeItem._id}/assessment`, { ...assessment, submit });
      setActiveItem(null); await load();
    } catch (err) { setError(err.response?.data?.message || 'Unable to save assessment.'); }
    finally { setSaving(false); }
  };
  const cancelEvent = async () => {
    if (!activeItem || activeItem.kind !== 'event') return;
    setSaving(true);
    try { await api.patch(`/calendar/events/${activeItem._id}`, { status: 'cancelled' }); setActiveItem(null); await load(); }
    catch (err) { setError(err.response?.data?.message || 'Unable to cancel event.'); }
    finally { setSaving(false); }
  };

  const monthTitle = cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const periodTitle = view === 'day'
    ? selectedDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
    : view === 'week'
      ? `${days[0]?.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${days[6]?.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
      : monthTitle;

  return (
    <div className="interview-calendar-page">
      <PageHeader
        eyebrow="SCHEDULING & INTERVIEWS"
        title="Interview calendar"
        subtitle="Plan interviews, coordinate interviewers and keep every candidate informed."
        action={canSchedule ? <div className="calendar-header-actions"><Button onClick={() => setShowEventForm(true)} variant="secondary"><CalendarClock size={16} /> New event</Button><Button onClick={() => setShowInterviewForm(true)}><Plus size={16} /> Schedule interview</Button></div> : null}
      />

      <div className="calendar-summary-grid">
        <div className="calendar-summary-card"><span>Visible appointments</span><strong>{items.length}</strong><CalendarDays size={20} /></div>
        <div className="calendar-summary-card"><span>Upcoming interviews</span><strong>{items.filter(x => x.kind === 'interview' && new Date(x.startAt) >= new Date() && !['cancelled', 'completed'].includes(x.status)).length}</strong><Clock3 size={20} /></div>
        <div className="calendar-summary-card"><span>Completed</span><strong>{items.filter(x => x.kind === 'interview' && x.status === 'completed').length}</strong><CheckCircle2 size={20} /></div>
        <div className="calendar-summary-card"><span>Events</span><strong>{items.filter(x => x.kind === 'event').length}</strong><CalendarClock size={20} /></div>
      </div>

      {error && <div className="calendar-alert"><AlertCircle size={17} />{error}<button onClick={() => setError('')} aria-label="Dismiss"><X size={15} /></button></div>}

      <div className="calendar-layout">
        <section className="calendar-main panel">
          <div className="calendar-toolbar">
            <div className="calendar-period-controls">
              <button className="calendar-icon-button" onClick={() => movePeriod(-1)} aria-label="Previous"><ChevronLeft size={18} /></button>
              <button className="calendar-today" onClick={() => { setCursor(new Date()); setSelectedDate(new Date()); }}>Today</button>
              <button className="calendar-icon-button" onClick={() => movePeriod(1)} aria-label="Next"><ChevronRight size={18} /></button>
              <h3>{periodTitle}</h3>
            </div>
            <div className="calendar-view-switch">
              {['month', 'week', 'day'].map(option => <button key={option} className={view === option ? 'active' : ''} onClick={() => setView(option)}>{option}</button>)}
            </div>
          </div>
          <div className={`calendar-grid ${view === 'day' ? 'one-day' : view === 'week' ? 'week-view' : ''}`}>
            {view !== 'day' && ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => <div className="calendar-weekday" key={day}>{day}</div>)}
            {days.map(day => {
              const dayItems = items.filter(item => sameDay(item.startAt, day)).sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
              const inMonth = day.getMonth() === cursor.getMonth();
              return (
                <button type="button" key={day.toISOString()} className={`calendar-day ${sameDay(day, selectedDate) ? 'selected' : ''} ${sameDay(day, new Date()) ? 'today' : ''} ${view === 'month' && !inMonth ? 'outside' : ''}`} onClick={() => setSelectedDate(new Date(day))}>
                  <span className="calendar-day-number">{day.getDate()}</span>
                  <span className="calendar-day-items">
                    {dayItems.slice(0, view === 'month' ? 3 : 8).map(item => <span key={`${item.kind}-${item._id}`} className={`calendar-event-chip ${item.kind} ${item.status || ''}`} onClick={event => { event.stopPropagation(); setActiveItem(item); }} title={titleForItem(item)}><b>{formatDate(item.startAt, item.timezone, { hour: '2-digit', minute: '2-digit' })}</b> {titleForItem(item)}</span>)}
                    {dayItems.length > (view === 'month' ? 3 : 8) && <span className="calendar-more">+{dayItems.length - (view === 'month' ? 3 : 8)} more</span>}
                  </span>
                </button>
              );
            })}
          </div>
          {loading && <div className="calendar-loading"><RefreshCw size={16} className="spin" /> Loading calendar…</div>}
        </section>

        <aside className="calendar-side panel">
          <div className="calendar-side-heading"><div><span className="eyebrow">AGENDA</span><h3>{selectedDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</h3></div><span className="calendar-count">{selectedItems.length}</span></div>
          {selectedItems.length ? selectedItems.map(item => (
            <button type="button" className="agenda-item" key={`${item.kind}-${item._id}`} onClick={() => setActiveItem(item)}>
              <span className={`agenda-marker ${item.kind}`} />
              <span className="agenda-content"><b>{titleForItem(item)}</b><small>{formatDate(item.startAt, item.timezone, { hour: '2-digit', minute: '2-digit' })} · {item.kind === 'interview' ? `Interview · ${item.interviewer?.name || 'Interviewer'}` : item.eventType || 'Event'}</small></span>
              <ChevronRight size={16} />
            </button>
          )) : <div className="calendar-empty"><CalendarDays size={26} /><b>Nothing scheduled</b><span>There are no events for this date.</span></div>}
          <div className="calendar-legend"><span><i className="interview" /> Interviews</span><span><i className="event" /> Events</span></div>
          {['intern', 'interviewer'].includes(user?.role) && (
            <InterviewSlotBooking
              user={user}
              selectedDate={selectedDate}
              onRefresh={load}
            />
          )}
          {isAdmin && <div className="calendar-interviewer-admin"><div><b>Interviewer accounts</b><small>{interviewers.length} registered</small></div><Button variant="secondary" onClick={() => setShowInterviewerForm(true)}><Plus size={14} /> Add</Button></div>}
          {canSchedule && <p className="calendar-hint">Choose a date to see its agenda. Double-check availability before confirming a schedule.</p>}
        </aside>
      </div>

      {showInterviewForm && <div className="calendar-modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setShowInterviewForm(false); }}><form className="calendar-modal panel" onSubmit={submitInterview}>
        <div className="calendar-modal-header"><div><span className="eyebrow">INTERVIEW SETUP</span><h3>Schedule an interview</h3></div><button type="button" className="calendar-icon-button" onClick={() => setShowInterviewForm(false)}><X size={18} /></button></div>
        <div className="calendar-form-grid">
          <label>Candidate<select required value={interviewForm.candidateId} onChange={e => { const candidate = interns.find(x => x._id === e.target.value); setInterviewForm(v => ({ ...v, candidateId: e.target.value, industry: candidate?.industry || '', course: candidate?.course || '' })); }}><option value="">Select candidate</option>{interns.map(x => <option key={x._id} value={x._id}>{x.fullName} · {x.email}</option>)}</select></label>
          <label>Interviewer<select required value={interviewForm.interviewerId} onChange={e => setInterviewForm(v => ({ ...v, interviewerId: e.target.value }))}><option value="">Select interviewer</option>{interviewers.filter(x => x.active).map(x => <option key={x._id} value={x._id}>{x.name} · {x.email}</option>)}</select></label>
          <label>Start date & time<input type="datetime-local" required value={interviewForm.startAt} onChange={e => setInterviewForm(v => ({ ...v, startAt: e.target.value }))} /></label>
          <label>End date & time<input type="datetime-local" required value={interviewForm.endAt} onChange={e => setInterviewForm(v => ({ ...v, endAt: e.target.value }))} /></label>
          <label>Timezone<select value={interviewForm.timezone} onChange={e => setInterviewForm(v => ({ ...v, timezone: e.target.value }))}><option value="Asia/Kolkata">India (Asia/Kolkata)</option><option value="UTC">UTC</option><option value="Asia/Dubai">Dubai</option><option value="Europe/London">London</option><option value="America/New_York">New York</option><option value="Asia/Singapore">Singapore</option></select></label>
          <label>Interview mode<select value={interviewForm.mode} onChange={e => setInterviewForm(v => ({ ...v, mode: e.target.value }))}><option value="online">Online</option><option value="onsite">On-site</option><option value="phone">Phone</option></select></label>
          <label className="full">Meeting link<input type="url" placeholder="https://meet.google.com/..." value={interviewForm.meetingLink} onChange={e => setInterviewForm(v => ({ ...v, meetingLink: e.target.value }))} /></label>
          <label>Industry<input value={interviewForm.industry} onChange={e => setInterviewForm(v => ({ ...v, industry: e.target.value }))} /></label>
          <label>Course<input value={interviewForm.course} onChange={e => setInterviewForm(v => ({ ...v, course: e.target.value }))} /></label>
          <label className="full">Location / venue<input value={interviewForm.location} onChange={e => setInterviewForm(v => ({ ...v, location: e.target.value }))} /></label>
          <label className="full">Candidate instructions<textarea rows="3" value={interviewForm.instructions} onChange={e => setInterviewForm(v => ({ ...v, instructions: e.target.value }))} /></label>
          <label className="full">Question bank (optional)<select multiple value={interviewForm.questionIds} onChange={e => setInterviewForm(v => ({ ...v, questionIds: Array.from(e.target.selectedOptions, option => option.value) }))}>{questions.filter(q => q.active).map(q => <option key={q._id} value={q._id}>{q.category?.name || 'Question'} · {q.title}</option>)}</select><small className="calendar-field-hint">Use Ctrl (Windows) or Command (Mac) to select multiple questions.</small></label>
          <label className="full">Internal notes (not visible to candidate)<textarea rows="2" value={interviewForm.internalNotes} onChange={e => setInterviewForm(v => ({ ...v, internalNotes: e.target.value }))} /></label>
        </div>
        <div className="calendar-modal-actions"><Button type="button" variant="secondary" onClick={() => setShowInterviewForm(false)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? 'Scheduling…' : 'Schedule interview'}</Button></div>
      </form></div>}

      {showEventForm && <div className="calendar-modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setShowEventForm(false); }}><form className="calendar-modal panel" onSubmit={submitEvent}>
        <div className="calendar-modal-header"><div><span className="eyebrow">CALENDAR</span><h3>Create an event</h3></div><button type="button" className="calendar-icon-button" onClick={() => setShowEventForm(false)}><X size={18} /></button></div>
        <div className="calendar-form-grid">
          <label className="full">Event title<input required value={eventForm.title} onChange={e => setEventForm(v => ({ ...v, title: e.target.value }))} /></label>
          <label>Event type<input value={eventForm.eventType} onChange={e => setEventForm(v => ({ ...v, eventType: e.target.value }))} placeholder="Training, orientation…" /></label>
          <label>Priority<select value={eventForm.priority} onChange={e => setEventForm(v => ({ ...v, priority: e.target.value }))}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select></label>
          <label>Start date & time<input type="datetime-local" required value={eventForm.startAt} onChange={e => setEventForm(v => ({ ...v, startAt: e.target.value }))} /></label>
          <label>End date & time<input type="datetime-local" required value={eventForm.endAt} onChange={e => setEventForm(v => ({ ...v, endAt: e.target.value }))} /></label>
          <label>Timezone<select value={eventForm.timezone} onChange={e => setEventForm(v => ({ ...v, timezone: e.target.value }))}><option value="Asia/Kolkata">India (Asia/Kolkata)</option><option value="UTC">UTC</option><option value="Asia/Dubai">Dubai</option><option value="Europe/London">London</option><option value="America/New_York">New York</option></select></label>
          <label>Visibility<select value={eventForm.visibility} onChange={e => setEventForm(v => ({ ...v, visibility: e.target.value }))}><option value="workspace">All permitted users</option><option value="assigned">Assigned users only</option></select></label>
          <label className="full">Meeting link<input type="url" value={eventForm.meetingLink} onChange={e => setEventForm(v => ({ ...v, meetingLink: e.target.value }))} /></label>
          <label className="full">Location<input value={eventForm.location} onChange={e => setEventForm(v => ({ ...v, location: e.target.value }))} /></label>
          <label className="full">Description / instructions<textarea rows="4" value={eventForm.description} onChange={e => setEventForm(v => ({ ...v, description: e.target.value, instructions: e.target.value }))} /></label>
        </div>
        <div className="calendar-modal-actions"><Button type="button" variant="secondary" onClick={() => setShowEventForm(false)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Create event'}</Button></div>
      </form></div>}

      {showInterviewerForm && <div className="calendar-modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setShowInterviewerForm(false); }}><form className="calendar-modal panel compact" onSubmit={createInterviewer}>
        <div className="calendar-modal-header"><div><span className="eyebrow">TEAM ACCESS</span><h3>Create interviewer account</h3></div><button type="button" className="calendar-icon-button" onClick={() => setShowInterviewerForm(false)}><X size={18} /></button></div>
        <div className="calendar-form-grid">
          <label className="full">Full name<input required value={interviewerForm.name} onChange={e => setInterviewerForm(v => ({ ...v, name: e.target.value }))} /></label>
          <label className="full">Email<input required type="email" value={interviewerForm.email} onChange={e => setInterviewerForm(v => ({ ...v, email: e.target.value }))} /></label>
          <label className="full">Initial password (12+ characters)<input required type="password" minLength="12" autoComplete="new-password" value={interviewerForm.password} onChange={e => setInterviewerForm(v => ({ ...v, password: e.target.value }))} /></label>
          <label>Designation<input value={interviewerForm.designation} onChange={e => setInterviewerForm(v => ({ ...v, designation: e.target.value }))} /></label>
          <label>Department<input value={interviewerForm.department} onChange={e => setInterviewerForm(v => ({ ...v, department: e.target.value }))} /></label>
        </div>
        <p className="calendar-hint">The administrator must share the initial password securely. Do not send it in plain-text email.</p>
        <div className="calendar-modal-actions"><Button type="button" variant="secondary" onClick={() => setShowInterviewerForm(false)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create account'}</Button></div>
      </form></div>}

      {activeItem && <div className="calendar-modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setActiveItem(null); }}><div className="calendar-modal panel compact">
        <div className="calendar-modal-header"><div><span className="eyebrow">{activeItem.kind === 'interview' ? 'INTERVIEW DETAILS' : 'EVENT DETAILS'}</span><h3>{titleForItem(activeItem)}</h3></div><button type="button" className="calendar-icon-button" onClick={() => setActiveItem(null)}><X size={18} /></button></div>
        <div className="calendar-detail-list">
          <p><Clock3 size={16} /><span>{formatDate(activeItem.startAt, activeItem.timezone, { dateStyle: 'full', timeStyle: 'short' })} – {formatDate(activeItem.endAt, activeItem.timezone, { timeStyle: 'short' })}</span></p>
          {activeItem.kind === 'interview' ? <>
            <p><UserRound size={16} /><span>Candidate: {activeItem.candidate?.fullName} ({activeItem.candidate?.email})</span></p>
            <p><Users size={16} /><span>Interviewer: {activeItem.interviewer?.name || 'Assigned interviewer'}</span></p>
            <p><BriefcaseBusiness size={16} /><span>{activeItem.industry || 'Industry not specified'} · {activeItem.course || activeItem.candidate?.course || 'Course not specified'}</span></p>
          </> : <>
            <p><CalendarDays size={16} /><span>{activeItem.eventType || 'Event'} · {activeItem.priority || 'normal'} priority</span></p>
            {activeItem.description && <p className="calendar-description">{activeItem.description}</p>}
          </>}
          {activeItem.mode && <p><Video size={16} /><span>{activeItem.mode}</span></p>}
          {activeItem.location && <p><MapPin size={16} /><span>{activeItem.location}</span></p>}
          {activeItem.meetingLink && <p><Video size={16} /><a href={activeItem.meetingLink} target="_blank" rel="noreferrer">Open meeting link</a></p>}
          {activeItem.instructions && <div className="calendar-instructions"><b>Instructions</b><p>{activeItem.instructions}</p></div>}
          {activeItem.internalNotes && isAdmin && <div className="calendar-instructions"><b>Internal notes</b><p>{activeItem.internalNotes}</p></div>}
          <p><StatusBadge status={activeItem.status || 'scheduled'} /></p>
        </div>
        {activeItem.kind === 'interview' && (isAdmin || isInterviewer) && (!activeItem.assessment?.submittedAt || isAdmin) && <div className="calendar-assessment">
          <h4><ClipboardCheck size={17} /> Interview assessment</h4>
          {assessment.responses?.map((response, index) => <div className="calendar-question-response" key={`${response.questionId}-${index}`}>
            <b>{index + 1}. {response.questionTitle}</b>
            <label className="calendar-covered-toggle"><input type="checkbox" checked={response.covered} onChange={e => setAssessment(v => ({ ...v, responses: v.responses.map((row, i) => i === index ? { ...row, covered: e.target.checked } : row) }))} /> Covered in interview</label>
            <label>Question score (max {response.maxMarks})<input type="number" min="0" max={response.maxMarks} value={response.score} onChange={e => setAssessment(v => ({ ...v, responses: v.responses.map((row, i) => i === index ? { ...row, score: Math.min(Number(row.maxMarks) || 0, Math.max(0, Number(e.target.value) || 0)) } : row) }))} /></label>
            {response.pointScores?.map((point, pointIndex) => <label key={pointIndex}>{point.label} (max {point.maxMarks})<input type="number" min="0" max={point.maxMarks} value={point.score} onChange={e => setAssessment(v => ({ ...v, responses: v.responses.map((row, i) => i === index ? { ...row, pointScores: row.pointScores.map((p, pi) => pi === pointIndex ? { ...p, score: Math.min(Number(p.maxMarks) || 0, Math.max(0, Number(e.target.value) || 0)) } : p) } : row) }))} /></label>)}
            <label>Observations<textarea rows="2" value={response.observations || ''} onChange={e => setAssessment(v => ({ ...v, responses: v.responses.map((row, i) => i === index ? { ...row, observations: e.target.value } : row) }))} /></label>
          </div>)}
          {['communication', 'technical', 'industryKnowledge', 'problemSolving', 'professionalBehaviour', 'overallPerformance'].map(key => <label key={key}>{key.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase())}<select value={assessment[key]} onChange={e => setAssessment(v => ({ ...v, [key]: Number(e.target.value) }))}>{[0, 1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} / 5</option>)}</select></label>)}
          <label>Strengths<textarea rows="2" value={assessment.strengths} onChange={e => setAssessment(v => ({ ...v, strengths: e.target.value }))} /></label>
          <label>Areas for improvement<textarea rows="2" value={assessment.improvementAreas} onChange={e => setAssessment(v => ({ ...v, improvementAreas: e.target.value }))} /></label>
          <label>Interviewer comments<textarea rows="3" value={assessment.comments} onChange={e => setAssessment(v => ({ ...v, comments: e.target.value }))} /></label>
          <label>Recommendation<select value={assessment.recommendation} onChange={e => setAssessment(v => ({ ...v, recommendation: e.target.value }))}><option value="highly_recommended">Highly recommended</option><option value="recommended">Recommended</option><option value="recommended_with_training">Recommended with training</option><option value="needs_improvement">Needs improvement</option><option value="not_recommended">Not recommended</option></select></label>
          <div className="calendar-modal-actions"><Button variant="secondary" disabled={saving} onClick={() => saveAssessment(false)}>Save draft</Button><Button disabled={saving} onClick={() => saveAssessment(true)}>Submit assessment</Button></div>
        </div>}
        <div className="calendar-modal-actions">
          {activeItem.kind === 'interview' && isInterviewer && !activeItem.assessment?.submittedAt && activeItem.status !== 'completed' && <Button variant="secondary" disabled={saving} onClick={() => updateInterviewStatus('in_progress')}>Start interview</Button>}
          {activeItem.kind === 'interview' && isAdmin && activeItem.status !== 'cancelled' && <Button variant="danger" disabled={saving} onClick={() => updateInterviewStatus('cancelled')}>Cancel interview</Button>}
          {activeItem.kind === 'event' && canSchedule && activeItem.status !== 'cancelled' && <Button variant="danger" disabled={saving} onClick={cancelEvent}>Cancel event</Button>}
          <Button variant="secondary" onClick={() => setActiveItem(null)}>Close</Button>
        </div>
      </div></div>}
    </div>
  );
}
