import React from 'react';

export default function TopBar({
  healthStatus,
  validating,
  onValidate,
  validationResult,
  onDismissBanner,
}) {
  const isOnline = healthStatus === 'connected';
  const isChecking = healthStatus === 'checking';

  return (
    <header className="topbar-wrapper">
      <div className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            CV
          </div>
          <div>
            <h1>ChainVerify</h1>
            <p className="brand-subtitle">Tamper-Evident Certificate Ledger</p>
          </div>
        </div>

        <div className="topbar-actions">
          <div
            className={`status-pill ${
              isOnline ? 'status-online' : isChecking ? 'status-checking' : 'status-offline'
            }`}
            title="Backend API Health"
          >
            <span className="status-dot" />
            <span>{isChecking ? 'Checking…' : isOnline ? 'Connected' : 'Offline'}</span>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={onValidate}
            disabled={validating || !isOnline}
          >
            {validating ? 'Validating…' : 'Validate Chain'}
          </button>
        </div>
      </div>

      {validationResult && (
        <div
          className={`validation-banner ${
            validationResult.valid ? 'banner-valid' : 'banner-invalid'
          }`}
          role="alert"
        >
          <div className="banner-content">
            {validationResult.valid ? (
              <>
                <strong>Chain Intact:</strong> All {validationResult.totalBlocks} block
                {validationResult.totalBlocks === 1 ? '' : 's'} verified. Every SHA-256 hash and
                link matches.
              </>
            ) : (
              <>
                <strong>Tamper Alert!</strong> Integrity check failed at block index{' '}
                <span className="mono-badge">#{validationResult.brokenIndex}</span>
                {validationResult.reason ? ` — ${validationResult.reason}` : '.'}
              </>
            )}
          </div>
          <button
            type="button"
            className="banner-close"
            onClick={onDismissBanner}
            aria-label="Dismiss validation banner"
          >
            ×
          </button>
        </div>
      )}
    </header>
  );
}
