"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  FileUp,
  RefreshCw,
  Search,
} from "lucide-react";

interface PreviewExperience {
  organization: string;
  role_title: string;
  entry_type: string;
  location_mode: string | null;
  period_label: string;
  description: string | null;
}

interface PreviewSkill {
  name: string;
  category: string;
}

interface AdminLinkedInSyncTabProps {
  linkedinUrl: string | null;
  currentExperienceCount: number;
  currentSkillCount: number;
}

export function AdminLinkedInSyncTab({
  linkedinUrl,
  currentExperienceCount,
  currentSkillCount,
}: AdminLinkedInSyncTabProps) {
  const router = useRouter();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [pastedText, setPastedText] = useState("");
  const [loadingMode, setLoadingMode] = useState<"preview" | "apply" | null>(
    null
  );
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
    warnings?: string[];
  } | null>(null);
  const [previewData, setPreviewData] = useState<{
    experiences: PreviewExperience[];
    skills: PreviewSkill[];
    sourcesDetected: string[];
  } | null>(null);

  const runSyncRequest = async (dryRun: boolean) => {
    if (selectedFiles.length === 0 && !pastedText.trim()) {
      setFeedback({
        ok: false,
        text: "Please upload your LinkedIn Profile PDF, Positions.csv / Skills.csv, export .zip, or paste text first.",
      });
      return;
    }

    setLoadingMode(dryRun ? "preview" : "apply");
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.set("dryRun", dryRun ? "true" : "false");
      if (pastedText.trim()) {
        formData.set("pastedText", pastedText.trim());
      }
      for (const file of selectedFiles) {
        formData.append("files", file);
      }

      const res = await fetch("/api/admin/linkedin/sync", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();

      if (!res.ok) {
        setFeedback({
          ok: false,
          text: json.error || "LinkedIn import failed.",
          warnings: Array.isArray(json.warnings) ? json.warnings : undefined,
        });
        return;
      }

      if (dryRun) {
        setPreviewData({
          experiences: json.experiences ?? [],
          skills: json.skills ?? [],
          sourcesDetected: json.sourcesDetected ?? [],
        });
        setFeedback({
          ok: true,
          text: `Preview ready: found ${json.experiences?.length ?? 0} experience role(s) and ${json.skills?.length ?? 0} skill(s). Click "Apply Sync to Portfolio" to save.`,
          warnings: Array.isArray(json.warnings) ? json.warnings : undefined,
        });
      } else {
        setPreviewData(null);
        setSelectedFiles([]);
        setPastedText("");
        setFeedback({
          ok: true,
          text:
            json.message ||
            `Synced +${json.addedExperiences ?? 0} roles and +${json.addedSkills ?? 0} skills.`,
          warnings: Array.isArray(json.warnings) ? json.warnings : undefined,
        });
        router.refresh();
      }
    } catch {
      setFeedback({
        ok: false,
        text: "Network error while syncing LinkedIn data.",
      });
    } finally {
      setLoadingMode(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="nexus-card rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-wider text-[#39DDF5]">
              LinkedIn Experience &amp; Skills Sync
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-[#F4F7FB]">
              Import from LinkedIn Export or Profile PDF
            </h2>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#9AA7B8]">
              LinkedIn restricts automated profile scraping and partner APIs
              (OAuth only exposes basic identity). Whenever you update your
              LinkedIn profile, export your <strong>Save to PDF</strong>{" "}
              (Profile &rarr; More &rarr; Save to PDF) or download{" "}
              <strong>Positions.csv / Skills.csv</strong> (.zip) and sync here
              in one click without overwriting verified internship certificates.
            </p>
          </div>

          {linkedinUrl && (
            <a
              href={linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-3 py-2 text-xs font-semibold text-[#39DDF5] hover:bg-[#39DDF5]/20"
            >
              <span>Open LinkedIn Profile</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-[#94B3D6]/15 bg-[#101622] px-4 py-3 text-xs">
            <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#9AA7B8]">
              Current Portfolio Roles
            </span>
            <p className="mt-1 font-display text-base font-bold text-[#F4F7FB]">
              {currentExperienceCount} Published Entries
            </p>
          </div>
          <div className="rounded-lg border border-[#94B3D6]/15 bg-[#101622] px-4 py-3 text-xs">
            <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#9AA7B8]">
              Current Technical Skills
            </span>
            <p className="mt-1 font-display text-base font-bold text-[#F4F7FB]">
              {currentSkillCount} Skills Indexed
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="linkedin-files-input"
              className="block text-xs font-medium text-[#F4F7FB]"
            >
              Upload LinkedIn Export Files (.zip, Positions.csv, Skills.csv, or Profile .pdf)
            </label>
            <label
              htmlFor="linkedin-files-input"
              className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#39DDF5]/35 bg-[#101622]/80 px-4 py-5 text-xs text-[#9AA7B8] transition-colors hover:border-[#39DDF5]/60 hover:text-[#F4F7FB]"
            >
              <FileUp className="h-4 w-4 text-[#39DDF5]" aria-hidden="true" />
              <span>
                {selectedFiles.length > 0
                  ? selectedFiles.map((f) => f.name).join(", ")
                  : "Click to select LinkedIn Profile.pdf, Positions.csv, Skills.csv, or data export .zip"}
              </span>
            </label>
            <input
              id="linkedin-files-input"
              type="file"
              accept=".zip,.csv,.pdf"
              multiple
              onChange={(e) => {
                setSelectedFiles(Array.from(e.target.files ?? []));
                setPreviewData(null);
              }}
              className="sr-only"
            />
          </div>

          <div>
            <label
              htmlFor="linkedin-paste-input"
              className="block text-xs font-medium text-[#F4F7FB]"
            >
              Or Paste LinkedIn Positions/Skills CSV or Profile Sections
            </label>
            <textarea
              id="linkedin-paste-input"
              rows={5}
              value={pastedText}
              onChange={(e) => {
                setPastedText(e.target.value);
                setPreviewData(null);
              }}
              placeholder={
                "Experience\nCompany Name\nSoftware Developer\nMay 2026 - Present\n\nTop Skills\nDocker • Kubernetes • FastAPI"
              }
              className="mt-1.5 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 font-mono-tech text-xs text-[#F4F7FB] placeholder:text-[#9AA7B8]/50"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              disabled={loadingMode !== null}
              onClick={() => runSyncRequest(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#94B3D6]/25 bg-[#101622] px-4 py-2 text-xs font-semibold text-[#F4F7FB] hover:border-[#39DDF5]/45 disabled:opacity-60"
            >
              <Search className="h-3.5 w-3.5 text-[#39DDF5]" aria-hidden="true" />
              <span>
                {loadingMode === "preview"
                  ? "Parsing Preview..."
                  : "Preview Parsed Entries"}
              </span>
            </button>

            <button
              type="button"
              disabled={loadingMode !== null}
              onClick={() => runSyncRequest(false)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#39DDF5] px-4 py-2 text-xs font-semibold text-[#080B12] hover:bg-[#5ce5f8] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingMode === "apply" ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>
                {loadingMode === "apply"
                  ? "Applying Sync..."
                  : "Apply Sync to Portfolio"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-xs ${
            feedback.ok
              ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-200"
              : "border-rose-400/35 bg-rose-500/10 text-rose-200"
          }`}
        >
          <p className="font-medium">{feedback.text}</p>
          {feedback.warnings && feedback.warnings.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] opacity-90">
              {feedback.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {previewData && (
        <div className="nexus-card space-y-5 rounded-xl p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>
              Parsed Sources: {previewData.sourcesDetected.join(", ") || "Input"}
            </span>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-[#F4F7FB]">
              Detected Experience Roles ({previewData.experiences.length})
            </h3>
            {previewData.experiences.length === 0 ? (
              <p className="mt-1 text-xs text-[#9AA7B8]">No experience rows found.</p>
            ) : (
              <div className="mt-2 space-y-2">
                {previewData.experiences.map((exp, idx) => (
                  <div
                    key={`${exp.organization}-${exp.role_title}-${idx}`}
                    className="rounded-lg border border-[#94B3D6]/15 bg-[#101622] px-3.5 py-2.5 text-xs"
                  >
                    <p className="font-semibold text-[#F4F7FB]">
                      {exp.role_title} ·{" "}
                      <span className="text-[#39DDF5]">{exp.organization}</span>
                    </p>
                    <p className="mt-0.5 font-mono-tech text-[11px] text-[#9AA7B8]">
                      {exp.period_label}
                      {exp.location_mode ? ` · ${exp.location_mode}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-[#F4F7FB]">
              Detected Skills ({previewData.skills.length})
            </h3>
            {previewData.skills.length === 0 ? (
              <p className="mt-1 text-xs text-[#9AA7B8]">No skill rows found.</p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-2">
                {previewData.skills.map((sk) => (
                  <span
                    key={`${sk.category}-${sk.name}`}
                    className="rounded-md border border-[#9270FF]/35 bg-[#9270FF]/10 px-2.5 py-1 font-mono-tech text-[11px] text-[#F4F7FB]"
                  >
                    {sk.name}{" "}
                    <span className="text-[#9AA7B8]">({sk.category})</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
