import React, { useEffect, useState } from 'react';
import { Camera, Car, AlertTriangle, ScanLine, Cpu, Clock, RefreshCw, ArrowUpRight } from 'lucide-react';
import StatCard from '../components/StatCard';
import { ViolationBadge, StatusBadge } from '../components/ViolationBadge';
import { PageLoader } from '../components/LoadingSpinner';
import { getDashboard } from '../services/api';

const VIOLATION_COLOR = {
  'Red Light Jumping': '#EF4444', 'Wrong Way Driving': '#F87171',
  'Illegal U-Turn': '#F59E0B', 'Lane Violation': '#FBBF24',
  'Overspeeding': '#FB923C', 'No Helmet': '#A855F7', 'Triple Riding': '#EC4899',
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const load = async () => {
    try {
      setLoading(true);
      const res = await getDashboard();
      setData(res.data);
      setLastRefresh(new Date());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  // Auto-refresh every 60s
  useEffect(() => {
    const id = setInterval(load, 60000);
    return () => clearInterval(id);
  }, []);

  if (loading && !data) return <PageLoader />;

  const d = data || {};

  return (
    <div className="page">
      {/* Header row */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="page-title">Command Center</h1>
          <p className="page-subtitle">Karnataka Traffic Police • AI-Based Monitoring</p>
        </div>
        <button className="btn btn-outline" onClick={load} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid-4 stagger mb-6">
        <StatCard
          label="Active Cameras"
          value={`${d.cameras_online ?? '—'} / ${d.cameras_total ?? '—'}`}
          icon={Camera}
          iconColor="var(--accent)"
          subtitle="100% Online"
          accent="var(--accent)"
        />
        <StatCard
          label="Vehicles Detected Today"
          value={d.vehicles_today?.toLocaleString() ?? '—'}
          icon={Car}
          iconColor="#22C55E"
          changePct={d.vehicles_change_pct}
          accent="#22C55E"
        />
        <StatCard
          label="Violations Today"
          value={d.violations_today?.toLocaleString() ?? '—'}
          icon={AlertTriangle}
          iconColor="#EF4444"
          changePct={d.violations_change_pct}
          accent="#EF4444"
        />
        <StatCard
          label="Plates Recognized"
          value={d.plates_today?.toLocaleString() ?? '—'}
          icon={ScanLine}
          iconColor="#A855F7"
          changePct={d.plates_change_pct}
          accent="#A855F7"
        />
        <StatCard
          label="Detection Accuracy"
          value={`${d.detection_accuracy ?? '—'}%`}
          icon={Cpu}
          iconColor="var(--accent)"
          subtitle="YOLOv8 + EasyOCR"
        />
        <StatCard
          label="Avg Processing Time"
          value={`${d.avg_processing_ms ?? '—'} ms`}
          icon={Clock}
          iconColor="#F59E0B"
          subtitle="Per frame"
        />
      </div>

      {/* Recent Violations */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2>Recent Violations</h2>
            <p className="text-xs text-muted mt-1">Last detected — auto-refreshes every 60s</p>
          </div>
          <a href="/violations" style={{ textDecoration: 'none' }}>
            <button className="btn btn-outline btn-sm">
              View All <ArrowUpRight size={13} />
            </button>
          </a>
        </div>

        {(!d.recent_violations || d.recent_violations.length === 0) ? (
          <div className="empty-state">No violations detected today.</div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Camera</th>
                  <th>Vehicle Type</th>
                  <th>Plate Number</th>
                  <th>Violation</th>
                  <th>Location</th>
                  <th>Time</th>
                  <th>Fine</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {d.recent_violations.map((v, i) => (
                  <tr key={v.id || i} className="animate-fade-in">
                    <td style={{ color: 'var(--accent)', fontWeight: 600 }}>{v.camera_id}</td>
                    <td>{v.vehicle_type || '—'}</td>
                    <td>
                      <span className="font-mono" style={{ fontSize: '0.8rem', color: 'var(--text-primary)', background: 'var(--bg-primary)', padding: '2px 8px', borderRadius: 5 }}>
                        {v.plate_number || 'NO PLATE'}
                      </span>
                    </td>
                    <td><ViolationBadge type={v.violation_type} /></td>
                    <td className="text-secondary text-sm truncate" style={{ maxWidth: 160 }}>{v.location}</td>
                    <td className="text-muted text-sm">{v.timestamp?.slice(11, 19)}</td>
                    <td style={{ color: 'var(--warning)', fontWeight: 600 }}>
                      {v.fine_amount ? `₹${v.fine_amount.toLocaleString()}` : '—'}
                    </td>
                    <td><StatusBadge status={v.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-muted mt-4" style={{ textAlign: 'right' }}>
        Last refreshed: {lastRefresh.toLocaleTimeString('en-IN')}
      </p>
    </div>
  );
}
