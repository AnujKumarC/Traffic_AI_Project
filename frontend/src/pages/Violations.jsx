import React, { useState, useEffect, useCallback } from 'react';
import { Search, Filter, RefreshCw, ChevronLeft, ChevronRight, IndianRupee } from 'lucide-react';
import { ViolationBadge, StatusBadge } from '../components/ViolationBadge';
import { PageLoader } from '../components/LoadingSpinner';
import { getViolations, updateViolationStatus } from '../services/api';
import { useToast } from '../components/Toast';

const VIOLATION_TYPES = ['', 'Red Light Jumping', 'Wrong Way Driving', 'Illegal U-Turn', 'Lane Violation', 'Overspeeding', 'No Helmet', 'Triple Riding'];
const STATUSES        = ['', 'Pending', 'Paid', 'Disputed'];

export default function Violations() {
  const toast = useToast();
  const [rows, setRows]             = useState([]);
  const [total, setTotal]           = useState(0);
  const [page, setPage]             = useState(1);
  const [pages, setPages]           = useState(1);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [vtype, setVtype]           = useState('');
  const [status, setStatus]         = useState('');

  const load = useCallback(async (p = page) => {
    setLoading(true);
    try {
      const res = await getViolations({ page: p, limit: 20, search, violation_type: vtype, status });
      setRows(res.data.violations);
      setTotal(res.data.total);
      setPages(res.data.pages);
    } catch { toast('Failed to load violations', 'error'); }
    finally { setLoading(false); }
  }, [page, search, vtype, status]);

  useEffect(() => { setPage(1); }, [search, vtype, status]);
  useEffect(() => { load(page); }, [page, search, vtype, status]);

  const markStatus = async (id, newStatus) => {
    try {
      await updateViolationStatus(id, newStatus);
      setRows(prev => prev.map(r => r.id === id ? { ...r, status: newStatus } : r));
      toast(`Violation #${id} marked as ${newStatus}`, 'success');
    } catch { toast('Failed to update status', 'error'); }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Traffic Violations</h1>
        <p className="page-subtitle">{total.toLocaleString()} total violations in database</p>
      </div>

      {/* Filters */}
      <div className="card card-sm mb-4">
        <div className="flex gap-3 items-center flex-wrap">
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
            <input className="input" style={{ paddingLeft: 32 }} placeholder="Search plate, vehicle, location…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="input" style={{ width: 180 }} value={vtype} onChange={e => setVtype(e.target.value)}>
            <option value="">All Violations</option>
            {VIOLATION_TYPES.slice(1).map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="input" style={{ width: 140 }} value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All Status</option>
            {STATUSES.slice(1).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button className="btn btn-outline btn-icon" onClick={() => load(page)} title="Refresh">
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
                    <th>Vehicle Type</th>
                    <th>Plate Number</th>
                    <th>Violation</th>
                    <th>Camera</th>
                    <th>Location</th>
                    <th>Date & Time</th>
                    <th>Fine</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 && (
                    <tr><td colSpan={10} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>No violations found.</td></tr>
                  )}
                  {rows.map(v => (
                    <tr key={v.id} className="animate-fade-in">
                      <td className="text-xs text-muted">{v.id}</td>
                      <td>{v.vehicle_type || '—'}</td>
                      <td>
                        <span className="font-mono" style={{ fontSize: '0.82rem', color: 'var(--accent)', background: 'var(--bg-primary)', padding: '2px 8px', borderRadius: 5 }}>
                          {v.plate_number || 'NO PLATE'}
                        </span>
                      </td>
                      <td><ViolationBadge type={v.violation_type} /></td>
                      <td style={{ color: 'var(--accent)', fontWeight: 600 }}>{v.camera_id}</td>
                      <td className="text-secondary text-sm truncate" style={{ maxWidth: 140 }}>{v.location}</td>
                      <td className="text-muted text-sm">{v.timestamp?.replace('T', ' ').slice(0, 16)}</td>
                      <td style={{ color: 'var(--warning)', fontWeight: 600 }}>
                        {v.fine_amount ? `₹${Number(v.fine_amount).toLocaleString()}` : '—'}
                      </td>
                      <td><StatusBadge status={v.status} /></td>
                      <td>
                        {v.status === 'Pending' && (
                          <div className="flex gap-1">
                            <button className="btn btn-success btn-sm" onClick={() => markStatus(v.id, 'Paid')}>Paid</button>
                            <button className="btn btn-outline btn-sm" onClick={() => markStatus(v.id, 'Disputed')}>Dispute</button>
                          </div>
                        )}
                        {v.status !== 'Pending' && (
                          <button className="btn btn-outline btn-sm" onClick={() => markStatus(v.id, 'Pending')}>Reopen</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex justify-between items-center mt-4">
              <span className="text-xs text-muted">
                Showing {rows.length} of {total.toLocaleString()} violations • Page {page} of {pages}
              </span>
              <div className="pagination">
                <button className="page-btn" onClick={() => setPage(1)} disabled={page === 1}>«</button>
                <button className="page-btn" onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1}>
                  <ChevronLeft size={14} />
                </button>
                {[...Array(Math.min(5, pages))].map((_, i) => {
                  const p = Math.max(1, Math.min(pages-4, page-2)) + i;
                  return p <= pages ? (
                    <button key={p} className={`page-btn ${page === p ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
                  ) : null;
                })}
                <button className="page-btn" onClick={() => setPage(p => Math.min(pages, p+1))} disabled={page === pages}>
                  <ChevronRight size={14} />
                </button>
                <button className="page-btn" onClick={() => setPage(pages)} disabled={page === pages}>»</button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
