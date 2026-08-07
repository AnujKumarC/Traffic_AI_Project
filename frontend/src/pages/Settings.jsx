import React, { useState, useEffect } from 'react';
import { Save, RefreshCw, CheckCircle, Cpu, Database, Shield, Camera } from 'lucide-react';
import { PageLoader } from '../components/LoadingSpinner';
import { getSettings, updateSettings, getCameras } from '../services/api';
import { StatusBadge } from '../components/ViolationBadge';
import { useToast } from '../components/Toast';

function Section({ icon: Icon, title, children }) {
  return (
    <div className="card mb-4">
      <div className="flex items-center gap-2 mb-4" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
        <Icon size={16} style={{ color: 'var(--accent)' }} />
        <h2 style={{ fontSize: '0.95rem' }}>{title}</h2>
      </div>
      {children}
    </div>
  );
}

function SettingRow({ label, hint, children }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 260px', gap: '1rem', alignItems: 'center', marginBottom: '0.85rem' }}>
      <div>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: 500 }}>{label}</p>
        {hint && <p className="text-xs text-muted mt-1">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

export default function Settings() {
  const toast = useToast();
  const [settings, setSettings] = useState({});
  const [cameras, setCameras]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [saved, setSaved]       = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [sRes, cRes] = await Promise.all([getSettings(), getCameras()]);
      setSettings(sRes.data);
      setCameras(cRes.data.cameras || []);
    } catch { toast('Failed to load settings', 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const update = (key, value) => setSettings(prev => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateSettings(settings);
      setSaved(true);
      toast('Settings saved successfully.', 'success');
      setTimeout(() => setSaved(false), 3000);
    } catch { toast('Failed to save settings.', 'error'); }
    finally { setSaving(false); }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="page">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">AI model configuration, camera management, and system preferences</p>
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saved ? <CheckCircle size={15} /> : <Save size={15} className={saving ? 'animate-spin' : ''} />}
          {saving ? 'Saving…' : saved ? 'Saved!' : 'Save Changes'}
        </button>
      </div>

      {/* AI Detection Settings */}
      <Section icon={Cpu} title="AI Detection Configuration">
        <SettingRow
          label="Vehicle Detection Confidence"
          hint="Minimum confidence for YOLO vehicle detection (0.0 – 1.0)"
        >
          <div className="flex items-center gap-3">
            <input
              type="range" min="0.1" max="0.9" step="0.05"
              value={settings.confidence_threshold || 0.25}
              onChange={e => update('confidence_threshold', e.target.value)}
              style={{ flex: 1 }}
            />
            <span style={{ width: 40, fontWeight: 600, color: 'var(--accent)', fontSize: '0.85rem' }}>
              {parseFloat(settings.confidence_threshold || 0.25).toFixed(2)}
            </span>
          </div>
        </SettingRow>

        <SettingRow
          label="OCR Confidence Threshold"
          hint="Minimum confidence for EasyOCR plate recognition"
        >
          <div className="flex items-center gap-3">
            <input
              type="range" min="0.1" max="0.9" step="0.05"
              value={settings.ocr_threshold || 0.35}
              onChange={e => update('ocr_threshold', e.target.value)}
              style={{ flex: 1 }}
            />
            <span style={{ width: 40, fontWeight: 600, color: 'var(--accent)', fontSize: '0.85rem' }}>
              {parseFloat(settings.ocr_threshold || 0.35).toFixed(2)}
            </span>
          </div>
        </SettingRow>

        <SettingRow
          label="Plate Detection Confidence"
          hint="Minimum confidence for license plate localization model"
        >
          <div className="flex items-center gap-3">
            <input
              type="range" min="0.1" max="0.9" step="0.05"
              value={settings.plate_conf_threshold || 0.35}
              onChange={e => update('plate_conf_threshold', e.target.value)}
              style={{ flex: 1 }}
            />
            <span style={{ width: 40, fontWeight: 600, color: 'var(--accent)', fontSize: '0.85rem' }}>
              {parseFloat(settings.plate_conf_threshold || 0.35).toFixed(2)}
            </span>
          </div>
        </SettingRow>

        <SettingRow label="AI Model" hint="Currently active detection pipeline">
          <select className="input" value={settings.ai_model || 'YOLOv8 + EasyOCR'} onChange={e => update('ai_model', e.target.value)}>
            <option>YOLOv8 + EasyOCR</option>
            <option>YOLOv8n (Nano) + EasyOCR</option>
          </select>
        </SettingRow>

        <SettingRow label="Auto-Fine Detection" hint="Automatically assign fine amounts to detected violations">
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={settings.auto_fine === 'true'}
              onChange={e => update('auto_fine', String(e.target.checked))}
              style={{ width: 16, height: 16, accentColor: 'var(--accent)' }}
            />
            <span className="text-sm">{settings.auto_fine === 'true' ? 'Enabled' : 'Disabled'}</span>
          </label>
        </SettingRow>
      </Section>

      {/* System Settings */}
      <Section icon={Database} title="System & Database">
        <SettingRow label="Database Path" hint="SQLite database file location">
          <input className="input" value={settings.db_path || ''} readOnly style={{ opacity: 0.6 }} />
        </SettingRow>
        <SettingRow label="Data Retention (days)" hint="How long to keep detection records">
          <input className="input" type="number" min="7" max="365" value={settings.retention_days || 90}
            onChange={e => update('retention_days', e.target.value)} />
        </SettingRow>
        <SettingRow label="Alert Email" hint="Email for violation alerts (optional)">
          <input className="input" type="email" placeholder="traffic@example.gov.in"
            value={settings.alert_email || ''} onChange={e => update('alert_email', e.target.value)} />
        </SettingRow>
      </Section>

      {/* Camera Status */}
      <Section icon={Camera} title="Camera Configuration">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Camera ID</th>
                <th>Name</th>
                <th>Location</th>
                <th>Resolution</th>
                <th>Status</th>
                <th>Vehicles Today</th>
                <th>Violations Today</th>
              </tr>
            </thead>
            <tbody>
              {cameras.map(c => (
                <tr key={c.id}>
                  <td style={{ color: 'var(--accent)', fontWeight: 600 }}>{c.id}</td>
                  <td>{c.name}</td>
                  <td className="text-secondary text-sm">{c.location}</td>
                  <td className="text-muted text-sm">{c.resolution}</td>
                  <td><StatusBadge status={c.status} /></td>
                  <td style={{ color: 'var(--accent)' }}>{c.vehicles_today}</td>
                  <td style={{ color: c.violations_today > 0 ? 'var(--danger)' : 'var(--success)' }}>{c.violations_today}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* Models status */}
      <Section icon={Shield} title="Loaded AI Models">
        {[
          { name: 'Vehicle Detection',     model: 'yolov8n.pt',                desc: 'YOLOv8 Nano — Cars, Bikes, Buses, Trucks' },
          { name: 'Traffic Light',         model: 'traffic_light_best.pt',     desc: 'Red / Green / Yellow signal detection' },
          { name: 'Lane Boundary',         model: 'lane_best.pt',              desc: 'Solid / Dashed lane detection' },
          { name: 'Wrong Way',             model: 'wrong_way_best.pt',         desc: 'Vehicle trajectory analysis' },
          { name: 'Helmet / Safety',       model: 'safety_best.pt',            desc: 'Helmet presence detection for 2-wheelers' },
          { name: 'License Plate',         model: 'best.pt',                   desc: 'YOLO plate localizer' },
          { name: 'OCR Engine',            model: 'EasyOCR (en)',              desc: 'CLAHE + multi-pass text extraction' },
        ].map((m, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0.6rem 0', borderBottom: i < 6 ? '1px solid var(--border-light)' : 'none' }}>
            <div style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--success)', flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: 500 }}>{m.name}</span>
              <span className="text-xs text-muted ml-auto" style={{ marginLeft: '0.5rem' }}>{m.desc}</span>
            </div>
            <span className="font-mono text-xs text-muted">{m.model}</span>
          </div>
        ))}
      </Section>
    </div>
  );
}
