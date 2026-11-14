import { Link } from "react-router-dom";
import { ArrowRight, Eye, Shield, Users, Zap } from "lucide-react";

import SiteNavbar from "../components/site/SiteNavbar";
import SiteFooter from "../components/site/SiteFooter";

const VALUES = [
  {
    icon: <Eye size={20} />,
    title: "Transparency",
    description:
      "Every task has an owner and every update is visible. No more wondering where things stand.",
  },
  {
    icon: <Users size={20} />,
    title: "Collaboration",
    description:
      "Members, comments and mentions keep the whole team inside one conversation.",
  },
  {
    icon: <Shield size={20} />,
    title: "Security",
    description:
      "Owner-only controls keep sensitive project decisions with the people responsible for them.",
  },
  {
    icon: <Zap size={20} />,
    title: "Focus",
    description:
      "No bloated menus or endless configuration — just the essentials, one clean screen at a time.",
  },
];

const STATS = [
  { value: "10k+", label: "Tasks organized" },
  { value: "2.5k", label: "Projects delivered" },
  { value: "40+", label: "Countries" },
  { value: "99.9%", label: "Uptime" },
];

const STEPS = [
  {
    step: "1",
    title: "Plan",
    description:
      "Create a project and break the goal into clear tasks with priorities and due dates.",
  },
  {
    step: "2",
    title: "Assign",
    description:
      "Invite your team, assign owners and set the plan in motion in minutes.",
  },
  {
    step: "3",
    title: "Deliver",
    description:
      "Track live progress, discuss in comments and ship on time — every time.",
  },
];

const TEAM = [
  { name: "Sadia Rahman", role: "Product & Design" },
  { name: "Tanvir Hasan", role: "Engineering" },
  { name: "Nusrat Jahan", role: "Customer Success" },
  { name: "Imran Kabir", role: "Growth" },
];

export default function About() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <SiteNavbar />

      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />
            <div className="absolute -right-40 top-10 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl" />
          </div>

          <div className="relative mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-24 lg:px-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">
              About us
            </span>

            <h1 className="animate-float mx-auto mt-6 max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
              We're building the{" "}
              <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                calmest way
              </span>{" "}
              to manage projects.
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg">
              ProjectFlow started with a simple frustration: project tools were
              either too heavy for small teams or too light for real work. We
              wanted the middle ground — a workspace where the plan is obvious,
              ownership is clear and progress speaks for itself.
            </p>
          </div>
        </section>

        <section className="bg-[#eaf1f8]">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
            <div className="flex items-start gap-4">
              <span className="mt-2 h-10 w-1.5 shrink-0 rounded-full bg-violet-500" />

              <div>
                <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  What we believe
                </h2>

                <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
                  Four principles shape every feature we ship — and every
                  feature we deliberately leave out.
                </p>
              </div>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {VALUES.map((value) => (
                <div
                  key={value.title}
                  className="rounded-2xl border border-slate-200 bg-white/70 p-6 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 text-white shadow-lg shadow-cyan-500/20">
                    {value.icon}
                  </span>

                  <h3 className="mt-5 text-lg font-bold text-slate-900">
                    {value.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {value.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-slate-950">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-1/2 top-0 h-80 w-80 -translate-x-1/2 rounded-full bg-blue-500/10 blur-3xl" />
          </div>

          <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center"
                >
                  <p className="text-3xl font-bold sm:text-4xl">
                    <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                      {stat.value}
                    </span>
                  </p>

                  <p className="mt-2 text-sm text-slate-500">{stat.label}</p>
                </div>
              ))}
            </div>

            <h2 className="mt-20 text-center text-3xl font-bold tracking-tight sm:text-4xl">
              How ProjectFlow works
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-center text-base leading-7 text-slate-400">
              Three simple steps between an idea and a finished project.
            </p>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {STEPS.map((item) => (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-white/10 bg-white/[0.03] p-7 transition hover:border-cyan-400/30 hover:bg-white/[0.05]"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 text-lg font-black text-slate-950 shadow-lg shadow-cyan-500/25">
                    {item.step}
                  </span>

                  <h3 className="mt-5 text-xl font-bold">{item.title}</h3>

                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#eaf1f8]">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
            <div className="flex items-start gap-4">
              <span className="mt-2 h-10 w-1.5 shrink-0 rounded-full bg-cyan-500" />

              <div>
                <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  The people behind ProjectFlow
                </h2>

                <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
                  A small, remote team that uses ProjectFlow every day to plan
                  its own work — dogfooding, as they say.
                </p>
              </div>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {TEAM.map((member) => (
                <div
                  key={member.name}
                  className="rounded-2xl border border-slate-200 bg-white/70 p-6 text-center transition hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10"
                >
                  <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-violet-500 text-xl font-bold text-white ring-4 ring-white shadow-lg">
                    {member.name.charAt(0)}
                  </span>

                  <p className="mt-4 font-bold text-slate-900">{member.name}</p>
                  <p className="mt-1 text-sm text-slate-500">{member.role}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-white/10 bg-slate-950">
          <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              See the difference a{" "}
              <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                clear plan
              </span>{" "}
              makes.
            </h2>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-600 px-7 py-3.5 text-sm font-bold text-slate-950 shadow-xl shadow-cyan-500/25 transition hover:brightness-110 sm:w-auto"
              >
                Get started free
                <ArrowRight size={18} />
              </Link>

              <Link
                to="/contact"
                className="inline-flex w-full items-center justify-center rounded-2xl border border-white/15 bg-white/[0.04] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/[0.09] sm:w-auto"
              >
                Contact us
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
