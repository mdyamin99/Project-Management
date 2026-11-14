import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Mail,
  MapPin,
  Send,
} from "lucide-react";
import toast from "react-hot-toast";

import SiteNavbar from "../components/site/SiteNavbar";
import SiteFooter from "../components/site/SiteFooter";
import { api } from "../services/api";

const INPUT_CLASS =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400/50 focus:bg-white/[0.06]";

const INFO_CARDS = [
  {
    icon: <Mail size={18} />,
    title: "Email",
    description: "hello@projectflow.app",
    note: "We reply within one business day.",
  },
  {
    icon: <Clock size={18} />,
    title: "Support hours",
    description: "Sat–Thu · 9:00–18:00 (GMT+6)",
    note: "Urgent issues are answered first.",
  },
  {
    icon: <MapPin size={18} />,
    title: "Location",
    description: "Remote-first, based in Dhaka",
    note: "We work with teams worldwide.",
  },
];

const FAQS = [
  {
    question: "Is ProjectFlow free to start?",
    answer:
      "Yes. You can create projects, invite members and track tasks on the free plan. Upgrade only when your team needs more.",
  },
  {
    question: "Can I invite clients to a project?",
    answer:
      "Absolutely — invite them as Viewers so they can follow progress and comment without editing anything.",
  },
  {
    question: "Do you send notifications?",
    answer:
      "In-app notifications are always on. Push and email updates can be turned on any time from Settings.",
  },
  {
    question: "I forgot my password — what now?",
    answer:
      "Use the Forgot password link on the sign-in page. We'll email you a one-time code to set a new password.",
  },
];

type Errors = Partial<Record<"name" | "email" | "subject" | "message", string>>;

type ContactResponse = {
  success: boolean;
  message: string;
};

export default function Contact() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: Errors = {};

    if (!form.name.trim()) nextErrors.name = "Please enter your name.";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      nextErrors.email = "Please enter a valid email address.";

    if (!form.subject.trim()) nextErrors.subject = "Please add a subject.";

    if (form.message.trim().length < 10)
      nextErrors.message = "Message should be at least 10 characters.";

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    setSending(true);

    try {
      await api<ContactResponse>("/contact", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject.trim(),
          message: form.message.trim(),
        }),
      });

      setSent(true);
      toast.success("Message sent — we'll get back to you soon!");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not send your message. Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  const onReset = () => {
    setSent(false);
    setForm({ name: "", email: "", subject: "", message: "" });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <SiteNavbar />

      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl" />
            <div className="absolute -right-40 top-10 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />
          </div>

          <div className="relative mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-24 lg:px-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
              Contact us
            </span>

            <h1 className="animate-float mx-auto mt-6 max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
              Let's talk about{" "}
              <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                your projects.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg">
              Questions about features, pricing or your account? Send us a
              message — a real human from the team will get back to you.
            </p>
          </div>
        </section>

        <section className="border-t border-white/10 bg-slate-950">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
            <div className="lg:col-span-7">
              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur sm:p-8">
                {sent ? (
                  <div className="py-12 text-center">
                    <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
                      <Check size={30} />
                    </span>

                    <h2 className="mt-6 text-2xl font-bold">
                      Thanks, {form.name.split(" ")[0] || "friend"}!
                    </h2>

                    <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-400">
                      Your message is on its way to our inbox. We usually reply
                      within one business day.
                    </p>

                    <button
                      type="button"
                      onClick={onReset}
                      className="mt-7 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-semibold transition hover:bg-white/[0.09]"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <>
                    <h2 className="text-2xl font-bold">Send a message</h2>

                    <p className="mt-2 text-sm text-slate-500">
                      Fill in the form below and we'll respond as soon as
                      possible.
                    </p>

                    <form
                      onSubmit={onSubmit}
                      noValidate
                      className="mt-7 space-y-5"
                    >
                      <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="contact-name"
                            className="mb-2 block text-sm font-semibold text-slate-300"
                          >
                            Your name
                          </label>

                          <input
                            id="contact-name"
                            type="text"
                            value={form.name}
                            onChange={(event) =>
                              updateField("name", event.target.value)
                            }
                            placeholder="Jane Doe"
                            className={INPUT_CLASS}
                          />

                          {errors.name && (
                            <p className="mt-1.5 text-[11px] text-rose-400">
                              {errors.name}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="contact-email"
                            className="mb-2 block text-sm font-semibold text-slate-300"
                          >
                            Email
                          </label>

                          <input
                            id="contact-email"
                            type="email"
                            value={form.email}
                            onChange={(event) =>
                              updateField("email", event.target.value)
                            }
                            placeholder="jane@company.com"
                            className={INPUT_CLASS}
                          />

                          {errors.email && (
                            <p className="mt-1.5 text-[11px] text-rose-400">
                              {errors.email}
                            </p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="contact-subject"
                          className="mb-2 block text-sm font-semibold text-slate-300"
                        >
                          Subject
                        </label>

                        <input
                          id="contact-subject"
                          type="text"
                          value={form.subject}
                          onChange={(event) =>
                            updateField("subject", event.target.value)
                          }
                          placeholder="How can we help?"
                          className={INPUT_CLASS}
                        />

                        {errors.subject && (
                          <p className="mt-1.5 text-[11px] text-rose-400">
                            {errors.subject}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="contact-message"
                          className="mb-2 block text-sm font-semibold text-slate-300"
                        >
                          Message
                        </label>

                        <textarea
                          id="contact-message"
                          rows={5}
                          value={form.message}
                          onChange={(event) =>
                            updateField("message", event.target.value)
                          }
                          placeholder="Tell us a little about what you need..."
                          className={`${INPUT_CLASS} resize-y`}
                        />

                        {errors.message && (
                          <p className="mt-1.5 text-[11px] text-rose-400">
                            {errors.message}
                          </p>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={sending}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-600 px-7 py-3.5 text-sm font-bold text-slate-950 shadow-xl shadow-cyan-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                      >
                        {sending ? "Sending..." : "Send message"}
                        <Send size={16} />
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-5 lg:col-span-5">
              {INFO_CARDS.map((card) => (
                <div
                  key={card.title}
                  className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-cyan-400/30"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 shadow-lg shadow-cyan-500/20">
                    {card.icon}
                  </span>

                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">{card.title}</p>
                    <p className="mt-0.5 break-words text-sm text-slate-300">
                      {card.description}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{card.note}</p>
                  </div>
                </div>
              ))}

              <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-cyan-400/10 to-violet-400/10 p-6">
                <p className="text-lg font-bold">Prefer a guided tour?</p>

                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Create a free account and explore ProjectFlow with your own
                  first project — it takes less than two minutes.
                </p>

                <Link
                  to="/register"
                  className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-cyan-300 transition hover:text-cyan-200"
                >
                  Get started free
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#eaf1f8]">
          <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
            <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Frequently asked questions
            </h2>

            <p className="mx-auto mt-4 max-w-lg text-center text-base leading-7 text-slate-600">
              Quick answers — anything else, just send us a message above.
            </p>

            <div className="mt-10 space-y-3">
              {FAQS.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-2xl border border-slate-200 bg-white/70 px-5 py-4 transition open:shadow-lg open:shadow-slate-900/5"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-slate-900 [&::-webkit-details-marker]:hidden">
                    {faq.question}

                    <ChevronDown
                      size={17}
                      className="shrink-0 text-slate-400 transition group-open:rotate-180"
                    />
                  </summary>

                  <p className="mt-3 text-sm leading-6 text-slate-600">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-white/10 bg-slate-950">
          <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to organize your work{" "}
              <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                for free?
              </span>
            </h2>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-600 px-7 py-3.5 text-sm font-bold text-slate-950 shadow-xl shadow-cyan-500/25 transition hover:brightness-110 sm:w-auto"
              >
                Create your account
                <ArrowRight size={18} />
              </Link>

              <Link
                to="/about"
                className="inline-flex w-full items-center justify-center rounded-2xl border border-white/15 bg-white/[0.04] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/[0.09] sm:w-auto"
              >
                Learn about us
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
