import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts';
import { RefreshCw, TrendingUp, AlertTriangle, Car, Camera } from 'lucide-react';
import { PageLoader } from '../components/LoadingSpinner';
import { getAnalytics } from '../services/api';
import { useToast } from '../components/Toast';

const PIE_COLORS = ['#EF4444', '#F59E0B', '#FB923C', '#FBBF24', '#A855F7', '#EC4899', '#3B82F6'];
const VEH_COLORS = ['#3B82F6', '#22C55E', '#F59E0B', '#EF4444', '#A855F7', '#EC4899'];

function SectionTitle({ icon: Icon, title, color = 'var(--accent)' }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <Icon size={16} color={color} />
      <h2 style={{ fontSize: '0.95rem' }}>{title}</h2>
    </div>
  );
}

export default function Analytics() {
  const toast = useToast();
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getAnalytics();
      setData(res.data);
    } catch { toast('Failed to load analytics', 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <PageLoader />;

  const d = data || {};
  const totalViolations30 = (d.daily || []).reduce((a, x) => a + x.violations, 0);
  const totalVehicles30   = (d.daily || []).reduce((a, x) => a + x.vehicles, 0);

  return (
    <div className="page">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">Charts generated from detection database • Last 30 days</p>
        </div>
        <button className="btn btn-outline" onClick={load} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid-4 mb-6 stagger">
        {[
          { label: '30-Day Violations', value: totalViolations30.toLocaleString(), icon: AlertTriangle, color: '#EF4444' },
          { label: '30-Day Vehicles', value: totalVehicles30.toLocaleString(), icon: Car, color: '#22C55E' },
          { label: 'Detection Accuracy', value: `${d.overall_accuracy ?? '—'}%`, icon: TrendingUp, color: 'var(--accent)' },
          { label: 'Avg Processing', value: `${d.avg_processing_ms ?? '—'} ms`, icon: Camera, color: '#F59E0B' },
        ].map((item, i) => (
          <div key={i} className="stat-card animate-fade-in">
            <div className="flex justify-between items-start">
              <span className="stat-label">{item.label}</span>
              <div style={{ width: 32, height: 32, borderRadius: 7, background: `${item.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <item.icon size={15} color={item.color} />
              </div>
            </div>
            <div className="stat-value">{item.value}</div>
          </div>
        ))}
      </div>

      {/* Daily violations chart */}
      <div className="card mb-4">
        <SectionTitle icon={TrendingUp} title="Daily Violations & Vehicles — Last 14 Days" />
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={d.daily || []} barGap={2} barCategoryGap="30%">
            <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid #334155', borderRadius: 8, color: '#F1F5F9', fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
            <Bar dataKey="violations" fill="#EF4444" radius={[4,4,0,0]} name="Violations" />
            <Bar dataKey="vehicles"   fill="#3B82F6" radius={[4,4,0,0]} name="Vehicles" opacity={0.5} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
        {/* Violation type distribution */}
        <div className="card">
          <SectionTitle icon={AlertTriangle} title="Violation Distribution" color="#EF4444" />
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={d.violation_distribution || []} dataKey="count" nameKey="type" cx="50%" cy="50%" outerRadius={75} label={({ type, percent }) => `${type?.split(' ')[0]} ${(percent*100).toFixed(0)}%`} labelLine={false} fontSize={10}>
                {(d.violation_distribution || []).map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Vehicle type distribution */}
        <div className="card">
          <SectionTitle icon={Car} title="Vehicle Type Distribution" color="#22C55E" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.5rem' }}>
            {(d.vehicle_distribution || []).map((item, i) => {
              const max = Math.max(...(d.vehicle_distribution || []).map(x => x.count), 1);
              return (
                <div key={i} className="flex items-center gap-3">
                  <span style={{ width: 55, fontSize: '0.78rem', color: 'var(--text-secondary)', textAlign: 'right' }}>{item.type}</span>
                  <div style={{ flex: 1, height: 8, background: 'var(--border)', borderRadius: 99, overflow: 'hidden' }}>
                    <div style={{ width: `${(item.count / max) * 100}%`, height: '100%', background: VEH_COLORS[i % VEH_COLORS.length], borderRadius: 99, transition: 'width 0.6s ease' }} />
                  </div>
                  <span style={{ width: 45, fontSize: '0.78rem', color: 'var(--text-muted)' }}>{item.count.toLocaleString()}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        {/* Monthly violations trend */}
        <div className="card">
          <SectionTitle icon={TrendingUp} title="Monthly Violations Trend" />
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={d.monthly || []}>
              <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid #334155', borderRadius: 8, color: '#F1F5F9', fontSize: 12 }} />
              <Line type="monotone" dataKey="violations" stroke="#3B82F6" strokeWidth={2} dot={{ fill: '#3B82F6', r: 3 }} name="Violations" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Camera usage */}
        <div className="card">
          <SectionTitle icon={Camera} title="Camera Violation Count" color="#F59E0B" />
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={d.camera_usage || []} layout="vertical" barCategoryGap="25%">
              <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="camera_id" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} width={55} />
              <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid #334155', borderRadius: 8, color: '#F1F5F9', fontSize: 12 }} />
              <Bar dataKey="count" fill="#F59E0B" radius={[0,4,4,0]} name="Violations" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
