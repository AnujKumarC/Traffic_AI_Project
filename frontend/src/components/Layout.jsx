import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import { Clock } from 'lucide-react';

const PAGE_TITLES = {
  '/':              { title: 'Dashboard',         sub: 'Karnataka Traffic Police • Command Center' },
  '/live':          { title: 'Live Detection',    sub: 'Real-time CCTV AI processing' },
  '/upload-image':  { title: 'Upload Image',      sub: 'Detect violations in a traffic image' },
  '/upload-video':  { title: 'Upload Video',      sub: 'Process CCTV footage frame by frame' },
  '/anpr':          { title: 'ANPR System',       sub: 'Automatic Number Plate Recognition records' },
  '/violations':    { title: 'Traffic Violations',sub: 'All detected violations with evidence' },
  '/history':       { title: 'Detection History', sub: 'Complete AI detection log' },
  '/analytics':     { title: 'Analytics',         sub: 'Charts and trends from detection database' },
  '/reports':       { title: 'Reports',           sub: 'Generate and download PDF reports' },
  '/settings':      { title: 'Settings',          sub: 'AI model and system configuration' },
};

function useNow() {
  const [now, setNow] = useState(new Date());
  React.useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const now = useNow();
  const meta = PAGE_TITLES[location.pathname] || { title: 'AI TrafficVision', sub: '' };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(c => !c)} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Top bar */}
        <header style={{
          height: 56,
          background: 'var(--bg-card)',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center',
          padding: '0 1.5rem',
          gap: 12,
          position: 'sticky', top: 0, zIndex: 100,
          flexShrink: 0,
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
              {meta.title}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{meta.sub}</div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: '0.78rem', flexShrink: 0 }}>
            <Clock size={14} />
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>
              {now.toLocaleTimeString('en-IN', { hour12: true })}
            </span>
          </div>

          <div style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '4px 12px', borderRadius: 20,
            background: 'rgba(34,197,94,0.12)',
            fontSize: '0.72rem', fontWeight: 600, color: 'var(--success)',
            flexShrink: 0,
          }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)', display: 'inline-block' }} className="animate-pulse" />
            YOLOv8 + EasyOCR Active
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, overflow: 'auto' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
