import React, { useState, useEffect, useCallback } from 'react';
import { Search, ScanLine, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { StatusBadge } from '../components/ViolationBadge';
import { PageLoader } from '../components/LoadingSpinner';
import { getAnprRecords, searchAnpr } from '../services/api';
import { useToast } from '../components/Toast';

export default function ANPR() {
  const toast = useToast();
  const [records, setRecords] = useState([]);
  const [total, setTotal]     = useState(0);
  const [page, setPage]       = useState(1);
  const [pages, setPages]     = useState(1);
  const [search, setSearch]   = useState('');
  const [loading, setLoading] = useState(true);
  const [searchResult, setSearchResult] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);

  const load = useCallback(async (p = page) => {
    setLoading(true);
    try {
      const res = await getAnprRecords({ page: p, limit: 25, search });
      setRecords(res.data.records);
      setTotal(res.data.total);
      setPages(res.data.pages);
    } catch { toast('Failed to load ANPR records', 'error'); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { setPage(1); }, [search]);
  useEffect(() => { load(page); }, [page, search]);

  const handleSearch = async () => {
    if (!search.trim()) return;
    setSearchLoading(true);
    try {
      const res = await searchAnpr(search.trim());
      setSearchResult(res.data);
    } catch { toast('Search failed', 'error'); }
    finally { setSearchLoading(false); }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">ANPR System</h1>
        <p className="page-subtitle">Automatic Number Plate Recognition — all OCR records from database</p>
      </div>

      {/* Search bar */}
      <div className="card card-sm mb-4">
        <div className="flex gap-3 items-center">
          <div style={{ position: 'relative', flex: 1, maxWidth: 380 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
            <input
              className="input"
              style={{ paddingLeft: 34 }}
              placeholder="Search by plate (e.g. KA01AB4589)…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <button className="btn btn-primary" onClick={handleSearch} disabled={searchLoading}>
            <ScanLine size={15} className={searchLoading ? 'animate-spin' : ''} />
            Search Plate
          </button>
          {searchResult && (
            <button className="btn btn-outline" onClick={() => { setSearchResult(null); setSearch(''); }}>
              Clear
            </button>
          )}
          <button className="btn btn-outline btn-icon ml-auto" onClick={() => load(page)} title="Refresh">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Plate search result */}
      {searchResult && (
        <div className="card mb-4 animate-fade-in" style={{ borderLeft: '3px solid var(--accent)' }}>
          <div className="flex justify-between items-center mb-3">
            <div>
              <h3>Plate Search: <span className="font-mono text-accent">{searchResult.plate}</span></h3>
              <p className="text-xs text-muted mt-1">
                {searchResult.total_detections} ANPR detections • {searchResult.total_violations} violations
              </p>
            </div>
          </div>
          {searchResult.violations.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {searchResult.violations.slice(0, 5).map((v, i) => (
                <div key={i} style={{ padding: '0.5rem 0.85rem', borderRadius: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', fontSize: '0.8rem' }}>
                  <span style={{ color: 'var(--danger)', fontWeight: 600 }}>{v.violation_type}</span>
                  <span className="text-muted"> • {v.location} • {v.timestamp?.slice(0, 10)}</span>
                </div>
              ))}
            </div>
          )}
          {searchResult.violations.length === 0 && (
            <p className="text-sm" style={{ color: 'var(--success)' }}>✓ No violations found for this plate.</p>
          )}
        </div>
      )}

      {/* Records table */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2>ANPR Records</h2>
            <p className="text-xs text-muted mt-1">{total.toLocaleString()} total records</p>
          </div>
        </div>

        {loading ? <PageLoader /> : (
          <>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Plate Number</th>
                    <th>OCR Confidence</th>
                    <th>Vehicle Type</th>
                    <th>Camera</th>
                    <th>Location</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {records.length === 0 && (
                    <tr><td colSpan={7} className="text-center text-muted" style={{ padding: '2rem' }}>No records found.</td></tr>
                  )}
                  {records.map((r, i) => (
                    <tr key={r.id} className="animate-fade-in">
                      <td className="text-muted text-xs">{r.id}</td>
                      <td>
                        <div style={{ position: 'relative', display: 'inline-block' }}>
                          <span className="font-mono" style={{
                            fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent)',
                            background: 'var(--bg-primary)', padding: '3px 10px',
                            borderRadius: 6, border: '1px solid rgba(59,130,246,0.3)',
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                          }}>
                            <ScanLine size={11} />
                            {r.plate_number || 'NO PLATE'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div style={{ width: 60, height: 5, background: 'var(--border)', borderRadius: 99, overflow: 'hidden' }}>
                            <div style={{ width: `${(r.ocr_confidence || 0) * 100}%`, height: '100%', background: r.ocr_confidence >= 0.8 ? 'var(--success)' : r.ocr_confidence >= 0.5 ? 'var(--warning)' : 'var(--danger)', borderRadius: 99 }} />
                          </div>
                          <span className="text-sm">{r.ocr_confidence ? `${(r.ocr_confidence * 100).toFixed(0)}%` : '—'}</span>
                        </div>
                      </td>
                      <td>{r.vehicle_type || '—'}</td>
                      <td style={{ color: 'var(--accent)', fontWeight: 600 }}>{r.camera_id}</td>
                      <td className="text-secondary text-sm truncate" style={{ maxWidth: 160 }}>{r.location}</td>
                      <td className="text-muted text-sm">{r.timestamp?.replace('T', ' ').slice(0, 19)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex justify-between items-center mt-4">
              <span className="text-xs text-muted">Page {page} of {pages}</span>
              <div className="pagination">
                <button className="page-btn" onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1}>
                  <ChevronLeft size={14} />
                </button>
                {[...Array(Math.min(5, pages))].map((_, i) => {
                  const p = Math.max(1, Math.min(pages - 4, page - 2)) + i;
                  return p <= pages ? (
                    <button key={p} className={`page-btn ${page === p ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
                  ) : null;
                })}
                <button className="page-btn" onClick={() => setPage(p => Math.min(pages, p+1))} disabled={page === pages}>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
