import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Loader2 } from "lucide-react";
import Layout from "./components/Layout";

const Landing = lazy(() => import("./pages/Landing"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const UrlScanner = lazy(() => import("./pages/UrlScanner"));
const PhishingDetector = lazy(() => import("./pages/PhishingDetector"));
const PasswordAuditor = lazy(() => import("./pages/PasswordAuditor"));
const FileScanner = lazy(() => import("./pages/FileScanner"));
const Assistant = lazy(() => import("./pages/Assistant"));
const History = lazy(() => import("./pages/History"));
const Passport = lazy(() => import("./pages/Passport"));
const Methodology = lazy(() => import("./pages/Methodology"));
const Settings = lazy(() => import("./pages/Settings"));

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3" role="status" aria-live="polite">
      <Loader2 className="h-6 w-6 animate-spin text-cyan-300" />
      <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Loading module</p>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/url-scanner" element={<UrlScanner />} />
          <Route path="/phishing" element={<PhishingDetector />} />
          <Route path="/password" element={<PasswordAuditor />} />
          <Route path="/file-scanner" element={<FileScanner />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/history" element={<History />} />
          <Route path="/passport" element={<Passport />} />
          <Route path="/methodology" element={<Methodology />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
