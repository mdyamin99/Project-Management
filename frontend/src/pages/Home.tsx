import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  MessageSquare,
  Play,
  Shield,
  Users,
} from "lucide-react";

import SiteNavbar from "../components/site/SiteNavbar";
import SiteFooter from "../components/site/SiteFooter";


const TASK_ROWS = [
  { name: "Gather requirements", progress: 100, status: "Done" },
  { name: "Design system", progress: 72, status: "In progress" },
  { name: "API integration", progress: 45, status: "In progress" },
  { name: "QA & testing", progress: 15, status: "Not started" },
  { name: "Launch checklist", progress: 0, status: "Not started" },
];

const STATUS_STYLES: Record<string, string> = {
  Done: "text-emerald-300",
  "In progress": "text-cyan-300",
  "Not started": "text-slate-500",
};

const STATUS_DOT: Record<string, string> = {
  Done: "bg-emerald-400",
  "In progress": "bg-cyan-400",
  "Not started": "bg-slate-600",
};

const TIMELINE = [
  { label: "Discovery", start: 0, width: 42, color: "bg-cyan-400" },
  { label: "Proposals", start: 6, width: 30, color: "bg-sky-400" },
  { label: "Design", start: 26, width: 40, color: "bg-violet-400" },
  { label: "Build", start: 46, width: 36, color: "bg-amber-400" },
  { label: "Launch", start: 66, width: 30, color: "bg-emerald-400" },
];

const MEMBERS = [
  {
    name: "Jennifer C.",
    role: "Owner",
    chip: "bg-emerald-400/15 text-emerald-300",
  },
  { name: "Bill M.", role: "Editor", chip: "bg-cyan-400/15 text-cyan-300" },
  {
    name: "Adrian D.",
    role: "Viewer",
    chip: "bg-violet-400/15 text-violet-300",
  },
];


function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="absolute -right-40 top-10 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="absolute bottom-0 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-blue-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 sm:py-28 lg:px-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
          Project management, simplified
        </span>

        <h1 className="animate-float mx-auto mt-6 max-w-4xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
          Plan smarter. Ship faster.{" "}
          <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
            Keep every team in sync.
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg">
          ProjectFlow brings your projects, tasks, deadlines and team
          conversations into one clean workspace — so nothing slips through the
          cracks and everyone knows exactly what to do next.
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/register"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-600 px-7 py-3.5 text-sm font-bold text-slate-950 shadow-xl shadow-cyan-500/25 transition hover:brightness-110 sm:w-auto"
          >
            Get started free
            <ArrowRight size={18} />
          </Link>

          <Link
            to="/login"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-7 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/[0.09] sm:w-auto"
          >
            Sign in
          </Link>
        </div>

        <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-sm text-slate-500">
          <li className="flex items-center gap-2">
            <Check size={15} className="text-emerald-400" />
            Free to start
          </li>
          <li className="flex items-center gap-2">
            <Check size={15} className="text-emerald-400" />
            No credit card required
          </li>
          <li className="flex items-center gap-2">
            <Check size={15} className="text-emerald-400" />
            Set up in minutes
          </li>
        </ul>
      </div>
    </section>
  );
}


function PlanningMock() {
  return (
    <div className="relative">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-2xl shadow-slate-950/40">
        <div className="flex items-center gap-2 border-b border-white/10 bg-slate-950 px-4 py-3">
          <span className="h-3 w-3 rounded-full bg-red-400/80" />
          <span className="h-3 w-3 rounded-full bg-amber-400/80" />
          <span className="h-3 w-3 rounded-full bg-emerald-400/80" />

          <span className="ml-3 truncate text-xs font-medium text-slate-500">
            ProjectFlow — Website Redesign
          </span>
        </div>

        <div className="grid grid-cols-[48px_1fr]">
          <div className="flex flex-col items-center gap-4 border-r border-white/10 py-5">
            {[0, 1, 2, 3, 4].map((index) => (
              <span
                key={index}
                className={`h-6 w-6 rounded-lg ${
                  index === 1 ? "bg-cyan-400/80" : "bg-white/[0.07]"
                }`}
              />
            ))}
          </div>

          <div className="space-y-2.5 p-4">
            {TASK_ROWS.map((task) => (
              <div
                key={task.name}
                className="flex items-center gap-3 rounded-lg bg-white/[0.03] px-3 py-2.5"
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[task.status]}`}
                />

                <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-300">
                  {task.name}
                </span>

                <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-white/10 sm:block">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500"
                    style={{ width: `${task.progress}%` }}
                  />
                </div>

                <span
                  className={`w-20 shrink-0 text-right text-[10px] font-semibold ${STATUS_STYLES[task.status]}`}
                >
                  {task.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="absolute -bottom-7 right-1 w-44 rounded-2xl border border-white/10 bg-slate-950/95 p-4 shadow-2xl shadow-black/50 backdrop-blur-xl sm:-right-6 sm:w-52">
        <p className="text-xs font-bold text-white">Tasks</p>

        <div className="mt-3 flex items-center gap-3">
          <div
            className="h-20 w-20 shrink-0 rounded-full"
            style={{
              background:
                "conic-gradient(#22c55e 0 70%, #38bdf8 70% 90%, #3b82f6 90% 100%)",
            }}
          />

          <div className="space-y-1.5 text-[10px] text-slate-400">
            <p className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Completed <b className="text-slate-200">70%</b>
            </p>
            <p className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sky-400" />
              In progress <b className="text-slate-200">20%</b>
            </p>
            <p className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-blue-500" />
              Not started <b className="text-slate-200">10%</b>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}


function TimelineMock() {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-2xl shadow-black/50">
      <div className="flex items-center gap-2 border-b border-white/10 bg-slate-950 px-4 py-3">
        <span className="h-3 w-3 rounded-full bg-red-400/80" />
        <span className="h-3 w-3 rounded-full bg-amber-400/80" />
        <span className="h-3 w-3 rounded-full bg-emerald-400/80" />

        <span className="ml-3 truncate text-xs font-medium text-slate-500">
          ProjectFlow — Q4 Timeline
        </span>
      </div>

      <div className="space-y-3 p-5">
        <div className="flex items-center gap-4 text-[10px] uppercase tracking-wider text-slate-600">
          <span className="w-24 shrink-0 sm:w-28">Workstream</span>
          <div className="flex flex-1 justify-between">
            <span>Week 1</span>
            <span className="hidden sm:inline">Week 3</span>
            <span>Week 5</span>
            <span className="hidden sm:inline">Week 7</span>
            <span>Week 9</span>
          </div>
        </div>

        {TIMELINE.map((row) => (
          <div key={row.label} className="flex items-center gap-4">
            <span className="w-24 shrink-0 truncate text-xs text-slate-400 sm:w-28">
              {row.label}
            </span>

            <div className="relative h-7 flex-1 rounded-md bg-white/[0.04]">
              <div
                className={`absolute inset-y-1.5 rounded ${row.color} shadow-lg`}
                style={{ left: `${row.start}%`, width: `${row.width}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


function PhoneMock() {
  return (
    <div className="w-56 rounded-[2.2rem] border-[6px] border-cyan-400/60 bg-slate-900 p-3 shadow-2xl shadow-cyan-500/20">
      <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-white/20" />

      <div className="space-y-3 rounded-2xl bg-slate-950/80 p-3">
        <span className="inline-flex rounded-md border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
          Started
        </span>

        <p className="text-sm font-semibold leading-snug text-white">
          Prepare sprint demo
        </p>

        <div className="flex items-center justify-between text-[10px] text-slate-500">
          <span>Due 20 Aug</span>
          <span className="text-amber-300">● High</span>
        </div>

        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" />
        </div>

        <div className="space-y-2 pt-1">
          {[
            { label: "Collect final designs", done: true },
            { label: "Review with the team", done: true },
            { label: "Record walkthrough video", done: false },
          ].map((item) => (
            <p
              key={item.label}
              className={`flex items-center gap-2 text-[11px] ${
                item.done ? "text-slate-500 line-through" : "text-slate-300"
              }`}
            >
              <span
                className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border ${
                  item.done
                    ? "border-emerald-400 bg-emerald-400/20 text-emerald-300"
                    : "border-white/25"
                }`}
              >
                {item.done && <Check size={9} strokeWidth={3} />}
              </span>
              {item.label}
            </p>
          ))}
        </div>
      </div>

      <div className="mt-3 flex justify-center gap-10 text-[9px] text-slate-600">
        <span>TO DO</span>
        <span>FILES</span>
      </div>
    </div>
  );
}


function CollaborationMock() {
  return (
    <div className="relative">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-2xl shadow-slate-950/40">
        <div className="flex items-center gap-2 border-b border-white/10 bg-slate-950 px-4 py-3">
          <span className="h-3 w-3 rounded-full bg-red-400/80" />
          <span className="h-3 w-3 rounded-full bg-amber-400/80" />
          <span className="h-3 w-3 rounded-full bg-emerald-400/80" />

          <span className="ml-3 truncate text-xs font-medium text-slate-500">
            ProjectFlow — App Implementation
          </span>
        </div>

        <div className="grid gap-4 p-4 sm:grid-cols-[1fr_200px]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
              To do list
            </p>

            <div className="mt-3 space-y-2.5">
              {[
                { label: "Confirm scope with client", done: true },
                { label: "Set up the database", done: true },
                { label: "Import live data", done: false },
                { label: "Handover documentation", done: false },
              ].map((item) => (
                <p
                  key={item.label}
                  className={`flex items-center gap-2.5 text-xs ${
                    item.done ? "text-slate-500 line-through" : "text-slate-300"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      item.done
                        ? "border-emerald-400 bg-emerald-400/20 text-emerald-300"
                        : "border-white/25"
                    }`}
                  >
                    {item.done && <Check size={10} strokeWidth={3} />}
                  </span>
                  {item.label}
                </p>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
              <MessageSquare size={11} /> Comments
            </p>

            <div className="mt-3 space-y-3">
              <div>
                <p className="text-[11px] font-semibold text-white">
                  Farhan{" "}
                  <span className="font-normal text-slate-600">· 11:16 AM</span>
                </p>
                <p className="mt-0.5 text-[11px] leading-4 text-slate-400">
                  Database is live — moving to the next task 🎉
                </p>
              </div>

              <div>
                <p className="text-[11px] font-semibold text-white">
                  Nadia{" "}
                  <span className="font-normal text-slate-600">· 11:15 AM</span>
                </p>
                <p className="mt-0.5 text-[11px] leading-4 text-slate-400">
                  Reviewing the designs now, looks great!
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-7 left-1 w-60 rounded-2xl border border-white/10 bg-slate-950/95 p-4 shadow-2xl shadow-black/50 backdrop-blur-xl sm:-left-8">
        <p className="text-xs font-bold text-white">Project members</p>

        <div className="mt-3 space-y-3">
          {MEMBERS.map((member) => (
            <div key={member.name} className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-violet-500 text-[11px] font-bold text-white">
                {member.name.charAt(0)}
              </span>

              <span className="min-w-0 flex-1 truncate text-xs text-slate-300">
                {member.name}
              </span>

              <span
                className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${member.chip}`}
              >
                {member.role}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}


function PlanningSection() {
  return (
    <section className="bg-[#eaf1f8]">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-28">
        <div>
          <PlanningMock />
        </div>

        <div>
          <div className="flex items-start gap-4">
            <span className="mt-2 h-10 w-1.5 shrink-0 rounded-full bg-cyan-500" />

            <div>
              <h2 className="text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
                Detailed planning and execution
              </h2>

              <p className="mt-5 text-base leading-7 text-slate-600 sm:text-lg">
                For projects that demand rigorous planning, forecasting and
                resource allocation, ProjectFlow keeps tasks, owners, priorities
                and deadlines in one clear view. Build the plan once — live
                progress reporting tells you exactly where things stand.
              </p>
            </div>
          </div>

          <figure className="mt-8 flex items-start gap-4 rounded-2xl border border-slate-200 bg-white/70 p-5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-violet-500 text-lg font-bold text-white ring-4 ring-cyan-400/30">
              FA
            </div>

            <div className="min-w-0">
              <blockquote className="text-sm leading-6 text-slate-600">
                “We replaced three tools with ProjectFlow. Planning, follow-ups
                and reporting — everything finally lives in one place.”
              </blockquote>

              <figcaption className="mt-3 text-sm">
                <span className="font-bold text-slate-900">Farhana Ahmed</span>
                <span className="block text-slate-500">
                  Delivery Lead, Nexa Digital
                </span>
              </figcaption>
            </div>
          </figure>

          <Link
            to="/register"
            className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-cyan-600 transition hover:text-cyan-700"
          >
            Learn more
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}

function MobileSection() {
  return (
    <section className="relative overflow-hidden bg-slate-950">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 top-0 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4">
            <div className="flex items-start gap-4">
              <span className="mt-2 h-10 w-1.5 shrink-0 rounded-full bg-emerald-400" />

              <h2 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
                Plan in the office.
                <br />
                Execute anywhere.
              </h2>
            </div>
          </div>

          <div className="lg:col-span-4">
            <p className="text-base leading-7 text-slate-400 sm:text-lg">
              Build detailed plans that give your team everything they need to
              get it right the first time. ProjectFlow stays in sync across
              desktop, tablet and phone — so tasks, comments and status updates
              land instantly, whether you're at your desk or out on site.
            </p>

            <Link
              to="/register"
              className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-emerald-400 transition hover:text-emerald-300"
            >
              Get started
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="flex justify-center lg:col-span-4 lg:justify-end">
            <PhoneMock />
          </div>
        </div>

        <div className="relative mt-16">
          <TimelineMock />

          <span
            aria-hidden
            className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-2xl bg-emerald-400 text-slate-950 shadow-2xl shadow-emerald-500/40"
          >
            <Play size={26} fill="currentColor" />
          </span>
        </div>
      </div>
    </section>
  );
}

function CollaborationSection() {
  const points = [
    {
      icon: <Users size={16} />,
      label: "Owner, Editor and Viewer roles for every member",
    },
    {
      icon: <MessageSquare size={16} />,
      label: "Threaded comments that keep decisions on record",
    },
    {
      icon: <Shield size={16} />,
      label: "Owner-only control over members and project settings",
    },
  ];

  return (
    <section className="bg-[#eaf1f8]">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-28">
        <div>
          <div className="flex items-start gap-4">
            <span className="mt-2 h-10 w-1.5 shrink-0 rounded-full bg-cyan-500" />

            <div>
              <h2 className="text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
                Secure collaboration
              </h2>

              <p className="mt-5 text-base leading-7 text-slate-600 sm:text-lg">
                Collaborate on projects without compromising sensitive
                information. Role-based access, member management and private
                project details ensure the right people always see exactly the
                right things.
              </p>
            </div>
          </div>

          <ul className="mt-7 space-y-3.5">
            {points.map((point) => (
              <li key={point.label} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-600">
                  {point.icon}
                </span>

                <span className="text-sm leading-6 text-slate-700">
                  {point.label}
                </span>
              </li>
            ))}
          </ul>

          <Link
            to="/register"
            className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-cyan-600 transition hover:text-cyan-700"
          >
            Get started
            <ArrowRight size={16} />
          </Link>
        </div>

        <div>
          <CollaborationMock />
        </div>
      </div>
    </section>
  );
}


function CallToAction() {
  return (
    <section className="border-t border-white/10 bg-slate-950">
      <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Ready to bring your projects{" "}
          <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
            into focus?
          </span>
        </h2>

        <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-slate-400">
          Start free today — create your first project, invite your team and
          watch the work fall into place.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/register"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-600 px-7 py-3.5 text-sm font-bold text-slate-950 shadow-xl shadow-cyan-500/25 transition hover:brightness-110 sm:w-auto"
          >
            Get started free
            <ArrowRight size={18} />
          </Link>

          <Link
            to="/login"
            className="inline-flex w-full items-center justify-center rounded-2xl border border-white/15 bg-white/[0.04] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/[0.09] sm:w-auto"
          >
            Sign in
          </Link>
        </div>
      </div>
    </section>
  );
}


export default function Home() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <SiteNavbar />

      <main>
        <Hero />
        <PlanningSection />
        <MobileSection />
        <CollaborationSection />
        <CallToAction />
      </main>

      <SiteFooter />
    </div>
  );
}
