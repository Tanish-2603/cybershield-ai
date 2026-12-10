import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Bot,
  FileBadge2,
  FileSearch,
  Fingerprint,
  History,
  KeyRound,
  LayoutDashboard,
  Link2,
  MailWarning,
  Menu,
  Settings,
  ShieldCheck,
  BookOpen,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { cn } from "../lib/utils";

const NAV = [
  {
    title: "Overview",
    links: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/history", label: "Scan History", icon: History },
      { to: "/passport", label: "Cyber Risk Passport", icon: FileBadge2 },
    ],
  },
  {
    title: "Detection",
    links: [
      { to: "/url-scanner", label: "URL Scanner", icon: Link2 },
      { to: "/phishing", label: "Phishing Detector", icon: MailWarning },
      { to: "/password", label: "Password Auditor", icon: KeyRound },
      { to: "/file-scanner", label: "File Scanner", icon: FileSearch },
    ],
  },
  {
    title: "Intelligence",
    links: [
      { to: "/assistant", label: "AI Security Assistant", icon: Bot },
      { to: "/methodology", label: "Methodology", icon: BookOpen },
      { to: "/settings", label: "Settings & Privacy", icon: Settings },
    ],
  },
];

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <NavLink to="/" className="flex items-center gap-3" aria-label="CyberShield AI home">
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-cyan-400/90 to-violet-500/90 text-ink-950 shadow-glow">
        <ShieldCheck className="h-5 w-5" strokeWidth={2.4} />
        <span className="absolute inset-0 rounded-xl border border-white/30" />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block font-display text-[15px] font-semibold tracking-tight text-white">
            CYBERSHIELD<span className="text-cyan-300"> AI</span>
          </span>
          <span className="block text-[9px] font-medium uppercase tracking-[0.22em] text-slate-500">
            Threat intelligence
          </span>
        </span>
      )}
    </NavLink>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const [online, setOnline] = useState<boolean | null>(null);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
    const label = NAV.flatMap((group) => group.links).find((link) => link.to === location.pathname)?.label;
    document.title = label ? `${label} · CyberShield AI` : "CyberShield AI";
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    api.health()
      .then(() => active && setOnline(true))
      .catch(() => active && setOnline(false));
    return () => {
      active = false;
    };
  }, []);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo />
        <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setOpen(false)} aria-label="Close menu">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4 pt-1">
        {NAV.map((group) => (
          <div key={group.title}>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">{group.title}</p>
            <div className="space-y-0.5">
              {group.links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) => cn("nav-link !py-2", isActive && "nav-link-active")}
                >
                  <link.icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{link.label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/[0.06] p-4">
        <div className="rounded-xl border border-white/[0.06] bg-gradient-to-br from-cyan-400/[0.07] to-violet-500/[0.05] p-3">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-200">
            <Fingerprint className="h-3.5 w-3.5 text-cyan-300" /> Privacy by design
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
            URLs are never opened. Files are never executed. Passwords never leave the browser.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-white/[0.06] bg-ink-950/80 backdrop-blur-xl lg:block">
        {sidebar}
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden />
          <aside className="absolute inset-y-0 left-0 w-[280px] border-r border-white/10 bg-ink-950 animate-rise-in">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-white/[0.06] bg-ink-950/70 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button className="lg:hidden text-slate-300 hover:text-white" onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 text-[11px] font-medium text-slate-500 sm:flex">
              <span className="uppercase tracking-[0.18em]">Security console</span>
              <span className="text-slate-700">/</span>
              <span className="text-slate-300">
                {NAV.flatMap((g) => g.links).find((l) => l.to === location.pathname)?.label ?? "Overview"}
              </span>
            </div>
            <div className="sm:hidden">
              <Logo compact />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em]",
                online === false
                  ? "border-rose-400/30 bg-rose-400/10 text-rose-200"
                  : "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
              )}
              title={online === false ? "Backend offline" : "Backend online"}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", online === false ? "bg-rose-400" : "bg-emerald-400 animate-pulse-ring")} />
              {online === null ? "Connecting" : online ? "Engine online" : "Engine offline"}
            </span>
            <NavLink to="/dashboard" className="btn-primary hidden !px-3 !py-1.5 !text-xs sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" /> Console
            </NavLink>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1440px] px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-8">
          <div key={location.pathname} className="page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
