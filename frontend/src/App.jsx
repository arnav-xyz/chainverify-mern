import React, { useCallback, useEffect, useState } from 'react';
import { checkHealth, getRecords, validateChain } from './services/api';
import TopBar from './components/TopBar';
import IssueForm from './components/IssueForm';
import VerifyLookup from './components/VerifyLookup';
import LedgerList from './components/LedgerList';

export default function App() {
  const [healthStatus, setHealthStatus] = useState('checking');
  const [records, setRecords] = useState([]);
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [recordsError, setRecordsError] = useState('');
  const [validating, setValidating] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  const [ledgerRevision, setLedgerRevision] = useState(0);

  const loadHealth = useCallback(async () => {
    try {
      await checkHealth();
      setHealthStatus('connected');
    } catch {
      setHealthStatus('offline');
    }
  }, []);

  const loadRecords = useCallback(async () => {
    setRecordsLoading(true);
    setRecordsError('');
    try {
      const data = await getRecords();
      setRecords(Array.isArray(data) ? data : []);
    } catch (err) {
      setRecordsError(err.message || 'Unable to load ledger records from backend.');
    } finally {
      setRecordsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
    loadRecords();

    const interval = setInterval(loadHealth, 15000);
    return () => clearInterval(interval);
  }, [loadHealth, loadRecords]);

  const handleValidateChain = async () => {
    setValidating(true);
    try {
      const status = await validateChain();
      setValidationResult(status);
    } catch (err) {
      setValidationResult({
        valid: false,
        totalBlocks: records.length,
        brokenIndex: '?',
        reason: err.message || 'Failed to validate chain.',
      });
    } finally {
      setValidating(false);
    }
  };

  const handleIssued = async () => {
    await loadRecords();
    setValidationResult(null);
    setLedgerRevision((rev) => rev + 1);
  };

  const handleTampered = async () => {
    await loadRecords();
    setValidationResult(null);
    setLedgerRevision((rev) => rev + 1);
  };

  const handleRefresh = async () => {
    await loadRecords();
    setLedgerRevision((rev) => rev + 1);
  };

  return (
    <div className="app-shell">
      <TopBar
        healthStatus={healthStatus}
        validating={validating}
        onValidate={handleValidateChain}
        validationResult={validationResult}
        onDismissBanner={() => setValidationResult(null)}
      />

      <main className="container">
        <div className="top-grid">
          <IssueForm onIssued={handleIssued} />
          <VerifyLookup ledgerRevision={ledgerRevision} />
        </div>

        <LedgerList
          records={records}
          loading={recordsLoading}
          error={recordsError}
          onRefresh={handleRefresh}
          onTampered={handleTampered}
        />
      </main>
    </div>
  );
}
