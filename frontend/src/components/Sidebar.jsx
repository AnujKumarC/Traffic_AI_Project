import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Video, Upload, FileVideo,
  ScanLine, AlertTriangle, Clock, BarChart2,
  FileText, Settings, Shield, ChevronRight
} from 'lucide-react';

const NAV = [
  { path: '/',           label: 'Dashboard',        icon: LayoutDashboard },
  { path: '/live',       label: 'Live Detection',    icon: Video },
  { path: '/upload-image', label: 'Upload Image',    icon: Upload },
  { path: '/upload-video', label: 'Upload Video',    icon: FileVideo },
  { path: '/anpr',       label: 'ANPR System',       icon: ScanLine },
  { path: '/violations', label: 'Violations',        icon: AlertTriangle },
  { path: '/history',    label: 'Detection History', icon: Clock },
  { path: '/analytics',  label: 'Analytics',         icon: BarChart2 },
  { path: '/reports',    label: 'Reports',           icon: FileText },
  { path: '/settings',   label: 'Settings',          icon: Settings },
];

export default function Sidebar({ collapsed, onToggle }) {
  return (
    <aside style={{
      width: collapsed ? 60 : 230,
      minHeight: '100vh',
      background: 'var(--bg-card)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      transition: 'width 0.2s ease',
      flexShrink: 0,
      position: 'sticky',
      top: 0,
      height: '100vh',
      overflowY: 'auto',
      overflowX: 'hidden',
    }}>
      {/* Logo */}
      <div style={{
        padding: collapsed ? '1.1rem 0' : '1.1rem 1rem',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', gap: 10,
        justifyContent: collapsed ? 'center' : 'flex-start',
        minHeight: 60,
      }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          background: 'var(--accent)', display: 'flex',
          alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <Shield size={17} color="#fff" />
        </div>
        {!collapsed && (
          <div>
            <div style={{ fontSize: '0.87rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>AI TrafficVision</div>
            <div style={{ fontSize: '0.67rem', color: 'var(--text-muted)', lineHeight: 1.3 }}>Smart Traffic Police</div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav style={{ padding: '0.5rem 0', flex: 1 }}>
        {!collapsed && (
          <div style={{ padding: '0.6rem 1rem 0.3rem', fontSize: '0.67rem', fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Navigation
          </div>
        )}
        {NAV.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: collapsed ? '0.65rem 0' : '0.6rem 1rem',
              justifyContent: collapsed ? 'center' : 'flex-start',
              textDecoration: 'none',
              color: isActive ? 'var(--accent)' : 'var(--text-muted)',
              background: isActive ? 'var(--accent-light)' : 'transparent',
              borderRight: isActive ? '2px solid var(--accent)' : '2px solid transparent',
              fontSize: '0.83rem',
              fontWeight: isActive ? 600 : 400,
              transition: 'all 0.12s',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
            })}
            title={collapsed ? label : undefined}
          >
            <Icon size={17} style={{ flexShrink: 0 }} />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        style={{
          margin: '0.75rem',
          padding: '0.5rem',
          background: 'transparent',
          border: '1px solid var(--border)',
          borderRadius: 8,
          cursor: 'pointer',
          color: 'var(--text-muted)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <ChevronRight size={16} style={{ transform: collapsed ? 'rotate(0deg)' : 'rotate(180deg)', transition: 'transform 0.2s' }} />
      </button>
    </aside>
  );
}
