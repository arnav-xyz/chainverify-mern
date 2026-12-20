import React, { useState } from 'react';
import { createRecord } from '../services/api';

const INITIAL_FORM = {
  recipientName: '',
  issuer: '',
  courseOrRole: '',
  issueDate: new Date().toISOString().slice(0, 10),
};

export default function IssueForm({ onIssued }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
    if (success) setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmed = {
      recipientName: form.recipientName.trim(),
      issuer: form.issuer.trim(),
      courseOrRole: form.courseOrRole.trim(),
      issueDate: form.issueDate.trim(),
    };

    if (!trimmed.recipientName || !trimmed.issuer || !trimmed.courseOrRole || !trimmed.issueDate) {
      setError('All fields are required.');
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed.issueDate)) {
      setError('Issue date must be in YYYY-MM-DD format.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createRecord(trimmed);
      setSuccess(
        `Issued ${created.certificateId} (Block #${created.index}) for ${created.recipientName}.`
      );
      setForm({
        ...INITIAL_FORM,
        issueDate: new Date().toISOString().slice(0, 10),
      });
      onIssued?.(created);
    } catch (err) {
      setError(err.message || 'Failed to issue certificate.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card">
      <div className="card-header">
        <h2>Issue Certificate</h2>
        <p className="card-desc">Append a new SHA-256 linked block to the ledger.</p>
      </div>

      <form onSubmit={handleSubmit} className="form-grid" noValidate>
        <label className="field">
          <span>Recipient Name *</span>
          <input
            type="text"
            name="recipientName"
            placeholder="e.g. Asha Kulkarni"
            value={form.recipientName}
            onChange={handleChange}
            required
          />
        </label>

        <label className="field">
          <span>Issuer *</span>
          <input
            type="text"
            name="issuer"
            placeholder="e.g. CodeZero Academy"
            value={form.issuer}
            onChange={handleChange}
            required
          />
        </label>

        <label className="field">
          <span>Course or Role *</span>
          <input
            type="text"
            name="courseOrRole"
            placeholder="e.g. Full-Stack MERN Engineer"
            value={form.courseOrRole}
            onChange={handleChange}
            required
          />
        </label>

        <label className="field">
          <span>Issue Date (YYYY-MM-DD) *</span>
          <input
            type="date"
            name="issueDate"
            value={form.issueDate}
            onChange={handleChange}
            required
          />
        </label>

        {error && <div className="inline-msg msg-error">{error}</div>}
        {success && <div className="inline-msg msg-success">{success}</div>}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Issuing…' : 'Issue Certificate'}
          </button>
        </div>
      </form>
    </section>
  );
}
