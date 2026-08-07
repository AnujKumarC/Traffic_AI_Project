import React, { useState, useRef, useEffect } from 'react';
import { Upload, Cpu, AlertTriangle, Video, Eye, Camera } from 'lucide-react';
import { ViolationBadge } from '../components/ViolationBadge';
import { useToast } from '../components/Toast';
import { processImage } from '../services/api';

const CAMERAS = [
  { id: 'CAM-01', name: 'Silk Board Junction',  location: 'Silk Board, Bangalore' },
  { id: 'CAM-02', name: 'MG Road Junction',      location: 'MG Road, Bangalore' },
  { id: 'CAM-03', name: 'Hebbal Flyover',        location: 'Hebbal, Bangalore' },
  { id: 'CAM-04', name: 'KR Puram Junction',     location: 'KR Puram, Bangalore' },
  { id: 'CAM-05', name: 'Electronic City',        location: 'Electronic City, Bangalore' },
  { id: 'CAM-06', name: 'Majestic Circle',       location: 'Majestic, Bangalore' },
  { id: 'CAM-08', name: 'Yeshwanthpur Circle',   location: 'Yeshwanthpur, Bangalore' },
];

const DEMO_VIOLATIONS = [
  { type: 'Red Light Jumping', plate: 'KA01AB4589', vehicle_type: 'Car',   time: '10:17:32', cam: 'CAM-01' },
  { type: 'No Helmet',         plate: 'KA05MK7788', vehicle_type: 'Bike',  time: '10:18:14', cam: 'CAM-02' },
  { type: 'Lane Violation',    plate: 'KA03TR9901', vehicle_type: 'Truck', time: '10:19:05', cam: 'CAM-03' },
  { type: 'Overspeeding',      plate: 'KA51AR7722', vehicle_type: 'Car',   time: '10:19:48', cam: 'CAM-05' },
  { type: 'Illegal U-Turn',    plate: 'KA09CD1234', vehicle_type: 'Auto',  time: '10:20:22', cam: 'CAM-06' },
];

export default function LiveDetection() {
  const toast = useToast();
  const fileRef = useRef();
  const [selectedCam, setSelectedCam] = useState(CAMERAS[0]);
  const [file, setFile]               = useState(null);
  const [preview, setPreview]         = useState(null);
  const [result, setResult]           = useState(null);
  const [loading, setLoading]         = useState(false);
  const [violations, setViolations]   = useState(DEMO_VIOLATIONS);
  const [detCount, setDetCount]       = useState(0);
  const [procTime, setProcTime]       = useState(0);
  const [tick, setTick]               = useState(0);

  // Simulate live stream ticker
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 3000);
    return () => clearInterval(id);
  }, []);

  const handleFile = (f) => {
    if (!f || !f.type.startsWith('image/')) return;
    setFile(f);
    setResult(null);
    setPreview(URL.createObjectURL(f));
  };

  const handleProcess = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('camera_id', selectedCam.id);
      form.append('location', selectedCam.location);

      const res = await processImage(form);
      const url  = URL.createObjectURL(res.data);
      setResult(url);

      const vJson = res.headers['x-violations-json'];
      const dCount = parseInt(res.headers['x-detections-count'] || '0', 10);
      const pTime  = parseFloat(res.headers['x-processing-time'] || '0');
      setDetCount(dCount);
      setProcTime(pTime);

      if (vJson) {
        try {
          const parsed = JSON.parse(vJson);
          if (parsed.length > 0) setViolations(prev => [...parsed, ...prev].slice(0, 20));
        } catch {}
      }
      const vCount = parseInt(res.headers['x-violations-count'] || '0', 10);
      if (vCount > 0) toast(`${vCount} violation(s) detected on ${selectedCam.id}`, 'error');
      else toast('Frame processed — no violations.', 'success');
    } catch {
      toast('Processing failed. Is the backend running?', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page" style={{ paddingBottom: '1.5rem' }}>
      <div className="page-header">
        <h1 className="page-title">Live Detection</h1>
        <p className="page-subtitle">Upload CCTV frames for real-time AI violation detection</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '1.25rem', alignItems: 'start' }}>
        {/* Main CCTV view */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Camera selector bar */}
          <div className="card card-sm">
            <div className="flex gap-2 flex-wrap">
              {CAMERAS.map(c => (
                <button
                  key={c.id}
                  onClick={() => { setSelectedCam(c); setResult(null); setPreview(null); setFile(null); }}
                  style={{
                    padding: '4px 12px', borderRadius: 7, fontSize: '0.78rem', fontWeight: 500,
                    border: '1px solid',
                    borderColor: selectedCam.id === c.id ? 'var(--accent)' : 'var(--border)',
                    background: selectedCam.id === c.id ? 'var(--accent-light)' : 'transparent',
                    color: selectedCam.id === c.id ? 'var(--accent)' : 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  {c.id}
                </button>
              ))}
            </div>
          </div>

          {/* Feed */}
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '0.6rem 1rem', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="badge badge-red" style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444' }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#EF4444', display: 'inline-block' }} className="animate-pulse" />
                LIVE
              </span>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCam.name}</span>
              <span className="text-xs text-muted">({selectedCam.location})</span>
              <span className="text-xs text-muted ml-auto">{selectedCam.id}</span>
            </div>

            <div style={{ position: 'relative', background: '#000', minHeight: 340 }}>
              {(result || preview) ? (
                <img
                  src={result || preview}
                  alt="CCTV Feed"
                  style={{ width: '100%', display: 'block', maxHeight: 450, objectFit: 'contain' }}
                />
              ) : (
                <div style={{ height: 340, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.75rem' }}>
                  <Camera size={40} style={{ color: 'var(--text-muted)' }} />
                  <p className="text-muted text-sm">Upload a CCTV frame to run AI detection</p>
                  <button className="btn btn-outline btn-sm" onClick={() => fileRef.current.click()}>
                    <Upload size={13} /> Select Frame
                  </button>
                </div>
              )}

              {loading && (
                <div style={{
                  position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12,
                }}>
                  <div className="spinner" style={{ width: 36, height: 36 }} />
                  <p style={{ color: '#fff', fontSize: '0.85rem' }}>Running AI detection…</p>
                </div>
              )}
            </div>

            <div style={{ padding: '0.6rem 1rem', background: 'var(--bg-primary)', display: 'flex', gap: 12, alignItems: 'center' }}>
              <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />
              <button className="btn btn-outline btn-sm" onClick={() => fileRef.current.click()}>
                <Upload size={13} /> Upload Frame
              </button>
              <button className="btn btn-primary btn-sm" onClick={handleProcess} disabled={!file || loading}>
                <Cpu size={13} className={loading ? 'animate-spin' : ''} />
                {loading ? 'Processing…' : 'Run Detection'}
              </button>
              {procTime > 0 && <span className="text-xs text-muted ml-auto">{procTime} ms</span>}
            </div>
          </div>
        </div>

        {/* Live detection stream */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Eye size={15} style={{ color: 'var(--accent)' }} />
              <span style={{ fontWeight: 600, fontSize: '0.87rem' }}>Detection Stream</span>
              <span className="badge badge-blue ml-auto">Real-Time</span>
            </div>
            <div style={{ maxHeight: 480, overflowY: 'auto', padding: '0.5rem' }}>
              {violations.map((v, i) => (
                <div
                  key={i}
                  className="animate-fade-in"
                  style={{
                    padding: '0.65rem 0.75rem', borderRadius: 8, marginBottom: 6,
                    background: i === 0 ? 'rgba(239,68,68,0.06)' : 'var(--bg-primary)',
                    border: `1px solid ${i === 0 ? 'rgba(239,68,68,0.2)' : 'var(--border-light)'}`,
                  }}
                >
                  <div className="flex justify-between items-start mb-1">
                    <ViolationBadge type={v.type} />
                    <span className="text-xs text-muted">{v.time}</span>
                  </div>
                  <div className="flex gap-2 items-center flex-wrap mt-1">
                    <span className="badge badge-blue" style={{ fontSize: '0.67rem' }}>{v.vehicle_type}</span>
                    <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--accent)', background: 'var(--bg-card)', padding: '2px 7px', borderRadius: 5 }}>
                      {v.plate}
                    </span>
                  </div>
                  {v.cam && <p className="text-xs text-muted mt-1">{v.cam}</p>}
                </div>
              ))}
            </div>
          </div>

          {/* Stats */}
          {detCount > 0 && (
            <div className="card card-sm animate-fade-in">
              <div className="flex justify-between">
                <span className="text-sm text-muted">Vehicles in frame</span>
                <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{detCount}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
