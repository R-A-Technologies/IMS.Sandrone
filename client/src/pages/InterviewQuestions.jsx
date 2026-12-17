import React from 'react';
import { Plus, BookOpenCheck, Layers3, Power, RefreshCw } from 'lucide-react';
import api from '../api';
import { Button, PageHeader } from '../components/UI';
import '../styles/interview-questions.css';

const emptyQuestion = { title: '', description: '', category: '', industry: '', degree: '', course: '', difficulty: 'beginner', questionType: 'text', expectedAnswer: '', evaluationInstructions: '', maxMarks: 10, pointsText: '', optionsText: '' };

export default function InterviewQuestions() {
  const [categories, setCategories] = React.useState([]);
  const [questions, setQuestions] = React.useState([]);
  const [categoryName, setCategoryName] = React.useState('');
  const [categoryDescription, setCategoryDescription] = React.useState('');
  const [form, setForm] = React.useState(emptyQuestion);
  const [error, setError] = React.useState('');
  const [notice, setNotice] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    setError('');
    try {
      const [categoryResponse, questionResponse] = await Promise.all([
        api.get('/interviews/categories'), api.get('/interviews/questions')
      ]);
      setCategories(categoryResponse.data || []);
      setQuestions(questionResponse.data || []);
    } catch (err) { setError(err.response?.data?.message || 'Unable to load question bank.'); }
  }, []);
  React.useEffect(() => { load(); }, [load]);

  const createCategory = async event => {
    event.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      await api.post('/interviews/categories', { name: categoryName, description: categoryDescription });
      setCategoryName(''); setCategoryDescription(''); setNotice('Question category created.'); await load();
    } catch (err) { setError(err.response?.data?.message || 'Unable to create category.'); }
    finally { setSaving(false); }
  };
  const createQuestion = async event => {
    event.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      const evaluationPoints = form.pointsText.split('\n').map(x => x.trim()).filter(Boolean).map(line => { const [label, marks, weight, required] = line.split('|').map(value => value?.trim()); return { label, maxMarks: marks === undefined ? 5 : Number(marks), weight: weight === undefined ? 1 : Number(weight), required: required === undefined ? true : required.toLowerCase() !== 'false' }; });
      const options = form.optionsText.split('\n').map(x => x.trim()).filter(Boolean);
      await api.post('/interviews/questions', { ...form, maxMarks: Number(form.maxMarks), evaluationPoints, options });
      setForm(emptyQuestion); setNotice('Question added to the bank. Existing interview snapshots will remain unchanged.'); await load();
    } catch (err) { setError(err.response?.data?.message || 'Unable to save question.'); }
    finally { setSaving(false); }
  };
  const toggleQuestion = async question => {
    setSaving(true); setError(''); setNotice('');
    try {
      await api.patch(`/interviews/questions/${question._id}`, { active: !question.active });
      setNotice(question.active ? 'Question deactivated.' : 'Question activated.'); await load();
    } catch (err) { setError(err.response?.data?.message || 'Unable to update question.'); }
    finally { setSaving(false); }
  };
  const toggleCategory = async category => {
    setSaving(true); setError(''); setNotice('');
    try {
      await api.patch(`/interviews/categories/${category._id}`, { active: !category.active });
      setNotice(category.active ? 'Category deactivated.' : 'Category activated.'); await load();
    } catch (err) { setError(err.response?.data?.message || 'Unable to update category.'); }
    finally { setSaving(false); }
  };
  const change = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));

  return <div className="interview-questions-page">
    <PageHeader eyebrow="INTERVIEW CONFIGURATION" title="Question bank" subtitle="Create reusable questions, organize them into categories and define evaluation points." action={<Button variant="secondary" onClick={load}><RefreshCw size={15}/> Refresh</Button>}/>
    {error && <div className="question-alert error">{error}</div>}
    {notice && <div className="question-alert success">{notice}</div>}
    <div className="question-config-grid">
      <section className="panel question-panel">
        <div className="question-section-heading"><div><span className="eyebrow">CLASSIFICATION</span><h3><Layers3 size={17}/> Categories</h3></div><span>{categories.length} total</span></div>
        <form className="question-category-form" onSubmit={createCategory}>
          <label>Category name<input required value={categoryName} onChange={e => setCategoryName(e.target.value)} placeholder="e.g. Communication Skills"/></label>
          <label>Description<input value={categoryDescription} onChange={e => setCategoryDescription(e.target.value)} placeholder="Optional description"/></label>
          <Button type="submit" disabled={saving}><Plus size={15}/> Add category</Button>
        </form>
        <div className="question-category-list">
          {categories.map(category => <div className="question-category-row" key={category._id}><div><b>{category.name}</b><small>{category.description || 'No description'} · {category.active ? 'Active' : 'Inactive'}</small></div><button type="button" className="question-icon-button" title={category.active ? 'Deactivate' : 'Activate'} onClick={() => toggleCategory(category)}><Power size={15}/></button></div>)}
          {!categories.length && <p className="muted">No categories created yet.</p>}
        </div>
      </section>
      <section className="panel question-panel">
        <div className="question-section-heading"><div><span className="eyebrow">QUESTION DESIGN</span><h3><BookOpenCheck size={17}/> Add a question</h3></div></div>
        <form className="question-form" onSubmit={createQuestion}>
          <label className="full">Question title<textarea required rows="2" name="title" value={form.title} onChange={change} placeholder="Enter the interview question"/></label>
          <label>Category<select required name="category" value={form.category} onChange={change}><option value="">Select category</option>{categories.filter(x => x.active).map(x => <option key={x._id} value={x._id}>{x.name}</option>)}</select></label>
          <label>Question type<select name="questionType" value={form.questionType} onChange={change}><option value="text">Text-based</option><option value="practical">Practical</option><option value="scenario">Scenario-based</option><option value="multiple_choice">Multiple choice</option></select></label>
          <label>Difficulty<select name="difficulty" value={form.difficulty} onChange={change}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label>
          <label>Maximum marks<input type="number" min="0" max="1000" name="maxMarks" value={form.maxMarks} onChange={change}/></label>
          <label>Industry<input name="industry" value={form.industry} onChange={change} placeholder="Any industry if blank"/></label>
          <label>Degree<input name="degree" value={form.degree} onChange={change} placeholder="Any degree if blank"/></label>
          <label>Course<input name="course" value={form.course} onChange={change} placeholder="Any course if blank"/></label>
          <label className="full">Question description<textarea rows="2" name="description" value={form.description} onChange={change}/></label>
          {form.questionType === 'multiple_choice' && <label className="full">Multiple-choice options (one per line)<textarea rows="3" name="optionsText" value={form.optionsText} onChange={change} placeholder={'Option A\nOption B\nOption C'}/></label>}
          <label className="full">Expected answer / reference<textarea rows="2" name="expectedAnswer" value={form.expectedAnswer} onChange={change}/></label>
          <label className="full">Evaluation instructions<textarea rows="2" name="evaluationInstructions" value={form.evaluationInstructions} onChange={change}/></label>
          <label className="full">Evaluation points (label | marks | weight | required)<textarea rows="4" name="pointsText" value={form.pointsText} onChange={change} placeholder={'Communication clarity | 10 | 1 | true\nRelevant experience | 5 | 1 | true\nCareer objectives | 5 | 1 | false'}/></label>
          <div className="full question-form-actions"><Button type="submit" disabled={saving || !categories.some(x => x.active)}><Plus size={15}/> Save question</Button></div>
        </form>
      </section>
    </div>
    <section className="panel question-panel">
      <div className="question-section-heading"><div><span className="eyebrow">LIBRARY</span><h3>Saved questions</h3></div><span>{questions.length} questions</span></div>
      <div className="question-table-wrap"><table className="question-table"><thead><tr><th>Question</th><th>Category</th><th>Classification</th><th>Marks</th><th>Version</th><th>Status</th><th>Action</th></tr></thead><tbody>
        {questions.map(question => <tr key={question._id}><td><b>{question.title}</b>{question.description && <small>{question.description}</small>}</td><td>{question.category?.name || '—'}</td><td>{[question.industry, question.degree, question.course].filter(Boolean).join(' · ') || 'All candidates'}</td><td>{question.maxMarks}</td><td>v{question.version}</td><td><span className={`question-status ${question.active ? 'active' : 'inactive'}`}>{question.active ? 'Active' : 'Inactive'}</span></td><td><button type="button" className="question-action" disabled={saving} onClick={() => toggleQuestion(question)}>{question.active ? 'Deactivate' : 'Activate'}</button></td></tr>)}
        {!questions.length && <tr><td colSpan="7" className="question-empty">No questions in the bank yet.</td></tr>}
      </tbody></table></div>
    </section>
    <p className="question-footnote">Question edits create a new version. Interviews already scheduled keep their original question snapshot for historical consistency.</p>
  </div>;
}
