"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ExternalLink,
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
  const [contactOpen, setContactOpen] = useState(true);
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
    <section id="contact" className="bg-[#080B12] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow="Contact"
              title="CONTACT ME"
              description="Connect directly via GitHub, LinkedIn, Gmail, phone, or send a direct message."
            />
            <button
              type="button"
              onClick={() => setContactOpen((v) => !v)}
              aria-expanded={contactOpen}
              className="inline-flex items-center gap-2 rounded-xl border border-[#39DDF5]/40 bg-[#39DDF5]/12 px-4 py-2.5 text-xs font-semibold tracking-wider text-[#39DDF5] transition-colors hover:bg-[#39DDF5]/20 cursor-pointer"
            >
              <span>CONTACT ME</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  contactOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>
          </div>
        </Reveal>

        {contactOpen && (
          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            {/* Compact Profile & Direct Contact Cards */}
            <Reveal className="min-w-0 lg:col-span-5">
              <div className="nexus-card flex h-full min-w-0 flex-col justify-between gap-5 rounded-2xl p-5 sm:p-7">
                <div className="space-y-3.5">
                  <h3 className="font-display text-lg font-bold text-[#F4F7FB]">
                    Profiles &amp; Direct Contact
                  </h3>

                  {/* GitHub Profile Card */}
                  {safeGitHub && (
                    <a
                      href={safeGitHub}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#94B3D6]/18 bg-[#101622] p-3.5 transition-colors hover:border-[#39DDF5]/50"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <Image
                          src="/images/logos/github-avatar.jpg"
                          alt={`${profile.full_name} GitHub profile`}
                          width={42}
                          height={42}
                          className="h-10.5 w-10.5 shrink-0 rounded-full border border-[#39DDF5]/45 object-cover"
                        />
                        <div className="min-w-0">
                          <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#39DDF5]">
                            GitHub
                          </p>
                          <p className="truncate text-sm font-semibold text-[#F4F7FB]">
                            @{profile.github_username}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Image
                          src="/images/logos/github.svg"
                          alt=""
                          width={18}
                          height={18}
                          className="h-4.5 w-4.5 opacity-80"
                        />
                        <ExternalLink className="h-3.5 w-3.5 text-[#9AA7B8]" aria-hidden="true" />
                      </div>
                    </a>
                  )}

                  {/* LinkedIn Profile Card */}
                  {safeLinkedIn && (
                    <a
                      href={safeLinkedIn}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#94B3D6]/18 bg-[#101622] p-3.5 transition-colors hover:border-[#39DDF5]/50"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className="flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-full border border-[#0A66C2]/40 bg-[#0A66C2]/15">
                          <Image
                            src="/images/logos/linkedin.svg"
                            alt=""
                            width={20}
                            height={20}
                            className="h-5 w-5"
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#60A5FA]">
                            LinkedIn
                          </p>
                          <p className="truncate text-sm font-semibold text-[#F4F7FB]">
                            {profile.full_name}
                          </p>
                        </div>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#9AA7B8]" aria-hidden="true" />
                    </a>
                  )}

                  {/* Gmail Card */}
                  <a
                    href={`mailto:${profile.email}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#94B3D6]/18 bg-[#101622] p-3.5 transition-colors hover:border-[#39DDF5]/50"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-full border border-[#94B3D6]/20 bg-white/95">
                        <Image
                          src="/images/logos/gmail.svg"
                          alt=""
                          width={20}
                          height={20}
                          className="h-5 w-5"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#9AA7B8]">
                          Gmail
                        </p>
                        <p className="break-all text-sm font-semibold text-[#F4F7FB] sm:truncate">
                          {profile.email}
                        </p>
                      </div>
                    </div>
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#39DDF5]" aria-hidden="true" />
                  </a>

                  {/* Phone Call Card */}
                  <a
                    href={`tel:${profile.phone.replace(/\s+/g, "")}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#94B3D6]/18 bg-[#101622] p-3.5 transition-colors hover:border-[#39DDF5]/50"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-full border border-[#9270FF]/35 bg-[#9270FF]/12 text-[#9270FF]">
                        <Phone className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#9AA7B8]">
                          Phone (Tap to Call)
                        </p>
                        <p className="text-sm font-semibold text-[#F4F7FB]">
                          {profile.phone}
                        </p>
                      </div>
                    </div>
                  </a>

                  {/* Permanent Location */}
                  <div className="flex items-center gap-3.5 rounded-xl border border-[#94B3D6]/15 bg-[#101622]/75 p-3.5">
                    <span className="flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-full border border-[#39DDF5]/25 bg-[#39DDF5]/10 text-[#39DDF5]">
                      <MapPin className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#9AA7B8]">
                        Location
                      </p>
                      <p className="text-sm font-medium text-[#F4F7FB]">
                        Tirupattur, Tamil Nadu, India
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Validated Contact Form */}
            <Reveal delayMs={80} className="min-w-0 lg:col-span-7">
              <form
                onSubmit={handleSubmit}
                noValidate
                className="nexus-card min-w-0 rounded-2xl p-5 sm:p-8"
              >
                <h3 className="font-display text-lg font-bold text-[#F4F7FB]">
                  Send a Message
                </h3>
                <p className="mt-1 text-xs text-[#9AA7B8]">
                  Share hiring inquiries, project discussions, or collaboration
                  requests.
                </p>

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
                    className="inline-flex items-center gap-2 rounded-lg bg-[#39DDF5] px-5 py-2.5 text-sm font-semibold text-[#080B12] transition-all hover:bg-[#5ce5f8] disabled:opacity-60 cursor-pointer"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>{submitting ? "Sending..." : "Send Message"}</span>
                  </button>
                </div>
              </form>
            </Reveal>
          </div>
        )}
      </div>
    </section>
  );
}
