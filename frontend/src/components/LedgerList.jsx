import React, { useState } from 'react';
import { tamperRecord } from '../services/api';

function truncateHash(hash) {
  if (!hash || hash.length <= 16) return hash || '—';
  return `${hash.slice(0, 10)}…${hash.slice(-6)}`;
}

export default function LedgerList({ records, loading, error, onRefresh, onTampered }) {
  const [copiedKey, setCopiedKey] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [tamperName, setTamperName] = useState('');
  const [tamperingId, setTamperingId] = useState(null);
  const [actionMsg, setActionMsg] = useState(null);

  const handleCopy = async (value, key) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1500);
    } catch {
      setActionMsg({ type: 'error', text: 'Clipboard copy failed. Copy manually.' });
    }
  };

  const openTamperConfirm = (record) => {
    setConfirmId(record._id);
    setTamperName(`${record.recipientName} [ALTERED]`);
    setActionMsg(null);
  };

  const handleConfirmTamper = async (record) => {
    const newName = tamperName.trim();
    if (!newName) {
      setActionMsg({ type: 'error', text: 'Enter a replacement name for the demo tamper test.' });
      return;
    }

    setTamperingId(record._id);
    setActionMsg(null);
    try {
      await tamperRecord(record._id, { recipientName: newName });
      setConfirmId(null);
      setActionMsg({
        type: 'warning',
        text: `Demo tamper applied to block #${record.index} (${record.certificateId}) without updating its hash. Click "Validate Chain" to detect it.`,
      });
      await onTampered?.();
    } catch (err) {
      setActionMsg({ type: 'error', text: err.message || 'Tamper request failed.' });
    } finally {
      setTamperingId(null);
    }
  };

  return (
    <section className="card ledger-card">
      <div className="card-header ledger-header">
        <div>
          <h2>Ledger Blocks ({records.length})</h2>
          <p className="card-desc">
            Chronological chain sorted by block index ascending. Use{' '}
            <strong>Simulate Tamper</strong> to test integrity detection (demo only).
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={onRefresh} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {error && <div className="inline-msg msg-error">{error}</div>}
      {actionMsg && (
        <div
          className={`inline-msg ${
            actionMsg.type === 'error' ? 'msg-error' : 'msg-warning'
          }`}
        >
          {actionMsg.text}
        </div>
      )}

      {loading && records.length === 0 ? (
        <p className="empty-state">Loading ledger records…</p>
      ) : records.length === 0 ? (
        <p className="empty-state">
          No certificates issued yet. Use the form above to create the genesis block (#0).
        </p>
      ) : (
        <div className="table-scroll">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Index</th>
                <th>Certificate ID</th>
                <th>Recipient</th>
                <th>Issuer / Course</th>
                <th>Issue Date</th>
                <th>Hash</th>
                <th>Previous Hash</th>
                <th>Demo Action</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => {
                const hashKey = `${record._id}-hash`;
                const prevKey = `${record._id}-prev`;
                const isConfirming = confirmId === record._id;

                return (
                  <React.Fragment key={record._id}>
                    <tr>
                      <td>
                        <span className="index-pill">#{record.index}</span>
                      </td>
                      <td className="mono nowrap">{record.certificateId}</td>
                      <td className="font-medium">{record.recipientName}</td>
                      <td>
                        <div>{record.issuer}</div>
                        <div className="cell-sub">{record.courseOrRole}</div>
                      </td>
                      <td className="nowrap">{record.issueDate}</td>
                      <td>
                        <div className="hash-cell">
                          <code title={record.hash}>{truncateHash(record.hash)}</code>
                          <button
                            type="button"
                            className="copy-btn"
                            onClick={() => handleCopy(record.hash, hashKey)}
                            title="Copy full hash"
                          >
                            {copiedKey === hashKey ? 'Copied!' : 'Copy'}
                          </button>
                        </div>
                      </td>
                      <td>
                        <div className="hash-cell">
                          <code title={record.previousHash}>
                            {truncateHash(record.previousHash)}
                          </code>
                          <button
                            type="button"
                            className="copy-btn"
                            onClick={() => handleCopy(record.previousHash, prevKey)}
                            title="Copy full previousHash"
                          >
                            {copiedKey === prevKey ? 'Copied!' : 'Copy'}
                          </button>
                        </div>
                      </td>
                      <td className="nowrap">
                        <button
                          type="button"
                          className="btn btn-danger-outline"
                          onClick={() => openTamperConfirm(record)}
                          disabled={tamperingId === record._id}
                        >
                          Simulate Tamper
                        </button>
                      </td>
                    </tr>

                    {isConfirming && (
                      <tr className="tamper-confirm-row">
                        <td colSpan="8">
                          <div className="tamper-confirm-box">
                            <span className="tamper-label">
                              <strong>Demo Tamper Test:</strong> Directly alters{' '}
                              <code>recipientName</code> in MongoDB without recalculating the
                              block hash.
                            </span>
                            <div className="tamper-controls">
                              <input
                                type="text"
                                value={tamperName}
                                onChange={(e) => setTamperName(e.target.value)}
                                aria-label="Tampered recipient name"
                              />
                              <button
                                type="button"
                                className="btn btn-danger"
                                onClick={() => handleConfirmTamper(record)}
                                disabled={tamperingId === record._id}
                              >
                                {tamperingId === record._id ? 'Applying…' : 'Confirm Tamper'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() => setConfirmId(null)}
                                disabled={tamperingId === record._id}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
