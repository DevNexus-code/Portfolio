"use client";

import { useState, useTransition } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import {
  deleteCertificationAction,
  deleteEducationAction,
  deleteExperienceAction,
  deleteSkillAction,
  upsertCertificationAction,
  upsertEducationAction,
  upsertExperienceAction,
  upsertSkillAction,
} from "@/app/admin/actions";
import type {
  CertificationRecord,
  EducationRecord,
  ExperienceRecord,
  SkillRecord,
} from "@/types/portfolio";
import { AdminUploadField } from "./AdminUploadField";

interface AdminAcademicsAndSkillsTabProps {
  mode: "skills" | "experience" | "education" | "certifications";
  skills: SkillRecord[];
  experiences: ExperienceRecord[];
  education: EducationRecord[];
  certifications: CertificationRecord[];
}

export function AdminAcademicsAndSkillsTab({
  mode,
  skills,
  experiences,
  education,
  certifications,
}: AdminAcademicsAndSkillsTabProps) {
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  // Skills form
  const [skillForm, setSkillForm] = useState({
    id: undefined as string | undefined,
    name: "",
    category: "Programming",
    display_order: 0,
    is_published: true,
  });

  // Experience form
  const [expForm, setExpForm] = useState({
    id: undefined as string | undefined,
    organization: "",
    role_title: "",
    entry_type: "internship" as ExperienceRecord["entry_type"],
    location_mode: "",
    period_label: "",
    duration_label: "",
    status_label: "Completed",
    technologiesText: "",
    responsibilitiesText: "",
    description: "",
    project_reference: "",
    display_order: 0,
    is_published: true,
  });

  // Education form
  const [eduForm, setEduForm] = useState({
    id: undefined as string | undefined,
    institution: "",
    degree_or_program: "",
    university_or_board: "",
    completion_label: "",
    grade_or_cgpa: "",
    verification_status: "self_reported" as EducationRecord["verification_status"],
    notes: "",
    display_order: 0,
    is_published: true,
  });

  // Certification form
  const [certForm, setCertForm] = useState({
    id: undefined as string | undefined,
    title: "",
    provider: "",
    issue_date: "",
    valid_until: "",
    credential_id: "",
    credential_url: null as string | null,
    certificate_image_url: null as string | null,
    internship_id: "" as string,
    verification_status: "self_reported" as CertificationRecord["verification_status"],
    category: "Technical",
    display_order: 0,
    is_published: true,
  });

  if (mode === "skills") {
    return (
      <div className="space-y-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const res = await upsertSkillAction(skillForm);
              setStatus({ ok: res.ok, text: res.message });
              if (res.ok) {
                setSkillForm({
                  id: undefined,
                  name: "",
                  category: "Programming",
                  display_order: 0,
                  is_published: true,
                });
              }
            });
          }}
          className="nexus-card rounded-xl p-6"
        >
          <h2 className="font-display text-lg font-bold text-[#F4F7FB]">
            {skillForm.id ? "Edit Skill" : "Add Skill"}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Skill name (e.g. FastAPI)"
              value={skillForm.name}
              onChange={(e) =>
                setSkillForm({ ...skillForm, name: e.target.value })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
            <select
              value={skillForm.category}
              onChange={(e) =>
                setSkillForm({ ...skillForm, category: e.target.value })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            >
              <option value="Programming">Programming</option>
              <option value="Frontend">Frontend</option>
              <option value="Backend">Backend</option>
              <option value="Databases">Databases</option>
              <option value="Cloud and Platforms">Cloud and Platforms</option>
              <option value="Development">Development</option>
            </select>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-[#F4F7FB]">
                <input
                  type="checkbox"
                  checked={skillForm.is_published}
                  onChange={(e) =>
                    setSkillForm({
                      ...skillForm,
                      is_published: e.target.checked,
                    })
                  }
                />
                <span>Published</span>
              </label>
              <button
                type="submit"
                disabled={isPending}
                className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-[#39DDF5] px-4 py-2 text-xs font-semibold text-[#080B12]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{skillForm.id ? "Update" : "Add Skill"}</span>
              </button>
            </div>
          </div>
        </form>

        {status && (
          <div className="rounded-lg border border-[#39DDF5]/30 bg-[#101622] px-4 py-2.5 text-xs text-[#F4F7FB]">
            {status.text}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((skill) => (
            <div
              key={skill.id}
              className="nexus-card flex items-center justify-between gap-2 rounded-lg px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-[#F4F7FB]">
                  {skill.name}
                </p>
                <p className="font-mono-tech text-[11px] text-[#9AA7B8]">
                  {skill.category} · {skill.is_published ? "Published" : "Hidden"}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSkillForm(skill)}
                  className="rounded border border-[#39DDF5]/30 px-2 py-1 text-[11px] text-[#39DDF5]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    startTransition(async () => {
                      const res = await deleteSkillAction(skill.id);
                      setStatus({ ok: res.ok, text: res.message });
                    })
                  }
                  className="rounded border border-rose-400/30 p-1 text-rose-300"
                  aria-label={`Delete ${skill.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === "experience") {
    return (
      <div className="space-y-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const payload = {
                id: expForm.id,
                organization: expForm.organization,
                role_title: expForm.role_title,
                entry_type: expForm.entry_type,
                location_mode: expForm.location_mode,
                period_label: expForm.period_label,
                duration_label: expForm.duration_label || null,
                status_label: expForm.status_label || "Completed",
                technologies: expForm.technologiesText
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
                responsibilities: expForm.responsibilitiesText
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean),
                description: expForm.description,
                project_reference: expForm.project_reference,
                display_order: expForm.display_order,
                is_published: expForm.is_published,
              };
              const res = await upsertExperienceAction(payload);
              setStatus({ ok: res.ok, text: res.message });
              if (res.ok) {
                setExpForm({
                  id: undefined,
                  organization: "",
                  role_title: "",
                  entry_type: "internship",
                  location_mode: "",
                  period_label: "",
                  duration_label: "",
                  status_label: "Completed",
                  technologiesText: "",
                  responsibilitiesText: "",
                  description: "",
                  project_reference: "",
                  display_order: experiences.length + 1,
                  is_published: true,
                });
              }
            });
          }}
          className="nexus-card rounded-xl p-6"
        >
          <h2 className="font-display text-lg font-bold text-[#F4F7FB]">
            {expForm.id ? "Edit Experience Entry" : "Add Experience / Training"}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Organization"
              value={expForm.organization}
              onChange={(e) =>
                setExpForm({ ...expForm, organization: e.target.value })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
            <input
              type="text"
              required
              placeholder="Role / Program Title"
              value={expForm.role_title}
              onChange={(e) =>
                setExpForm({ ...expForm, role_title: e.target.value })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
            <select
              value={expForm.entry_type}
              onChange={(e) =>
                setExpForm({
                  ...expForm,
                  entry_type: e.target.value as ExperienceRecord["entry_type"],
                })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            >
              <option value="internship">Internship</option>
              <option value="training">Professional Training</option>
              <option value="additional_training">
                Additional Training (Non-Internship)
              </option>
            </select>
            <input
              type="text"
              required
              placeholder="Period (e.g. May–June 2025)"
              value={expForm.period_label}
              onChange={(e) =>
                setExpForm({ ...expForm, period_label: e.target.value })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
            <input
              type="text"
              placeholder="Duration (e.g. 1 Month)"
              value={expForm.duration_label}
              onChange={(e) =>
                setExpForm({ ...expForm, duration_label: e.target.value })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
            <input
              type="text"
              placeholder="Status (e.g. Completed)"
              value={expForm.status_label}
              onChange={(e) =>
                setExpForm({ ...expForm, status_label: e.target.value })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
            <input
              type="text"
              placeholder="Location / Mode (optional)"
              value={expForm.location_mode}
              onChange={(e) =>
                setExpForm({ ...expForm, location_mode: e.target.value })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
            <input
              type="text"
              placeholder="Project Reference (optional)"
              value={expForm.project_reference}
              onChange={(e) =>
                setExpForm({ ...expForm, project_reference: e.target.value })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
            <input
              type="text"
              placeholder="Technologies (comma-separated: React, Node.js, MongoDB)"
              value={expForm.technologiesText}
              onChange={(e) =>
                setExpForm({ ...expForm, technologiesText: e.target.value })
              }
              className="sm:col-span-2 rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
            <textarea
              rows={3}
              placeholder="Responsibilities (one per line)"
              value={expForm.responsibilitiesText}
              onChange={(e) =>
                setExpForm({
                  ...expForm,
                  responsibilitiesText: e.target.value,
                })
              }
              className="sm:col-span-2 rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
            <textarea
              rows={2}
              placeholder="Description (optional)"
              value={expForm.description}
              onChange={(e) =>
                setExpForm({ ...expForm, description: e.target.value })
              }
              className="sm:col-span-2 rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>
          <div className="mt-4 flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-xs text-[#F4F7FB]">
              <input
                type="checkbox"
                checked={expForm.is_published}
                onChange={(e) =>
                  setExpForm({ ...expForm, is_published: e.target.checked })
                }
              />
              <span>Published</span>
            </label>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#39DDF5] px-4 py-2 text-xs font-semibold text-[#080B12]"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{expForm.id ? "Update Entry" : "Save Entry"}</span>
            </button>
          </div>
        </form>

        {status && (
          <div className="rounded-lg border border-[#39DDF5]/30 bg-[#101622] px-4 py-2.5 text-xs text-[#F4F7FB]">
            {status.text}
          </div>
        )}

        <div className="space-y-3">
          {experiences.map((exp) => (
            <div
              key={exp.id}
              className="nexus-card flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"
            >
              <div>
                <p className="font-display text-sm font-bold text-[#F4F7FB]">
                  {exp.role_title} —{" "}
                  <span className="text-[#39DDF5]">{exp.organization}</span>
                </p>
                <p className="font-mono-tech text-[11px] text-[#9AA7B8]">
                  {exp.entry_type} · {exp.period_label}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setExpForm({
                      id: exp.id,
                      organization: exp.organization,
                      role_title: exp.role_title,
                      entry_type: exp.entry_type,
                      location_mode: exp.location_mode ?? "",
                      period_label: exp.period_label,
                      duration_label: exp.duration_label ?? "",
                      status_label: exp.status_label ?? "Completed",
                      technologiesText: (exp.technologies ?? []).join(", "),
                      responsibilitiesText: (exp.responsibilities ?? []).join("\n"),
                      description: exp.description ?? "",
                      project_reference: exp.project_reference ?? "",
                      display_order: exp.display_order,
                      is_published: exp.is_published,
                    })
                  }
                  className="rounded border border-[#39DDF5]/30 px-2.5 py-1 text-xs text-[#39DDF5]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    startTransition(async () => {
                      const res = await deleteExperienceAction(exp.id);
                      setStatus({ ok: res.ok, text: res.message });
                    })
                  }
                  className="rounded border border-rose-400/30 p-1.5 text-rose-300"
                  aria-label={`Delete ${exp.organization}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === "education") {
    return (
      <div className="space-y-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const res = await upsertEducationAction(eduForm);
              setStatus({ ok: res.ok, text: res.message });
              if (res.ok) {
                setEduForm({
                  id: undefined,
                  institution: "",
                  degree_or_program: "",
                  university_or_board: "",
                  completion_label: "",
                  grade_or_cgpa: "",
                  verification_status: "self_reported",
                  notes: "",
                  display_order: education.length + 1,
                  is_published: true,
                });
              }
            });
          }}
          className="nexus-card rounded-xl p-6"
        >
          <h2 className="font-display text-lg font-bold text-[#F4F7FB]">
            {eduForm.id ? "Edit Education Record" : "Add Education Record"}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Degree or Program"
              value={eduForm.degree_or_program}
              onChange={(e) =>
                setEduForm({ ...eduForm, degree_or_program: e.target.value })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
            <input
              type="text"
              required
              placeholder="Institution"
              value={eduForm.institution}
              onChange={(e) =>
                setEduForm({ ...eduForm, institution: e.target.value })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
            <input
              type="text"
              placeholder="University or Board"
              value={eduForm.university_or_board}
              onChange={(e) =>
                setEduForm({ ...eduForm, university_or_board: e.target.value })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
            <input
              type="text"
              placeholder="Completion Date / Label"
              value={eduForm.completion_label}
              onChange={(e) =>
                setEduForm({ ...eduForm, completion_label: e.target.value })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
            <input
              type="text"
              placeholder="Grade or CGPA (optional)"
              value={eduForm.grade_or_cgpa}
              onChange={(e) =>
                setEduForm({ ...eduForm, grade_or_cgpa: e.target.value })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
            <select
              value={eduForm.verification_status}
              onChange={(e) =>
                setEduForm({
                  ...eduForm,
                  verification_status: e.target
                    .value as EducationRecord["verification_status"],
                })
              }
              className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            >
              <option value="verified">Verified</option>
              <option value="pending_verification">Pending Verification</option>
              <option value="self_reported">Self-Reported</option>
            </select>
            <input
              type="text"
              placeholder="Verification note (optional)"
              value={eduForm.notes}
              onChange={(e) =>
                setEduForm({ ...eduForm, notes: e.target.value })
              }
              className="sm:col-span-2 rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>
          <div className="mt-4 flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-xs text-[#F4F7FB]">
              <input
                type="checkbox"
                checked={eduForm.is_published}
                onChange={(e) =>
                  setEduForm({ ...eduForm, is_published: e.target.checked })
                }
              />
              <span>Published</span>
            </label>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#39DDF5] px-4 py-2 text-xs font-semibold text-[#080B12]"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{eduForm.id ? "Update Record" : "Save Record"}</span>
            </button>
          </div>
        </form>

        {status && (
          <div className="rounded-lg border border-[#39DDF5]/30 bg-[#101622] px-4 py-2.5 text-xs text-[#F4F7FB]">
            {status.text}
          </div>
        )}

        <div className="space-y-3">
          {education.map((edu) => (
            <div
              key={edu.id}
              className="nexus-card flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"
            >
              <div>
                <p className="font-display text-sm font-bold text-[#F4F7FB]">
                  {edu.degree_or_program}
                </p>
                <p className="text-xs text-[#9AA7B8]">
                  {edu.institution} · {edu.verification_status}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setEduForm({
                      id: edu.id,
                      institution: edu.institution,
                      degree_or_program: edu.degree_or_program,
                      university_or_board: edu.university_or_board ?? "",
                      completion_label: edu.completion_label ?? "",
                      grade_or_cgpa: edu.grade_or_cgpa ?? "",
                      verification_status: edu.verification_status,
                      notes: edu.notes ?? "",
                      display_order: edu.display_order,
                      is_published: edu.is_published,
                    })
                  }
                  className="rounded border border-[#39DDF5]/30 px-2.5 py-1 text-xs text-[#39DDF5]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    startTransition(async () => {
                      const res = await deleteEducationAction(edu.id);
                      setStatus({ ok: res.ok, text: res.message });
                    })
                  }
                  className="rounded border border-rose-400/30 p-1.5 text-rose-300"
                  aria-label={`Delete ${edu.degree_or_program}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Certifications CRUD
  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await upsertCertificationAction({
              ...certForm,
              internship_id: certForm.internship_id || null,
              is_internship_certificate: Boolean(certForm.internship_id),
            });
            setStatus({ ok: res.ok, text: res.message });
            if (res.ok) {
              setCertForm({
                id: undefined,
                title: "",
                provider: "",
                issue_date: "",
                valid_until: "",
                credential_id: "",
                credential_url: null,
                certificate_image_url: null,
                internship_id: "",
                verification_status: "self_reported",
                category: "Technical",
                display_order: certifications.length + 1,
                is_published: true,
              });
            }
          });
        }}
        className="nexus-card rounded-xl p-6"
      >
        <h2 className="font-display text-lg font-bold text-[#F4F7FB]">
          {certForm.id ? "Edit Certification" : "Add / Upload Certification"}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="Certification Title"
            value={certForm.title}
            onChange={(e) =>
              setCertForm({ ...certForm, title: e.target.value })
            }
            className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
          />
          <input
            type="text"
            required
            placeholder="Provider (e.g. Oracle, Infosys Springboard)"
            value={certForm.provider}
            onChange={(e) =>
              setCertForm({ ...certForm, provider: e.target.value })
            }
            className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
          />
          <input
            type="text"
            placeholder="Issue Date (e.g. August 2025)"
            value={certForm.issue_date}
            onChange={(e) =>
              setCertForm({ ...certForm, issue_date: e.target.value })
            }
            className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
          />
          <input
            type="text"
            placeholder="Valid Until (optional)"
            value={certForm.valid_until}
            onChange={(e) =>
              setCertForm({ ...certForm, valid_until: e.target.value })
            }
            className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
          />
          <select
            value={certForm.verification_status}
            onChange={(e) =>
              setCertForm({
                ...certForm,
                verification_status: e.target
                  .value as CertificationRecord["verification_status"],
              })
            }
            className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
          >
            <option value="self_reported">Self-Reported</option>
            <option value="pending_verification">Pending Verification</option>
            <option value="verified">Verified</option>
          </select>
          <select
            value={certForm.internship_id}
            onChange={(e) =>
              setCertForm({ ...certForm, internship_id: e.target.value })
            }
            className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
          >
            <option value="">Standalone General Certification</option>
            {experiences.map((exp) => (
              <option key={exp.id} value={exp.id}>
                Link to Internship: {exp.organization}
              </option>
            ))}
          </select>
          <input
            type="url"
            placeholder="Official Verification URL (optional)"
            value={certForm.credential_url ?? ""}
            onChange={(e) =>
              setCertForm({
                ...certForm,
                credential_url: e.target.value || null,
              })
            }
            className="sm:col-span-2 rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
          />
          <div className="sm:col-span-2">
            <AdminUploadField
              label="Certificate Image (PNG / JPEG / WebP)"
              kind="certificate"
              value={certForm.certificate_image_url}
              accept="image/png,image/jpeg,image/webp,image/avif"
              onUploaded={(url) =>
                setCertForm((prev) => ({
                  ...prev,
                  certificate_image_url: url,
                }))
              }
              onClear={() =>
                setCertForm((prev) => ({
                  ...prev,
                  certificate_image_url: null,
                }))
              }
            />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <label className="inline-flex items-center gap-2 text-xs text-[#F4F7FB]">
            <input
              type="checkbox"
              checked={certForm.is_published}
              onChange={(e) =>
                setCertForm({ ...certForm, is_published: e.target.checked })
              }
            />
            <span>Published</span>
          </label>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#39DDF5] px-4 py-2 text-xs font-semibold text-[#080B12]"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {certForm.id ? "Update Certification" : "Save Certification"}
            </span>
          </button>
        </div>
      </form>

      {status && (
        <div className="rounded-lg border border-[#39DDF5]/30 bg-[#101622] px-4 py-2.5 text-xs text-[#F4F7FB]">
          {status.text}
        </div>
      )}

      <div className="space-y-2.5">
        {certifications.map((cert) => (
          <div
            key={cert.id}
            className="nexus-card flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"
          >
            <div>
              <p className="font-display text-sm font-bold text-[#F4F7FB]">
                {cert.title}
              </p>
              <p className="text-xs text-[#9AA7B8]">
                {cert.provider} · {cert.verification_status}
                {cert.certificate_image_url ? " · Image attached" : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCertForm({
                    id: cert.id,
                    title: cert.title,
                    provider: cert.provider,
                    issue_date: cert.issue_date ?? "",
                    valid_until: cert.valid_until ?? "",
                    credential_id: cert.credential_id ?? "",
                    credential_url: cert.credential_url,
                    certificate_image_url: cert.certificate_image_url,
                    internship_id: cert.internship_id ?? "",
                    verification_status: cert.verification_status,
                    category: cert.category,
                    display_order: cert.display_order,
                    is_published: cert.is_published,
                  })
                }
                className="rounded border border-[#39DDF5]/30 px-2.5 py-1 text-xs text-[#39DDF5]"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() =>
                  startTransition(async () => {
                    const res = await deleteCertificationAction(cert.id);
                    setStatus({ ok: res.ok, text: res.message });
                  })
                }
                className="rounded border border-rose-400/30 p-1.5 text-rose-300"
                aria-label={`Delete ${cert.title}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
