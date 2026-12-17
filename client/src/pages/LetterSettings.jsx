
import React from 'react';
import api from '../api';
import { Button, PageHeader } from '../components/UI';

const defaults = {
  organizationName: '',
  signatoryName: '',
  designation: '',
  tagline: '',
  address: '',
  logoUrl: '',
  signatureUrl: '',
  letterTitle: '',
  subject: '',
  referencePrefix: '',
  bodyTemplate: ''
};

export default function LetterSettings() {
  const [settings, setSettings] = React.useState(defaults);
  const [interns, setInterns] = React.useState([]);
  const [selected, setSelected] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const [preview, setPreview] = React.useState(false);

  const change = (e) => {
    setSettings({
      ...settings,
      [e.target.name]: e.target.value
    });
  };

  const load = async () => {
    try {
      const [settingsRes, internsRes] = await Promise.all([
        api.get('/letters/settings'),
        api.get('/letters/interns')
      ]);

      setSettings({ ...defaults, ...settingsRes.data });
      setInterns(internsRes.data);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to load settings.');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    load();
  }, []);

  const save = async () => {
    setSaving(true);
    setMessage('');

    try {
      const { data } = await api.put('/letters/settings', settings);
      setSettings({ ...defaults, ...data.settings });
      setMessage('Letter settings saved successfully.');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const issue = async () => {
    if (!selected) {
      setMessage('Please select an intern.');
      return;
    }

    if (!window.confirm('Issue or update this intern approval letter?')) {
      return;
    }

    try {
      const { data } = await api.post('/letters', {
        internId: selected
      });

      setMessage(`Letter ${data.letter.letterNo} issued successfully.`);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to issue letter.');
    }
  };

  if (loading) {
    return <div className="loading">Loading letter settings...</div>;
  }

  return (
    <>
      <PageHeader
        eyebrow="ADMINISTRATION"
        title="Approval Letter Settings"
        subtitle="Customize your organization identity and approval letter template."
      />

      <div className="detail-grid">
        <section className="panel">
          <span className="eyebrow">ORGANIZATION BRANDING</span>
          <h3>Organization information</h3>

          {[
            ['organizationName', 'Organization name'],
            ['signatoryName', 'Signatory name'],
            ['designation', 'Designation'],
            ['tagline', 'Business activities / tagline'],
            ['logoUrl', 'Logo image URL'],
            ['signatureUrl', 'Signature image URL'],
            ['referencePrefix', 'Reference prefix']
          ].map(([name, label]) => (
            <div className="field" key={name}>
              <label>{label}</label>
              <input
                name={name}
                value={settings[name] || ''}
                onChange={change}
              />
            </div>
          ))}

          <label>Office address</label>
          <textarea
            name="address"
            rows="4"
            value={settings.address}
            onChange={change}
          />

          {settings.logoUrl && (
            <img
              src={settings.logoUrl}
              alt="Organization logo"
              style={{ maxWidth: 150, maxHeight: 80, objectFit: 'contain' }}
            />
          )}

          {settings.signatureUrl && (
            <img
              src={settings.signatureUrl}
              alt="Signatory signature"
              style={{ maxWidth: 180, maxHeight: 80, objectFit: 'contain' }}
            />
          )}
        </section>

        <section className="panel">
          <span className="eyebrow">LETTER TEMPLATE</span>
          <h3>Letter content</h3>

          <label>Letter title</label>
          <input
            name="letterTitle"
            value={settings.letterTitle}
            onChange={change}
          />

          <label>Subject</label>
          <input
            name="subject"
            value={settings.subject}
            onChange={change}
          />

          <label>Letter body</label>
          <textarea
            name="bodyTemplate"
            rows="18"
            value={settings.bodyTemplate}
            onChange={change}
          />

          <p className="muted tiny">
            Available placeholders:
            {' {{organizationName}}, {{internName}}, {{registerNumber}}, {{qualification}}, {{college}}'}
          </p>

          <Button variant="secondary" onClick={() => setPreview(!preview)}>
            {preview ? 'Hide preview' : 'Preview template'}
          </Button>

          {preview && (
            <div className="note-block">
              <b>{settings.organizationName}</b>
              <h3>{settings.letterTitle}</h3>
              <p>{settings.bodyTemplate
                .replaceAll('{{organizationName}}', settings.organizationName)
                .replaceAll('{{internName}}', 'Sample Intern')
                .replaceAll('{{registerNumber}}', '123456')
                .replaceAll('{{qualification}}', 'MBA')
                .replaceAll('{{college}}', 'Sample College')}
              </p>
              <b>{settings.signatoryName}</b>
              <p>{settings.designation}</p>
              <p>{settings.address}</p>
            </div>
          )}
        </section>
      </div>

      <section className="panel">
        <span className="eyebrow">ISSUANCE</span>
        <h3>Issue approval letter</h3>

        <p className="muted">
          Select an approved intern to issue or update their letter.
        </p>

        <label>Intern</label>
        <select
          value={selected}
          onChange={e => setSelected(e.target.value)}
        >
          <option value="">Select intern</option>
          {interns.map(intern => (
            <option key={intern._id} value={intern._id}>
              {(intern.fullName || intern.name)} — {intern.status}
            </option>
          ))}
        </select>

        <Button onClick={issue} disabled={!selected}>
          Issue approval letter
        </Button>
      </section>

      <div className="panel">
        <Button onClick={save} disabled={saving}>
          {saving ? 'Saving...' : 'Save letter settings'}
        </Button>

        {message && <p className="muted">{message}</p>}
      </div>
    </>
  );
}
