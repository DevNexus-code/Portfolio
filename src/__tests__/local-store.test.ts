import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  appendLocalContactMessage,
  clearLocalStoreCacheForTests,
  getLocalPublicPortfolioBundle,
  readLocalStore,
  readLocalUploadedMedia,
  saveLocalUploadedMedia,
  updateLocalStore,
  upsertLocalRecord,
} from "@/lib/local-portfolio-store";
import {
  certificationUpsertSchema,
  educationUpsertSchema,
  profileUpdateSchema,
  projectUpsertSchema,
} from "@/lib/validation";

describe("Local Workspace Portfolio Store & Admin Validation Fixes", () => {
  let tmpDir: string;
  const origDataDir = process.env.PORTFOLIO_LOCAL_DATA_DIR;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "portfolio-store-test-"));
    process.env.PORTFOLIO_LOCAL_DATA_DIR = tmpDir;
    clearLocalStoreCacheForTests();
  });

  afterEach(() => {
    clearLocalStoreCacheForTests();
    if (origDataDir === undefined) delete process.env.PORTFOLIO_LOCAL_DATA_DIR;
    else process.env.PORTFOLIO_LOCAL_DATA_DIR = origDataDir;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("validates seed/local paths and string IDs in Admin schemas", () => {
    const publicBundle = getLocalPublicPortfolioBundle();

    const profileCheck = profileUpdateSchema.safeParse(publicBundle.profile);
    expect(profileCheck.success).toBe(true);

    const projectCheck = projectUpsertSchema.safeParse({
      ...publicBundle.projects[0],
      thumbnail_url: "/images/projects/edunex-system.svg",
    });
    expect(projectCheck.success).toBe(true);

    const certCheck = certificationUpsertSchema.safeParse({
      ...publicBundle.certifications[0],
      certificate_image_url: "/api/local-media?path=certificate%2Fdemo.png",
    });
    expect(certCheck.success).toBe(true);

    const eduCheck = educationUpsertSchema.safeParse(publicBundle.education[0]);
    expect(eduCheck.success).toBe(true);
  });

  it("persists admin updates, contact messages, and uploaded media cleanly across cache resets", async () => {
    await updateLocalStore((state) => {
      state.profile.availability_label = "Available Immediately";
      state.projects = upsertLocalRecord(
        state.projects,
        state.projects[0].id,
        {
          ...state.projects[0],
          short_summary: "Updated summary persisted from Control Room.",
        }
      );
    });

    await appendLocalContactMessage({
      sender_name: "Recruiter Test",
      sender_email: "recruiter@example.com",
      subject: "Full Stack Interview",
      message: "Would love to schedule an interview discussion.",
      ip_hash: "test-hash",
    });

    const uploadUrl = await saveLocalUploadedMedia(
      "project/test-shot.png",
      new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    );
    expect(uploadUrl).toBe(
      "/api/local-media?path=project%2Ftest-shot.png"
    );

    const media = await readLocalUploadedMedia("project/test-shot.png");
    expect(media?.mimeType).toBe("image/png");
    expect(media?.bytes.length).toBe(8);
    expect(await readLocalUploadedMedia("../secret.txt")).toBeNull();

    // Reset memory cache so disk reload from JSON is exercised
    clearLocalStoreCacheForTests();
    const reloadedAdmin = await readLocalStore();
    expect(reloadedAdmin.profile.availability_label).toBe(
      "Available Immediately"
    );
    expect(reloadedAdmin.projects[0].short_summary).toBe(
      "Updated summary persisted from Control Room."
    );
    expect(reloadedAdmin.messages).toHaveLength(1);
    expect(reloadedAdmin.messages[0].sender_email).toBe("recruiter@example.com");

    const adminUi = fs.readFileSync(
      path.join(process.cwd(), "src/components/admin/AdminDashboardShell.tsx"),
      "utf8"
    );
    expect(adminUi).not.toContain("waiting on Supabase API keys");
  });

  it("keeps Supabase migration triggers idempotent across re-runs", () => {
    for (const rel of [
      "supabase/migrations/001_initial_schema.sql",
      "supabase/migrations/003_mega_digital_library.sql",
    ]) {
      const sql = fs.readFileSync(path.join(process.cwd(), rel), "utf8");
      const matches = [
        ...sql.matchAll(/create\s+trigger\s+(\w+)\s+before\s+update\s+on\s+([\w.]+)/gi),
      ];
      expect(matches.length).toBeGreaterThan(0);
      for (const [, triggerName, tableName] of matches) {
        const expectedDrop = new RegExp(
          `drop\\s+trigger\\s+if\\s+exists\\s+${triggerName}\\s+on\\s+${tableName.replace(".", "\\.")}`,
          "i"
        );
        expect(sql).toMatch(expectedDrop);
      }
    }
  });
});
