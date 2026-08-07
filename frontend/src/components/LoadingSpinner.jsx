import React from 'react';

export default function LoadingSpinner({ size = 22, text = '' }) {
  return (
    <div className="flex items-center gap-3 justify-center" style={{ padding: '2rem', color: 'var(--text-muted)' }}>
      <div className="spinner" style={{ width: size, height: size }} />
      {text && <span style={{ fontSize: '0.85rem' }}>{text}</span>}
    </div>
  );
}

export function PageLoader() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: 300 }}>
      <div style={{ textAlign: 'center' }}>
        <div className="spinner" style={{ width: 32, height: 32, margin: '0 auto 0.75rem' }} />
        <p className="text-muted text-sm">Loading...</p>
      </div>
    </div>
  );
}
