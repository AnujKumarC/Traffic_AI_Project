import React from 'react';

const VIOLATION_STYLES = {
  'Red Light Jumping':  { bg: 'rgba(239,68,68,0.12)',   color: '#EF4444' },
  'Wrong Way Driving':  { bg: 'rgba(239,68,68,0.15)',   color: '#F87171' },
  'Illegal U-Turn':     { bg: 'rgba(245,158,11,0.12)',  color: '#F59E0B' },
  'Lane Violation':     { bg: 'rgba(245,158,11,0.12)',  color: '#FBBF24' },
  'Overspeeding':       { bg: 'rgba(249,115,22,0.12)',  color: '#FB923C' },
  'No Helmet':          { bg: 'rgba(168,85,247,0.12)',  color: '#A855F7' },
  'Triple Riding':      { bg: 'rgba(236,72,153,0.12)',  color: '#EC4899' },
  'Lane Crossing':      { bg: 'rgba(245,158,11,0.12)',  color: '#FBBF24' },
  'COMPLIANT':          { bg: 'rgba(34,197,94,0.12)',   color: '#22C55E' },
};

const STATUS_STYLES = {
  'Pending': { bg: 'rgba(245,158,11,0.12)', color: '#F59E0B' },
  'Paid':    { bg: 'rgba(34,197,94,0.12)',  color: '#22C55E' },
  'Disputed':{ bg: 'rgba(59,130,246,0.12)', color: '#3B82F6' },
  'Online':  { bg: 'rgba(34,197,94,0.12)',  color: '#22C55E' },
  'Offline': { bg: 'rgba(239,68,68,0.12)',  color: '#EF4444' },
};

export function ViolationBadge({ type }) {
  const style = VIOLATION_STYLES[type] || { bg: 'rgba(100,116,139,0.15)', color: '#94A3B8' };
  return (
    <span style={{
      display: 'inline-block', padding: '2px 10px', borderRadius: 999,
      fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.02em',
      background: style.bg, color: style.color,
    }}>
      {type || 'Unknown'}
    </span>
  );
}

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || { bg: 'rgba(100,116,139,0.15)', color: '#94A3B8' };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '2px 10px', borderRadius: 999,
      fontSize: '0.72rem', fontWeight: 600,
      background: style.bg, color: style.color,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: style.color, display: 'inline-block' }} />
      {status}
    </span>
  );
}
