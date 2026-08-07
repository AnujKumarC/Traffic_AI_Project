import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './components/Toast';
import Layout from './components/Layout';

// Pages
import Dashboard    from './pages/Dashboard';
import LiveDetection from './pages/LiveDetection';
import UploadImage  from './pages/UploadImage';
import UploadVideo  from './pages/UploadVideo';
import ANPR         from './pages/ANPR';
import Violations   from './pages/Violations';
import History      from './pages/History';
import Analytics    from './pages/Analytics';
import Reports      from './pages/Reports';
import Settings     from './pages/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/"              element={<Dashboard />} />
            <Route path="/live"          element={<LiveDetection />} />
            <Route path="/upload-image"  element={<UploadImage />} />
            <Route path="/upload-video"  element={<UploadVideo />} />
            <Route path="/anpr"          element={<ANPR />} />
            <Route path="/violations"    element={<Violations />} />
            <Route path="/history"       element={<History />} />
            <Route path="/analytics"     element={<Analytics />} />
            <Route path="/reports"       element={<Reports />} />
            <Route path="/settings"      element={<Settings />} />
          </Route>
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  );
}
