import React, { useState, useRef } from 'react';
import { Upload, Image, CheckCircle, AlertTriangle, Cpu, Clock, ScanLine, RefreshCw } from 'lucide-react';
import { ViolationBadge } from '../components/ViolationBadge';
import { useToast } from '../components/Toast';
import { processImage } from '../services/api';

const CAMERAS = [
  { id: 'CAM-01', name: 'Silk Board Junction' },
  { id: 'CAM-02', name: 'MG Road Junction' },
  { id: 'CAM-03', name: 'Hebbal Flyover' },
  { id: 'CAM-04', name: 'KR Puram Junction' },
  { id: 'CAM-05', name: 'Electronic City' },
  { id: 'CAM-06', name: 'Majestic Circle' },
  { id: 'CAM-07', name: 'Whitefield Junction' },
  { id: 'CAM-08', name: 'Yeshwanthpur Circle' },
];

export default function UploadImage() {
  const toast = useToast();
  const fileRef = useRef();
  const [file, setFile]           = useState(null);
  const [preview, setPreview]     = useState(null);
  const [result, setResult]       = useState(null);
  const [violations, setViolations] = useState([]);
  const [detCount, setDetCount]   = useState(0);
  const [procTime, setProcTime]   = useState(0);
  const [loading, setLoading]     = useState(false);
  const [cameraId, setCameraId]   = useState('CAM-01');

  const handleFile = (f) => {
    if (!f) return;
    setFile(f);
    setResult(null);
    setViolations([]);
    setPreview(URL.createObjectURL(f));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f && f.type.startsWith('image/')) handleFile(f);
  };

  const handleProcess = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('camera_id', cameraId);
      form.append('location', CAMERAS.find(c => c.id === cameraId)?.name || cameraId);

      const res = await processImage(form);
      const blob = res.data;
      const url = URL.createObjectURL(blob);
      setResult(url);

      const vCount    = parseInt(res.headers['x-violations-count'] || '0', 10);
      const vJson     = res.headers['x-violations-json'];
      const dCount    = parseInt(res.headers['x-detections-count'] || '0', 10);
      const pTime     = parseFloat(res.headers['x-processing-time'] || '0');

      setDetCount(dCount);
      setProcTime(pTime);

      if (vJson) {
        try { setViolations(JSON.parse(vJson)); } catch { setViolations([]); }
      }

      if (vCount > 0) {
        toast(`${vCount} violation(s) detected and saved to database.`, 'error');
      } else {
        toast('No violations detected. Detection saved to history.', 'success');
      }
    } catch (err) {
      toast('Processing failed. Is the backend running?', 'error');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFile(null); setPreview(null); setResult(null);
    setViolations([]); setDetCount(0); setProcTime(0);
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Upload Image</h1>
        <p className="page-subtitle">Upload a CCTV traffic image for AI violation detection and ANPR</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '1.25rem', alignItems: 'start' }}>
        {/* Left: upload + result */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Camera selector */}
          <div className="card card-sm">
            <div className="flex items-center gap-3">
              <label style={{ fontSize: '0.83rem', color: 'var(--text-muted)', flexShrink: 0 }}>Camera / Location:</label>
              <select className="input" value={cameraId} onChange={e => setCameraId(e.target.value)} style={{ maxWidth: 260 }}>
                {CAMERAS.map(c => <option key={c.id} value={c.id}>{c.id} — {c.name}</option>)}
              </select>
            </div>
          </div>

          {/* Drop zone */}
          {!preview ? (
            <div
              onDrop={handleDrop}
              onDragOver={e => e.preventDefault()}
              onClick={() => fileRef.current.click()}
              style={{
                border: '2px dashed var(--border)',
                borderRadius: 12, padding: '3rem',
                textAlign: 'center', cursor: 'pointer',
                background: 'var(--bg-card)',
                transition: 'border-color 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
            >
              <Image size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem', display: 'block' }} />
              <p style={{ color: 'var(--text-secondary)', marginBottom: 6 }}>Drag & drop a traffic image or click to browse</p>
              <p className="text-xs text-muted">JPG, PNG, BMP supported</p>
              <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />
            </div>
          ) : (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ background: 'var(--bg-primary)', padding: '0.6rem 1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{result ? 'AI Processed Result' : 'Original Image'}</span>
                {result && <span className="badge badge-green">AI Annotated</span>}
                <button className="btn btn-outline btn-sm ml-auto" onClick={reset}>
                  <RefreshCw size={13} /> Reset
                </button>
              </div>
              <img
                src={result || preview}
                alt="Detection result"
                style={{ width: '100%', display: 'block', maxHeight: 500, objectFit: 'contain', background: '#000' }}
              />
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-3">
            <button className="btn btn-primary flex-1" onClick={handleProcess} disabled={!file || loading}>
              <Cpu size={15} className={loading ? 'animate-spin' : ''} />
              {loading ? 'Processing…' : 'Run AI Detection'}
            </button>
            {file && (
              <button className="btn btn-outline" onClick={() => fileRef.current.click()}>
                <Upload size={15} /> Change Image
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />
          </div>
        </div>

        {/* Right: detection results */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Stats */}
          <div className="card">
            <h3 style={{ marginBottom: '0.75rem' }}>Detection Results</h3>
            {!result ? (
              <p className="text-sm text-muted">Upload and process an image to see results here.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div className="flex justify-between items-center" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.6rem' }}>
                  <span className="text-sm text-muted">Vehicles Detected</span>
                  <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{detCount}</span>
                </div>
                <div className="flex justify-between items-center" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.6rem' }}>
                  <span className="text-sm text-muted">Violations Found</span>
                  <span style={{ fontWeight: 700, color: violations.length > 0 ? 'var(--danger)' : 'var(--success)' }}>
                    {violations.length}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted flex items-center gap-1"><Clock size={13} /> Processing Time</span>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{procTime} ms</span>
                </div>
              </div>
            )}
          </div>

          {/* Violations list */}
          {violations.length > 0 && (
            <div className="card animate-fade-in">
              <h3 style={{ marginBottom: '0.75rem', color: 'var(--danger)' }}>
                <AlertTriangle size={15} style={{ display: 'inline', marginRight: 6 }} />
                Detected Violations
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {violations.map((v, i) => (
                  <div key={i} style={{ background: 'var(--bg-primary)', borderRadius: 8, padding: '0.65rem 0.85rem', border: '1px solid rgba(239,68,68,0.2)' }}>
                    <div className="flex justify-between items-start">
                      <ViolationBadge type={v.type} />
                      <span className="text-xs text-muted">{v.time}</span>
                    </div>
                    <div className="flex gap-2 mt-2" style={{ flexWrap: 'wrap' }}>
                      {v.vehicle_type && <span className="badge badge-blue">{v.vehicle_type}</span>}
                      {v.plate && v.plate !== 'NO PLATE' && (
                        <span className="font-mono" style={{ fontSize: '0.75rem', background: 'var(--bg-card)', padding: '2px 8px', borderRadius: 5, color: 'var(--accent)' }}>
                          <ScanLine size={11} style={{ display: 'inline', marginRight: 3 }} />
                          {v.plate}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted mt-1">{v.track_id}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* No violations */}
          {result && violations.length === 0 && (
            <div className="card animate-fade-in" style={{ textAlign: 'center', padding: '1.5rem' }}>
              <CheckCircle size={32} style={{ color: 'var(--success)', margin: '0 auto 0.5rem', display: 'block' }} />
              <p style={{ color: 'var(--success)', fontWeight: 600, fontSize: '0.9rem' }}>No Violations Detected</p>
              <p className="text-xs text-muted mt-1">All vehicles appear to be compliant.</p>
            </div>
          )}

          {/* DB saved notice */}
          {result && (
            <div className="card card-sm" style={{ background: 'var(--accent-light)', border: '1px solid rgba(59,130,246,0.2)' }}>
              <p className="text-xs text-accent">
                ✓ Detection saved to database. View in Detection History or Violations table.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
