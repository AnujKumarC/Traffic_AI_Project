import React, { useState, useEffect, useCallback } from 'react';
import { Search, Download, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { ViolationBadge } from '../components/ViolationBadge';
import { PageLoader } from '../components/LoadingSpinner';
import { getHistory, exportHistoryCsv } from '../services/api';
import { useToast } from '../components/Toast';

const VIOLATION_TYPES = ['', 'Red Light Jumping', 'Wrong Way Driving', 'Illegal U-Turn', 'Lane Violation', 'Overspeeding', 'No Helmet', 'Triple Riding'];
const CAMERAS = ['', 'CAM-01', 'CAM-02', 'CAM-03', 'CAM-04', 'CAM-05', 'CAM-06', 'CAM-07', 'CAM-08'];

export default function History() {
  const toast = useToast();
  const [rows, setRows]   = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage]   = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading]   = useState(true);
  const [exporting, setExporting] = useState(false);
  const [search, setSearch]     = useState('');
  const [vtype, setVtype]       = useState('');
  const [camera, setCamera]     = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo]     = useState('');

  const load = useCallback(async (p = page) => {
    setLoading(true);
    try {
      const res = await getHistory({ page: p, limit: 25, search, violation_type: vtype, camera_id: camera, date_from: dateFrom, date_to: dateTo });
      setRows(res.data.history);
      setTotal(res.data.total);
      setPages(res.data.pages);
    } catch { toast('Failed to load history', 'error'); }
    finally { setLoading(false); }
  }, [page, search, vtype, camera, dateFrom, dateTo]);

  useEffect(() => { setPage(1); }, [search, vtype, camera, dateFrom, dateTo]);
  useEffect(() => { load(page); }, [page, search, vtype, camera, dateFrom, dateTo]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await exportHistoryCsv({ search, violation_type: vtype, camera_id: camera, date_from: dateFrom, date_to: dateTo });
      const url  = URL.createObjectURL(res.data);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `detection_history_${new Date().toISOString().slice(0,10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast('CSV exported successfully.', 'success');
    } catch { toast('Export failed.', 'error'); }
    finally { setExporting(false); }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="page-title">Detection History</h1>
            <p className="page-subtitle">{total.toLocaleString()} total detections in database</p>
          </div>
          <button className="btn btn-outline" onClick={handleExport} disabled={exporting}>
            <Download size={15} className={exporting ? 'animate-spin' : ''} />
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card card-sm mb-4">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px 140px 140px 140px auto', gap: '0.6rem', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
            <input className="input" style={{ paddingLeft: 32 }} placeholder="Search plate, vehicle, location…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="input" value={vtype} onChange={e => setVtype(e.target.value)}>
            <option value="">All Violations</option>
            {VIOLATION_TYPES.slice(1).map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="input" value={camera} onChange={e => setCamera(e.target.value)}>
            <option value="">All Cameras</option>
            {CAMERAS.slice(1).map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="date" className="input" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          <input type="date" className="input" value={dateTo} onChange={e => setDateTo(e.target.value)} />
          <button className="btn btn-outline btn-icon" onClick={() => load(page)}>
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {loading ? <PageLoader /> : (
          <>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Camera</th>
                    <th>Vehicle Type</th>
                    <th>Plate Number</th>
                    <th>Confidence</th>
                    <th>Violation</th>
                    <th>Location</th>
                    <th>Source</th>
                    <th>Proc. Time</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 && (
                    <tr><td colSpan={10} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>No records found.</td></tr>
                  )}
                  {rows.map(r => (
                    <tr key={r.id} className="animate-fade-in">
                      <td className="text-xs text-muted">{r.id}</td>
                      <td style={{ color: 'var(--accent)', fontWeight: 600 }}>{r.camera_id || '—'}</td>
                      <td>{r.vehicle_type || '—'}</td>
                      <td>
                        <span className="font-mono" style={{ fontSize: '0.8rem', color: 'var(--accent)', background: 'var(--bg-primary)', padding: '2px 7px', borderRadius: 5 }}>
                          {r.plate_number || 'NO PLATE'}
                        </span>
                      </td>
                      <td>
                        {r.confidence ? (
                          <span style={{ color: r.confidence >= 0.8 ? 'var(--success)' : 'var(--warning)', fontWeight: 600 }}>
                            {(r.confidence * 100).toFixed(0)}%
                          </span>
                        ) : '—'}
                      </td>
                      <td>
                        {r.violation_type && r.violation_type !== 'COMPLIANT'
                          ? <ViolationBadge type={r.violation_type} />
                          : <span className="badge badge-green">Compliant</span>}
                      </td>
                      <td className="text-secondary text-sm truncate" style={{ maxWidth: 140 }}>{r.location || '—'}</td>
                      <td>
                        <span className={`badge ${r.source === 'image' ? 'badge-blue' : r.source === 'video' ? 'badge-amber' : 'badge-gray'}`}>
                          {r.source || 'historical'}
                        </span>
                      </td>
                      <td className="text-muted text-sm">{r.processing_ms ? `${r.processing_ms} ms` : '—'}</td>
                      <td className="text-muted text-sm">{r.timestamp?.replace('T', ' ').slice(0, 16)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex justify-between items-center mt-4">
              <span className="text-xs text-muted">Page {page} of {pages} • {total.toLocaleString()} records</span>
              <div className="pagination">
                <button className="page-btn" onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1}><ChevronLeft size={14} /></button>
                {[...Array(Math.min(5, pages))].map((_, i) => {
                  const p = Math.max(1, Math.min(pages-4, page-2)) + i;
                  return p <= pages ? (
                    <button key={p} className={`page-btn ${page === p ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
                  ) : null;
                })}
                <button className="page-btn" onClick={() => setPage(p => Math.min(pages, p+1))} disabled={page === pages}><ChevronRight size={14} /></button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
