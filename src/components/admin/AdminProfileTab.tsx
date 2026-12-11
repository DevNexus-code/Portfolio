"use client";

import { useState, useTransition } from "react";
import { Save } from "lucide-react";
import { updateProfileAction } from "@/app/admin/actions";
import type { ProfileRecord } from "@/types/portfolio";
import { AdminUploadField } from "./AdminUploadField";

interface AdminProfileTabProps {
  profile: ProfileRecord;
}

export function AdminProfileTab({ profile }: AdminProfileTabProps) {
  const [form, setForm] = useState<ProfileRecord>(profile);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);
    startTransition(async () => {
      const res = await updateProfileAction(form);
      setStatus({ ok: res.ok, text: res.message });
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="nexus-card rounded-xl p-6">
        <h2 className="font-display text-lg font-bold text-[#F4F7FB]">
          Identity, Hero Copy &amp; Availability
        </h2>
        <p className="mt-1 text-xs text-[#9AA7B8]">
          Changes saved here immediately update the live public portfolio.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Brand Name
            </label>
            <input
              type="text"
              required
              value={form.brand_name}
              onChange={(e) =>
                setForm({ ...form, brand_name: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Full Name
            </label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Professional Designation
            </label>
            <input
              type="text"
              required
              value={form.designation}
              onChange={(e) =>
                setForm({ ...form, designation: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Hero Headline (use newline for two-line display)
            </label>
            <textarea
              rows={2}
              required
              value={form.hero_headline}
              onChange={(e) =>
                setForm({ ...form, hero_headline: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Hero Supporting Description
            </label>
            <textarea
              rows={2}
              required
              value={form.hero_description}
              onChange={(e) =>
                setForm({ ...form, hero_description: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#F4F7FB]">
              About Biography
            </label>
            <textarea
              rows={4}
              required
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Availability Status
            </label>
            <select
              value={form.availability_status}
              onChange={(e) =>
                setForm({
                  ...form,
                  availability_status: e.target
                    .value as ProfileRecord["availability_status"],
                })
              }
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            >
              <option value="available">Available Now</option>
              <option value="open_to_opportunities">
                Open to Opportunities
              </option>
              <option value="busy">Currently Engaged</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Availability Badge Label
            </label>
            <input
              type="text"
              required
              value={form.availability_label}
              onChange={(e) =>
                setForm({ ...form, availability_label: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>
        </div>
      </div>

      {/* Contact Info */}
      <div className="nexus-card rounded-xl p-6">
        <h3 className="font-display text-base font-bold text-[#F4F7FB]">
          Contact &amp; Social Profile Settings
        </h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Public Email
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Phone
            </label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Location 01 (Primary)
            </label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Location 02 (Secondary)
            </label>
            <input
              type="text"
              value={form.secondary_location ?? ""}
              onChange={(e) =>
                setForm({
                  ...form,
                  secondary_location: e.target.value || null,
                })
              }
              placeholder="Bengaluru, Karnataka, India, 560100"
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#F4F7FB]">
              LinkedIn URL
            </label>
            <input
              type="url"
              value={form.linkedin_url ?? ""}
              onChange={(e) =>
                setForm({ ...form, linkedin_url: e.target.value || null })
              }
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Instagram Username
            </label>
            <input
              type="text"
              value={form.instagram_username ?? ""}
              onChange={(e) =>
                setForm({
                  ...form,
                  instagram_username: e.target.value || null,
                })
              }
              placeholder="@your_handle"
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Instagram Profile URL (Configurable — leave empty until ready)
            </label>
            <input
              type="url"
              value={form.instagram_url ?? ""}
              onChange={(e) =>
                setForm({ ...form, instagram_url: e.target.value || null })
              }
              placeholder="https://instagram.com/your_handle"
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>
        </div>
      </div>

      {/* Portrait & Resume Upload */}
      <div className="nexus-card rounded-xl p-6">
        <h3 className="font-display text-base font-bold text-[#F4F7FB]">
          Hero 3D Portrait &amp; Resume PDF Uploads
        </h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <AdminUploadField
            label="3D Hero Portrait Cutout (PNG / WebP / JPEG)"
            kind="portrait"
            value={form.hero_portrait_url}
            accept="image/png,image/jpeg,image/webp,image/avif"
            helperText="Transparent PNG or WebP cutout recommended for best 3D rim-lit stage depth. Clear to revert to configurable placeholder."
            onUploaded={(url) =>
              setForm((prev) => ({
                ...prev,
                hero_portrait_url: url,
                hero_portrait_alt: `Portrait of ${prev.full_name}`,
              }))
            }
            onClear={() =>
              setForm((prev) => ({
                ...prev,
                hero_portrait_url: null,
                hero_portrait_alt: `Configurable 3D developer portrait placeholder for ${prev.full_name}`,
              }))
            }
          />

          <AdminUploadField
            label="Downloadable Resume (PDF)"
            kind="resume"
            value={form.resume_url}
            accept="application/pdf"
            helperText="Validated PDF up to 5 MB. Replaces the Navbar and Hero Resume download target."
            onUploaded={(url, filename) =>
              setForm((prev) => ({
                ...prev,
                resume_url: url,
                resume_filename: filename,
              }))
            }
            onClear={() =>
              setForm((prev) => ({
                ...prev,
                resume_url: null,
                resume_filename: null,
              }))
            }
          />
        </div>
      </div>

      {status && (
        <div
          role={status.ok ? "status" : "alert"}
          className={`rounded-lg border px-4 py-3 text-xs ${
            status.ok
              ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-200"
              : "border-rose-400/35 bg-rose-500/10 text-rose-200"
          }`}
        >
          {status.text}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-lg bg-[#39DDF5] px-5 py-2.5 text-xs font-semibold text-[#080B12] hover:bg-[#5ce5f8] disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{isPending ? "Saving Profile..." : "Save Profile Changes"}</span>
        </button>
      </div>
    </form>
  );
}
