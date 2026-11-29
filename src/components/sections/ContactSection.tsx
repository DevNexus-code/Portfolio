"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldAlert,
} from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { isAllowedHref } from "@/lib/validation";
import type { ProfileRecord } from "@/types/portfolio";

interface ContactSectionProps {
  profile: ProfileRecord;
}

export function ContactSection({ profile }: ContactSectionProps) {
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const startedAtRef = useRef<number | null>(null);
  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const safeLinkedIn = isAllowedHref(profile.linkedin_url)
    ? profile.linkedin_url
    : null;
  const safeGitHub = isAllowedHref(profile.github_profile_url)
    ? profile.github_profile_url
    : null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);

    if (senderName.trim().length < 2) {
      setFeedback({
        type: "error",
        text: "Please enter your name (at least 2 characters).",
      });
      return;
    }
    if (!senderEmail.includes("@")) {
      setFeedback({
        type: "error",
        text: "Please enter a valid email address.",
      });
      return;
    }
    if (subject.trim().length < 3) {
      setFeedback({
        type: "error",
        text: "Please enter a short subject (at least 3 characters).",
      });
      return;
    }
    if (message.trim().length < 10) {
      setFeedback({
        type: "error",
        text: "Please enter a message of at least 10 characters.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender_name: senderName,
          sender_email: senderEmail,
          subject,
          message,
          company_website: honeypot,
          form_started_at: startedAtRef.current ?? undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text:
            json.error ||
            "Unable to send message right now. Please reach out directly by email.",
        });
        setSubmitting(false);
        return;
      }

      setFeedback({
        type: "success",
        text: json.message || "Message sent successfully.",
      });
      setSenderName("");
      setSenderEmail("");
      setSubject("");
      setMessage("");
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while sending message. Please try emailing directly.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="bg-[#080B12] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Contact"
            title="CONTACT ME"
            description="Reach out directly via email, phone, LinkedIn, or the contact form."
          />
        </Reveal>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          {/* Direct Contact Channels */}
          <Reveal className="min-w-0 lg:col-span-5">
            <div className="nexus-card flex h-full flex-col justify-between rounded-xl p-6 sm:p-8">
              <div>
                <h3 className="font-display text-lg font-bold text-[#F4F7FB]">
                  Direct Contact Channels
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#9AA7B8]">
                  Available for Python Full Stack, MERN Stack, and Full Stack
                  Web Developer opportunities.
                </p>

                <ul className="mt-6 space-y-4">
                  <li>
                    <a
                      href={`mailto:${profile.email}`}
                      className="flex items-center gap-3.5 rounded-lg border border-[#94B3D6]/15 bg-[#101622] p-3.5 transition-colors hover:border-[#39DDF5]/45"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#39DDF5]/12 text-[#39DDF5]">
                        <Mail className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#9AA7B8]">
                          Email
                        </p>
                        <p className="truncate text-sm font-medium text-[#F4F7FB]">
                          {profile.email}
                        </p>
                      </div>
                    </a>
                  </li>

                  <li>
                    <a
                      href={`tel:${profile.phone.replace(/\s+/g, "")}`}
                      className="flex items-center gap-3.5 rounded-lg border border-[#94B3D6]/15 bg-[#101622] p-3.5 transition-colors hover:border-[#39DDF5]/45"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#9270FF]/12 text-[#9270FF]">
                        <Phone className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#9AA7B8]">
                          Phone (Click to Call)
                        </p>
                        <p className="text-sm font-medium text-[#F4F7FB]">
                          {profile.phone}
                        </p>
                      </div>
                    </a>
                  </li>

                  <li className="grid gap-3 sm:grid-cols-2">
                    <div className="flex items-start gap-3 rounded-lg border border-[#94B3D6]/15 bg-[#101622] p-3.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#39DDF5]/12 text-[#39DDF5]">
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="mt-0.5 text-sm font-medium text-[#F4F7FB]">
                          Tirupattur, Tamil Nadu, India
                        </p>
                      </div>
                    </div>
                  </li>
                </ul>
              </div>

              <div className="mt-7 flex flex-wrap gap-3 border-t border-[#94B3D6]/12 pt-6">
                {safeLinkedIn && (
                  <a
                    href={safeLinkedIn}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#39DDF5]/30 bg-[#39DDF5]/10 px-4 py-2 text-xs font-semibold text-[#39DDF5] transition-colors hover:bg-[#39DDF5]/20"
                  >
                    <svg
                      className="h-3.5 w-3.5 fill-current"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
                    </svg>
                    <span>LinkedIn</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}

                {safeGitHub && (
                  <a
                    href={safeGitHub}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={
                      profile.github_verified
                        ? "Verified GitHub profile"
                        : "Configured from resume — verify account ownership in Admin"
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-[#94B3D6]/25 bg-[#101622] px-4 py-2 text-xs font-semibold text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5]"
                  >
                    <FolderGit2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      GitHub
                      {!profile.github_verified ? " (Verify Account)" : ""}
                    </span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </Reveal>

          {/* Validated Contact Form */}
          <Reveal delayMs={80} className="min-w-0 lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="nexus-card rounded-xl p-6 sm:p-8"
            >
              <h3 className="font-display text-lg font-bold text-[#F4F7FB]">
                Send a Message
              </h3>
              <p className="mt-1 text-xs text-[#9AA7B8]">
                Protected by schema validation, honeypot spam checks, and rate
                limiting.
              </p>

              {/* Honeypot anti-spam field hidden from human users */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="company-website">Company Website</label>
                <input
                  id="company-website"
                  name="company_website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-medium text-[#F4F7FB]"
                  >
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    name="sender_name"
                    type="text"
                    required
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Your name"
                    className="mt-1.5 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3.5 py-2.5 text-sm text-[#F4F7FB] placeholder:text-[#9AA7B8]/60 focus:border-[#39DDF5] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-medium text-[#F4F7FB]"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    name="sender_email"
                    type="email"
                    required
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3.5 py-2.5 text-sm text-[#F4F7FB] placeholder:text-[#9AA7B8]/60 focus:border-[#39DDF5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="contact-subject"
                  className="block text-xs font-medium text-[#F4F7FB]"
                >
                  Subject
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Hiring inquiry, project collaboration, or question"
                  className="mt-1.5 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3.5 py-2.5 text-sm text-[#F4F7FB] placeholder:text-[#9AA7B8]/60 focus:border-[#39DDF5] focus:outline-none"
                />
              </div>

              <div className="mt-4">
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-medium text-[#F4F7FB]"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your message here..."
                  className="mt-1.5 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3.5 py-2.5 text-sm text-[#F4F7FB] placeholder:text-[#9AA7B8]/60 focus:border-[#39DDF5] focus:outline-none"
                />
              </div>

              {feedback && (
                <div
                  role={feedback.type === "error" ? "alert" : "status"}
                  className={`mt-4 flex items-start gap-2.5 rounded-lg border px-4 py-3 text-xs ${
                    feedback.type === "success"
                      ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-200"
                      : "border-rose-400/35 bg-rose-500/10 text-rose-200"
                  }`}
                >
                  {feedback.type === "success" ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <ShieldAlert
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              <div className="mt-6 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#39DDF5] px-5 py-2.5 text-sm font-semibold text-[#080B12] transition-all hover:bg-[#5ce5f8] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>{submitting ? "Sending..." : "Send Message"}</span>
                </button>
              </div>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
