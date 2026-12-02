"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Loader2,
  Mail,
  X,
} from "lucide-react";
import type { ResumePreviewBlock } from "@/lib/docx-preview";

interface ResumeActionButtonProps {
  resumeUrl: string | null;
  resumeFilename?: string | null;
  variant?: "primary" | "secondary" | "nav";
  label?: string;
  className?: string;
  onTrigger?: () => void;
}

type PreviewPayload =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "pdf"; url: string; fileName: string }
  | {
      kind: "docx";
      fileName: string;
      fileSize: number;
      blocks: ResumePreviewBlock[];
    }
  | { kind: "external"; url: string; fileName: string }
  | { kind: "error"; message: string };

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return kb < 1024 ? `${kb.toFixed(1)} KB` : `${(kb / 1024).toFixed(1)} MB`;
}

export function ResumeActionButton({
  resumeUrl,
  resumeFilename,
  variant = "secondary",
  label = "View Resume",
  className = "",
  onTrigger,
}: ResumeActionButtonProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [preview, setPreview] = useState<PreviewPayload>({ kind: "idle" });

  const downloadName = resumeFilename || "GOKUL_PRASANTH_S_Resume.docx";

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  const baseStyles =
    variant === "nav"
      ? "inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-2.5 py-1.5 text-[11px] font-semibold tracking-normal text-[#39DDF5] transition-colors hover:border-[#39DDF5]/60 hover:bg-[#39DDF5]/20 cursor-pointer sm:gap-2 sm:px-3.5 sm:py-2 sm:text-xs sm:tracking-wide"
      : variant === "primary"
        ? "inline-flex items-center justify-center gap-2 rounded-lg bg-[#39DDF5] px-5 py-3 text-sm font-semibold text-[#080B12] transition-all hover:bg-[#5ce5f8] cursor-pointer"
        : "inline-flex items-center justify-center gap-2 rounded-lg border border-[#94B3D6]/25 bg-[#101622]/90 px-5 py-3 text-sm font-semibold text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5] cursor-pointer";

  async function loadResumePreview(targetUrl: string) {
    const isLocalResumeApi = targetUrl.startsWith("/api/resume");
    if (!isLocalResumeApi) {
      if (targetUrl.toLowerCase().includes(".pdf")) {
        setPreview({ kind: "pdf", url: targetUrl, fileName: downloadName });
      } else {
        setPreview({ kind: "external", url: targetUrl, fileName: downloadName });
      }
      return;
    }

    setPreview({ kind: "loading" });
    try {
      const separator = targetUrl.includes("?") ? "&" : "?";
      const previewEndpoint = `${targetUrl}${separator}mode=preview`;
      const res = await fetch(previewEndpoint);
      if (!res.ok) {
        throw new Error("Unable to load resume preview.");
      }

      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      if (contentType.includes("application/pdf")) {
        setPreview({ kind: "pdf", url: previewEndpoint, fileName: downloadName });
        return;
      }

      if (contentType.includes("application/json")) {
        const json = (await res.json()) as {
          kind?: string;
          fileName?: string;
          fileSize?: number;
          blocks?: ResumePreviewBlock[];
        };
        if (json.kind === "docx" && Array.isArray(json.blocks)) {
          setPreview({
            kind: "docx",
            fileName: json.fileName || downloadName,
            fileSize: Number(json.fileSize || 0),
            blocks: json.blocks,
          });
          return;
        }
      }

      setPreview({ kind: "external", url: targetUrl, fileName: downloadName });
    } catch {
      setPreview({
        kind: "error",
        message:
          "Inline preview could not load right now. You can still download the original resume directly.",
      });
    }
  }

  function handleOpen() {
    onTrigger?.();
    setModalOpen(true);
    if (resumeUrl && (preview.kind === "idle" || preview.kind === "error")) {
      void loadResumePreview(resumeUrl);
    }
  }

  const modalContent = !modalOpen ? null : !resumeUrl ? (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-pending-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setModalOpen(false);
      }}
    >
      <div className="nexus-card relative w-full max-w-md rounded-xl p-6">
        <button
          type="button"
          onClick={() => setModalOpen(false)}
          aria-label="Close resume notice"
          className="absolute right-4 top-4 rounded-md p-1.5 text-[#9AA7B8] hover:bg-white/5 hover:text-[#F4F7FB]"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="mb-3 inline-flex items-center gap-2 rounded-md border border-[#39DDF5]/25 bg-[#39DDF5]/10 px-2.5 py-1 text-xs font-medium text-[#39DDF5]">
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Resume Status</span>
        </div>
        <h3
          id="resume-pending-title"
          className="font-display text-lg font-semibold text-[#F4F7FB]"
        >
          Resume Pending Upload
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#9AA7B8]">
          The latest resume is managed through the protected Admin Dashboard and
          has not been uploaded yet. You can request the latest copy directly via
          the Contact form or email.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            className="rounded-lg border border-[#94B3D6]/20 px-4 py-2 text-xs font-medium text-[#9AA7B8] hover:text-[#F4F7FB]"
          >
            Close
          </button>
          <a
            href="#contact"
            onClick={() => setModalOpen(false)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#39DDF5] px-4 py-2 text-xs font-semibold text-[#080B12] hover:bg-[#5ee6f9]"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Request via Contact</span>
          </a>
        </div>
      </div>
    </div>
  ) : (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-viewer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setModalOpen(false);
      }}
    >
      <div className="nexus-card flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#94B3D6]/25">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#94B3D6]/15 bg-[#0B101B] px-3.5 py-3 sm:gap-3 sm:px-6 sm:py-3.5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#94B3D6]/25 bg-[#101622] px-2.5 py-1 text-xs font-medium text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back</span>
              </button>
              <span className="font-mono-tech text-xs text-[#39DDF5]">
                Verified Resume
              </span>
            </div>

            <h3
              id="resume-viewer-title"
              className="mt-2 truncate font-display text-base font-bold text-[#F4F7FB] sm:text-lg"
            >
              GOKULPRASANTH S — Resume
            </h3>
            <p className="mt-0.5 truncate font-mono-tech text-[11px] text-[#9AA7B8]">
              {downloadName}
              {preview.kind === "docx" && preview.fileSize > 0
                ? ` · ${formatFileSize(preview.fileSize)}`
                : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {preview.kind === "pdf" && (
              <a
                href={preview.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#94B3D6]/25 bg-[#101622] px-3 py-2 text-xs font-semibold text-[#F4F7FB] transition-colors hover:border-[#9270FF]/55"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Open Tab</span>
              </a>
            )}

            <a
              href={resumeUrl}
              download={downloadName}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#39DDF5] px-3.5 py-2 text-xs font-semibold text-[#080B12] transition-colors hover:bg-[#5ce5f8]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download</span>
            </a>

            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close resume viewer"
              className="rounded-lg border border-[#94B3D6]/25 bg-[#101622] p-2 text-[#9AA7B8] transition-colors hover:border-[#39DDF5]/45 hover:text-[#F4F7FB]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 overflow-auto bg-[#080B12] p-3 sm:p-5">
          {preview.kind === "loading" && (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-8 text-center">
              <Loader2
                className="h-6 w-6 animate-spin text-[#39DDF5]"
                aria-hidden="true"
              />
              <p className="font-mono-tech text-xs text-[#9AA7B8]">
                Loading resume preview...
              </p>
            </div>
          )}

          {preview.kind === "pdf" && (
            <div className="h-[66vh] min-h-[360px] w-full overflow-hidden rounded-lg border border-[#94B3D6]/15 bg-[#101622]">
              <object
                data={preview.url}
                type="application/pdf"
                aria-label="GOKULPRASANTH S Resume PDF"
                className="h-full w-full"
              >
                <iframe
                  src={preview.url}
                  title="GOKULPRASANTH S Resume PDF"
                  className="h-full w-full border-0"
                />
              </object>
            </div>
          )}

          {preview.kind === "docx" && (
            <article className="mx-auto max-w-3xl rounded-xl border border-[#94B3D6]/18 bg-[#0E1420] p-5 shadow-lg sm:p-8">
              <div className="space-y-2.5 text-sm leading-relaxed text-[#D8E1ED]">
                {preview.blocks.map((block, index) => {
                  if (block.kind === "name") {
                    return (
                      <h4
                        key={index}
                        className="font-display text-2xl font-bold tracking-wide text-[#F4F7FB] sm:text-3xl"
                      >
                        {block.text}
                      </h4>
                    );
                  }
                  if (block.kind === "subtitle") {
                    return (
                      <p
                        key={index}
                        className="font-display text-sm font-semibold text-[#39DDF5] sm:text-base"
                      >
                        {block.text}
                      </p>
                    );
                  }
                  if (block.kind === "contact") {
                    return (
                      <p
                        key={index}
                        className="font-mono-tech text-xs text-[#9AA7B8]"
                      >
                        {block.text}
                      </p>
                    );
                  }
                  if (block.kind === "section") {
                    return (
                      <div
                        key={index}
                        className="pt-4 pb-1 border-b border-[#39DDF5]/25"
                      >
                        <h5 className="font-mono-tech text-xs font-semibold uppercase tracking-[0.18em] text-[#39DDF5]">
                          {block.text}
                        </h5>
                      </div>
                    );
                  }
                  if (block.kind === "entry") {
                    return (
                      <div
                        key={index}
                        className="flex flex-col gap-1 pt-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                      >
                        <p className="font-semibold text-[#F4F7FB]">
                          {block.left}
                        </p>
                        {block.right && (
                          <span className="shrink-0 font-mono-tech text-xs text-[#39DDF5]">
                            {block.right}
                          </span>
                        )}
                      </div>
                    );
                  }
                  if (block.kind === "bullet") {
                    return (
                      <div
                        key={index}
                        className="flex items-start gap-2.5 pl-1 text-xs leading-6 text-[#C7D3E3] sm:text-[13px]"
                      >
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#39DDF5]"
                          aria-hidden="true"
                        />
                        <p>
                          {block.label && (
                            <strong className="font-semibold text-[#F4F7FB]">
                              {block.label}:{" "}
                            </strong>
                          )}
                          <span>{block.text}</span>
                        </p>
                      </div>
                    );
                  }
                  return (
                    <p
                      key={index}
                      className="text-xs leading-6 text-[#C7D3E3] sm:text-[13px]"
                    >
                      {block.text}
                    </p>
                  );
                })}
              </div>
            </article>
          )}

          {(preview.kind === "error" || preview.kind === "external") && (
            <div className="flex min-h-[240px] flex-col items-center justify-center gap-4 rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-6 text-center">
              <FileText className="h-8 w-8 text-[#39DDF5]" aria-hidden="true" />
              <p className="max-w-md text-sm text-[#9AA7B8]">
                {preview.kind === "error"
                  ? preview.message
                  : `Direct browser preview is unavailable for ${preview.fileName}. Use Download below to open the original document.`}
              </p>
              <a
                href={resumeUrl}
                download={downloadName}
                className="inline-flex items-center gap-2 rounded-lg bg-[#39DDF5] px-4 py-2 text-xs font-semibold text-[#080B12] hover:bg-[#5ce5f8]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download Resume ({downloadName})</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className={`${baseStyles} ${className}`}
      >
        <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </button>

      {modalContent && typeof document !== "undefined"
        ? createPortal(modalContent, document.body)
        : null}
    </>
  );
}
