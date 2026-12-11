import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { verifyAdminApiRequest } from "@/lib/auth/admin";
import {
  mergeLinkedInRecords,
  parseLinkedInImportInputs,
} from "@/lib/linkedin-import";
import { readLocalStore, updateLocalStore } from "@/lib/local-portfolio-store";
import type { ExperienceRecord, SkillRecord } from "@/types/portfolio";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXT_REGEX = /\.(zip|csv|pdf)$/i;

export async function POST(request: NextRequest) {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data upload payload." },
      { status: 400 }
    );
  }

  const dryRun = String(formData.get("dryRun") || "").toLowerCase() === "true";
  const pastedText = String(formData.get("pastedText") || "").trim();

  const uploadedEntries: Array<{ name: string; bytes: Buffer }> = [];
  for (const fieldValue of formData.getAll("files")) {
    if (!(fieldValue instanceof File) || fieldValue.size === 0) continue;
    if (!ALLOWED_EXT_REGEX.test(fieldValue.name)) {
      return NextResponse.json(
        {
          error: `Unsupported file "${fieldValue.name}". Please upload LinkedIn .zip export, Positions.csv / Skills.csv, or Profile .pdf.`,
        },
        { status: 400 }
      );
    }
    if (fieldValue.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        {
          error: `File "${fieldValue.name}" exceeds the 10 MB upload limit.`,
        },
        { status: 400 }
      );
    }
    const ab = await fieldValue.arrayBuffer();
    uploadedEntries.push({
      name: fieldValue.name,
      bytes: Buffer.from(ab),
    });
  }

  if (uploadedEntries.length === 0 && !pastedText) {
    return NextResponse.json(
      {
        error:
          "Please attach a LinkedIn export (.zip, .csv, or Profile .pdf) or paste CSV/profile text.",
      },
      { status: 400 }
    );
  }

  const parsed = parseLinkedInImportInputs({
    files: uploadedEntries,
    pastedText,
  });

  if (parsed.experiences.length === 0 && parsed.skills.length === 0) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.warnings[0] ||
          "No Experience or Skills rows could be parsed from the provided LinkedIn input.",
        warnings: parsed.warnings,
      },
      { status: 422 }
    );
  }

  if (dryRun) {
    return NextResponse.json({
      ok: true,
      preview: true,
      experiences: parsed.experiences,
      skills: parsed.skills,
      sourcesDetected: parsed.sourcesDetected,
      warnings: parsed.warnings,
    });
  }

  let summaryStats: {
    addedExperiences: number;
    updatedExperiences: number;
    addedSkills: number;
    skippedDuplicateSkills: number;
  };

  if (auth.supabase) {
    const [{ data: expData }, { data: skillData }] = await Promise.all([
      auth.supabase
        .from("experiences")
        .select("*")
        .order("display_order", { ascending: true }),
      auth.supabase
        .from("skills")
        .select("*")
        .order("display_order", { ascending: true }),
    ]);

    const merged = mergeLinkedInRecords({
      existingExperiences: (expData as ExperienceRecord[] | null) ?? [],
      existingSkills: (skillData as SkillRecord[] | null) ?? [],
      importedExperiences: parsed.experiences,
      importedSkills: parsed.skills,
    });

    if (merged.experiences.length > 0) {
      const expUpserts = merged.experiences.map((exp) => ({
        organization: exp.organization,
        role_title: exp.role_title,
        entry_type: exp.entry_type,
        location_mode: exp.location_mode,
        period_label: exp.period_label,
        description: exp.description,
        project_reference: exp.project_reference,
        display_order: exp.display_order,
        is_published: exp.is_published,
      }));
      const { error: expErr } = await auth.supabase
        .from("experiences")
        .upsert(expUpserts, {
          onConflict: "organization,role_title,period_label",
        });
      if (expErr) {
        return NextResponse.json({ error: expErr.message }, { status: 500 });
      }
    }

    if (merged.skills.length > 0) {
      const skillUpserts = merged.skills.map((skill) => ({
        name: skill.name,
        category: skill.category,
        display_order: skill.display_order,
        is_published: skill.is_published,
      }));
      const { error: skillErr } = await auth.supabase
        .from("skills")
        .upsert(skillUpserts, { onConflict: "category,name" });
      if (skillErr) {
        return NextResponse.json({ error: skillErr.message }, { status: 500 });
      }
    }

    summaryStats = {
      addedExperiences: merged.addedExperiences,
      updatedExperiences: merged.updatedExperiences,
      addedSkills: merged.addedSkills,
      skippedDuplicateSkills: merged.skippedDuplicateSkills,
    };
  } else {
    const current = await readLocalStore();
    const merged = mergeLinkedInRecords({
      existingExperiences: current.experiences,
      existingSkills: current.skills,
      importedExperiences: parsed.experiences,
      importedSkills: parsed.skills,
    });

    await updateLocalStore((state) => {
      state.experiences = merged.experiences;
      state.skills = merged.skills;
    });

    summaryStats = {
      addedExperiences: merged.addedExperiences,
      updatedExperiences: merged.updatedExperiences,
      addedSkills: merged.addedSkills,
      skippedDuplicateSkills: merged.skippedDuplicateSkills,
    };
  }

  revalidateTag("portfolio", "max");
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/control-room");

  return NextResponse.json({
    ok: true,
    preview: false,
    ...summaryStats,
    sourcesDetected: parsed.sourcesDetected,
    warnings: parsed.warnings,
    message: `Synced LinkedIn data: +${summaryStats.addedExperiences} new roles, ${summaryStats.updatedExperiences} updated roles, +${summaryStats.addedSkills} new skills.`,
  });
}
