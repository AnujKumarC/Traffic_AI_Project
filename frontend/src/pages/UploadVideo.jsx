import React, { useState, useRef } from 'react';
import { FileVideo, Cpu, Download, AlertTriangle, CheckCircle, Clock, RefreshCw } from 'lucide-react';
import { ViolationBadge } from '../components/ViolationBadge';
import { useToast } from '../components/Toast';
import { processVideo } from '../services/api';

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

export default function UploadVideo() {
  const toast = useToast();
  const fileRef = useRef();
  const [file, setFile]         = useState(null);
  const [loading, setLoading]   = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage]       = useState('');
  const [result, setResult]     = useState(null);
  const [violations, setViolations] = useState([]);
  const [procTime, setProcTime] = useState(0);
  const [cameraId, setCameraId] = useState('CAM-01');

  const handleFile = (f) => {
    if (!f) return;
    setFile(f); setResult(null); setViolations([]);
  };

  const handleProcess = async () => {
    if (!file) return;
    setLoading(true); setProgress(0); setStage('Uploading video…');
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('camera_id', cameraId);
      form.append('location', CAMERAS.find(c => c.id === cameraId)?.name || cameraId);

      const res = await processVideo(form, (e) => {
        if (e.total) {
          const pct = Math.round((e.loaded / e.total) * 100);
          setProgress(Math.min(pct, 30));
          setStage(pct < 100 ? `Uploading… ${pct}%` : 'Processing frames…');
        }
      });

      setStage('Finalizing…');
      setProgress(95);

      const blob = new Blob([res.data], { type: 'video/mp4' });
      const url  = URL.createObjectURL(blob);
      setResult(url);
      setProgress(100);

      const vJson = res.headers['x-violations-json'];
      const pTime = parseFloat(res.headers['x-processing-time'] || '0');
      setProcTime(pTime);

      if (vJson) {
        try { setViolations(JSON.parse(vJson)); } catch { setViolations([]); }
      }

      const vCount = parseInt(res.headers['x-violations-count'] || '0', 10);
      setStage('Done');
      if (vCount > 0) {
        toast(`Video processed. ${vCount} violation(s) detected and saved.`, 'error');
      } else {
        toast('Video processed successfully. No violations found.', 'success');
      }
    } catch (err) {
      toast('Video processing failed. Check backend logs.', 'error');
      setStage('Error');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result;
    a.download = `processed_${file?.name || 'video.mp4'}`;
    a.click();
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Upload Video</h1>
        <p className="page-subtitle">Process CCTV footage frame-by-frame with full AI pipeline</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '1.25rem', alignItems: 'start' }}>
        {/* Left */}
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
          {!file ? (
            <div
              onClick={() => fileRef.current.click()}
              style={{
                border: '2px dashed var(--border)', borderRadius: 12,
                padding: '3rem', textAlign: 'center', cursor: 'pointer',
                background: 'var(--bg-card)',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
            >
              <FileVideo size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem', display: 'block' }} />
              <p style={{ color: 'var(--text-secondary)', marginBottom: 6 }}>Click to select CCTV video footage</p>
              <p className="text-xs text-muted">MP4, AVI, MOV supported • Max recommended: 100MB</p>
              <input ref={fileRef} type="file" accept="video/*" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />
            </div>
          ) : (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '0.6rem 1rem', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileVideo size={15} style={{ color: 'var(--accent)' }} />
                <span className="text-sm" style={{ flex: 1 }}>{file.name}</span>
                <span className="text-xs text-muted">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
                {!loading && (
                  <button className="btn btn-outline btn-sm" onClick={() => { setFile(null); setResult(null); }}>
                    <RefreshCw size={12} /> Change
                  </button>
                )}
              </div>

              {/* Processed video player */}
              {result ? (
                <video src={result} controls style={{ width: '100%', display: 'block', background: '#000', maxHeight: 420 }} />
              ) : (
                <div style={{ height: 200, background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <p className="text-muted text-sm">
                    {loading ? stage : 'Click "Process Video" to run AI detection'}
                  </p>
                </div>
              )}

              {/* Progress bar */}
              {loading && (
                <div style={{ padding: '0.75rem 1rem' }}>
                  <div className="flex justify-between mb-2">
                    <span className="text-xs text-muted">{stage}</span>
                    <span className="text-xs text-accent">{progress}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3">
            <button className="btn btn-primary flex-1" onClick={handleProcess} disabled={!file || loading}>
              <Cpu size={15} className={loading ? 'animate-spin' : ''} />
              {loading ? 'Processing…' : 'Process Video'}
            </button>
            {result && (
              <button className="btn btn-success" onClick={handleDownload}>
                <Download size={15} /> Download Result
              </button>
            )}
          </div>
        </div>

        {/* Right panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="card">
            <h3 style={{ marginBottom: '0.75rem' }}>Processing Results</h3>
            {!result ? (
              <p className="text-sm text-muted">Process a video to see AI detection results.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <div className="flex justify-between items-center" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                  <span className="text-sm text-muted">Violations Found</span>
                  <span style={{ fontWeight: 700, color: violations.length > 0 ? 'var(--danger)' : 'var(--success)' }}>
                    {violations.length}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted flex items-center gap-1"><Clock size={13} /> Total Processing</span>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    {procTime > 1000 ? `${(procTime/1000).toFixed(1)}s` : `${procTime}ms`}
                  </span>
                </div>
              </div>
            )}
          </div>

          {violations.length > 0 && (
            <div className="card animate-fade-in">
              <h3 style={{ marginBottom: '0.75rem', color: 'var(--danger)' }}>
                <AlertTriangle size={14} style={{ display: 'inline', marginRight: 6 }} />
                Detected Violations
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: 360, overflowY: 'auto' }}>
                {violations.map((v, i) => (
                  <div key={i} style={{ background: 'var(--bg-primary)', borderRadius: 8, padding: '0.6rem 0.8rem', border: '1px solid rgba(239,68,68,0.2)' }}>
                    <div className="flex justify-between">
                      <ViolationBadge type={v.type} />
                      <span className="text-xs text-muted">{v.time}</span>
                    </div>
                    <div className="flex gap-2 mt-2" style={{ flexWrap: 'wrap' }}>
                      {v.vehicle_type && <span className="badge badge-blue">{v.vehicle_type}</span>}
                      {v.plate && v.plate !== 'NO PLATE' && (
                        <span className="font-mono text-xs" style={{ background: 'var(--bg-card)', padding: '2px 8px', borderRadius: 5, color: 'var(--accent)' }}>{v.plate}</span>
                      )}
                    </div>
                    <p className="text-xs text-muted mt-1">{v.track_id}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result && violations.length === 0 && (
            <div className="card animate-fade-in" style={{ textAlign: 'center', padding: '1.5rem' }}>
              <CheckCircle size={30} style={{ color: 'var(--success)', margin: '0 auto 0.5rem', display: 'block' }} />
              <p style={{ color: 'var(--success)', fontWeight: 600 }}>No Violations</p>
              <p className="text-xs text-muted mt-1">All tracked vehicles were compliant.</p>
            </div>
          )}

          {result && (
            <div className="card card-sm" style={{ background: 'var(--accent-light)', border: '1px solid rgba(59,130,246,0.2)' }}>
              <p className="text-xs text-accent">✓ All detections saved to database. View in Detection History.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
