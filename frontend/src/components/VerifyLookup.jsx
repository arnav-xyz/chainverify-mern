import React, { useCallback, useEffect, useRef, useState } from 'react';
import { verifyRecord } from '../services/api';

export default function VerifyLookup({ ledgerRevision = 0 }) {
  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const requestIdRef = useRef(0);

  const runLookup = useCallback(async (targetQuery, { clearPrevious = true } = {}) => {
    const requestId = ++requestIdRef.current;
    if (clearPrevious) {
      setError('');
      setResult(null);
    }

    setLoading(true);
    try {
      const data = await verifyRecord(targetQuery);
      if (requestId === requestIdRef.current) {
        setResult(data);
        setError('');
      }
    } catch (err) {
      if (requestId === requestIdRef.current) {
        setResult(null);
        setError(err.message || 'Verification lookup failed.');
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (ledgerRevision > 0 && activeQuery) {
      runLookup(activeQuery, { clearPrevious: false });
    }
  }, [ledgerRevision, activeQuery, runLookup]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setActiveQuery('');
      setResult(null);
      setError('Enter a Certificate ID (e.g. CERT-2026-0001) or full SHA-256 hash.');
      return;
    }

    setActiveQuery(trimmed);
    await runLookup(trimmed);
  };

  return (
    <section className="card">
      <div className="card-header">
        <h2>Verify Lookup</h2>
        <p className="card-desc">Search by Certificate ID or exact SHA-256 block hash.</p>
      </div>

      <form onSubmit={handleSubmit} className="search-row" noValidate>
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (error) setError('');
          }}
          placeholder="CERT-2026-0001 or SHA-256 hash"
          aria-label="Certificate ID or hash"
        />
        <button type="submit" className="btn btn-secondary" disabled={loading}>
          {loading ? 'Checking…' : 'Verify'}
        </button>
      </form>

      {error && <div className="inline-msg msg-error">{error}</div>}

      {result && result.record && (
        <div className="verify-result">
          <div className="verify-result-header">
            <span className="mono-badge">{result.record.certificateId}</span>
            <span
              className={`integrity-badge ${
                result.chainIntact ? 'badge-intact' : 'badge-broken'
              }`}
            >
              {result.chainIntact ? 'chainIntact: true' : 'chainIntact: false'}
            </span>
          </div>

          <dl className="detail-grid">
            <div>
              <dt>Block Index</dt>
              <dd>#{result.record.index}</dd>
            </div>
            <div>
              <dt>Recipient</dt>
              <dd>{result.record.recipientName}</dd>
            </div>
            <div>
              <dt>Issuer</dt>
              <dd>{result.record.issuer}</dd>
            </div>
            <div>
              <dt>Course / Role</dt>
              <dd>{result.record.courseOrRole}</dd>
            </div>
            <div>
              <dt>Issue Date</dt>
              <dd>{result.record.issueDate}</dd>
            </div>
            <div className="span-full">
              <dt>Block Hash</dt>
              <dd className="mono break-all">{result.record.hash}</dd>
            </div>
            <div className="span-full">
              <dt>Previous Hash</dt>
              <dd className="mono break-all">{result.record.previousHash}</dd>
            </div>
          </dl>
        </div>
      )}
    </section>
  );
}
