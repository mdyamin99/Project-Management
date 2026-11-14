import { Link } from "react-router-dom";
import { ArrowUp, Clock, Globe, Mail, MapPin } from "lucide-react";

import logo from "../../assets/projectflow-logo.jfif";

const YEAR = new Date().getFullYear();

const LINK_GROUPS = [
  {
    title: "Product",
    links: [
      { to: "/", label: "Home" },
      { to: "/dashboard", label: "Dashboard" },
      { to: "/register", label: "Get started" },
    ],
  },
  {
    title: "Company",
    links: [
      { to: "/about", label: "About us" },
      { to: "/contact", label: "Contact us" },
    ],
  },
  {
    title: "Account",
    links: [
      { to: "/login", label: "Sign in" },
      { to: "/register", label: "Sign up" },
      { to: "/forgot-password", label: "Forgot password" },
    ],
  },
];

const CONTACTS = [
  { icon: Mail, label: "hello@projectflow.app" },
  { icon: Clock, label: "Sat–Thu · 9:00–18:00" },
  { icon: MapPin, label: "Remote-first · Dhaka" },
];

export default function SiteFooter() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-slate-950">
      <div className="pointer-events-none absolute inset-x-0 -top-24 h-64 bg-gradient-to-r from-cyan-500/10 via-violet-500/10 to-blue-500/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link to="/" className="group inline-flex items-center gap-3">
              <img
                src={logo}
                alt="ProjectFlow logo"
                className="h-11 w-11 rounded-xl object-cover ring-1 ring-white/10 transition group-hover:ring-cyan-400/50"
              />

              <span className="text-xl font-bold tracking-tight">
                Project
                <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                  Flow
                </span>
              </span>
            </Link>

            <p className="mt-4 max-w-xs text-sm leading-6 text-slate-500">
              One calm workspace to plan projects, track tasks and keep every
              team member in sync — from first idea to final delivery.
            </p>

            <div className="mt-6 flex items-center gap-3">
              <a
                href="https://projectflow.app"
                target="_blank"
                rel="noreferrer"
                aria-label="Website"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-400 transition hover:border-cyan-400/40 hover:bg-cyan-400/10 hover:text-cyan-300"
              >
                <Globe size={17} />
              </a>

              <a
                href="mailto:hello@projectflow.app"
                aria-label="Email us"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-400 transition hover:border-violet-400/40 hover:bg-violet-400/10 hover:text-violet-300"
              >
                <Mail size={17} />
              </a>

              <Link
                to="/contact"
                aria-label="Contact us"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-400 transition hover:border-blue-400/40 hover:bg-blue-400/10 hover:text-blue-300"
              >
                <MapPin size={17} />
              </Link>
            </div>
          </div>

          {LINK_GROUPS.map((group) => (
            <div key={group.title} className="lg:col-span-2">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                {group.title}
              </p>

              <ul className="mt-4 space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-slate-400 transition hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="lg:col-span-2">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
              Contact
            </p>

            <ul className="mt-4 space-y-3">
              {CONTACTS.map((item) => {
                const Icon = item.icon;

                return (
                  <li
                    key={item.label}
                    className="flex items-start gap-2.5 text-sm text-slate-400"
                  >
                    <Icon
                      size={15}
                      className="mt-0.5 shrink-0 text-cyan-400/80"
                    />
                    <span className="break-words">{item.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row">
          <p className="text-xs text-slate-500">
            © {YEAR} ProjectFlow. All rights reserved.
          </p>

          <p className="text-xs text-slate-600">
            Built for teams that plan clearly and ship on time.
          </p>

          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-semibold text-slate-400 transition hover:bg-white/[0.07] hover:text-white"
          >
            Back to top
            <ArrowUp size={14} />
          </button>
        </div>
      </div>
    </footer>
  );
}
