"use client";

import { useState } from "react";
import { CheckCircle2, Trash2, Upload } from "lucide-react";
import type { UploadKind } from "@/lib/validation";

interface AdminUploadFieldProps {
  label: string;
  kind: UploadKind;
  value: string | null;
  accept: string;
  helperText?: string;
  onUploaded: (url: string, filename: string) => void;
  onClear?: () => void;
}

export function AdminUploadField({
  label,
  kind,
  value,
  accept,
  helperText,
  onUploaded,
  onClear,
}: AdminUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedName, setUploadedName] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (file.size > 5 * 1024 * 1024) {
      setError("File exceeds 5 MB maximum upload size.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("kind", kind);
      formData.append("file", file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Upload failed.");
        setUploading(false);
        return;
      }

      setUploadedName(json.filename || file.name);
      onUploaded(json.url, json.filename || file.name);
    } catch {
      setError("Network error while uploading file.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="rounded-lg border border-[#94B3D6]/18 bg-[#101622] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#F4F7FB]">{label}</span>
        {value && onClear && (
          <button
            type="button"
            onClick={() => {
              setUploadedName(null);
              onClear();
            }}
            className="inline-flex items-center gap-1 text-[11px] text-rose-300 hover:text-rose-200"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            <span>Remove</span>
          </button>
        )}
      </div>

      {helperText && (
        <p className="mt-1 text-[11px] text-[#9AA7B8]">{helperText}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-3 py-1.5 text-xs font-semibold text-[#39DDF5] transition-colors hover:bg-[#39DDF5]/20">
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{uploading ? "Uploading..." : "Choose File"}</span>
          <input
            type="file"
            accept={accept}
            onChange={handleFileChange}
            disabled={uploading}
            className="sr-only"
          />
        </label>

        {value && (
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 truncate text-xs text-emerald-300 hover:underline"
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="max-w-[220px] truncate">
              {uploadedName || value}
            </span>
          </a>
        )}
      </div>

      {error && (
        <p className="mt-2 text-xs text-rose-300" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
