import { afterEach, describe, expect, it } from "vitest";
import {
  classifyMegaFileCategory,
  formatFileSize,
  getPreviewKind,
  inferMimeType,
} from "@/lib/library-helpers";
import {
  clearMegaCacheForTests,
  getPublicDigitalLibraryCatalog,
  isMegaServerEnvConfigured,
  readMegaApprovedAccountFolderReadOnly,
  resolveApprovedCareerAssetByNodeId,
  resolveApprovedFileForStreaming,
} from "@/lib/mega";
import { getApprovedMegaCareerAsset } from "@/lib/mega-portfolio-map";
import {
  isValidMegaShareUrl,
  megaSourceUpsertSchema,
} from "@/lib/validation";

describe("MEGA Digital Library Categorization & Preview Helpers", () => {
  it("organizes files accurately across the 6 library categories", () => {
    expect(classifyMegaFileCategory("Resume.pdf", "Documents")).toBe("Documents");
    expect(
      classifyMegaFileCategory("Oracle_AI_Associate.pdf", "Credentials")
    ).toBe("Certificates");
    expect(
      classifyMegaFileCategory("badge.png", "Certificates / Oracle")
    ).toBe("Certificates");
    expect(classifyMegaFileCategory("edunex-source.zip", "Root")).toBe("Projects");
    expect(classifyMegaFileCategory("architecture.png", "Media")).toBe("Images");
    expect(classifyMegaFileCategory("demo-walkthrough.mp4", "Clips")).toBe("Videos");
    expect(classifyMegaFileCategory("firmware.bin", "Misc")).toBe("Other Files");
    expect(
      classifyMegaFileCategory("notes.txt", "Misc", "Projects")
    ).toBe("Projects");
  });

  it("determines safe preview modes and formats human-readable sizes", () => {
    expect(getPreviewKind("image/png", "shot.png")).toBe("image");
    expect(getPreviewKind("image/svg+xml", "diagram.svg")).toBe("none");
    expect(getPreviewKind("application/pdf", "cv.pdf")).toBe("pdf");
    expect(getPreviewKind("video/mp4", "demo.mp4")).toBe("video");
    expect(getPreviewKind("text/plain", "readme.md")).toBe("text");
    expect(getPreviewKind("application/zip", "bundle.zip")).toBe("none");

    expect(inferMimeType("demo.mp4")).toBe("video/mp4");
    expect(formatFileSize(0)).toBe("0 B");
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2.0 KB");
    expect(formatFileSize(5 * 1024 * 1024)).toBe("5.0 MB");
  });
});

describe("MEGA Cloud Security Guardrails", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    clearMegaCacheForTests();
  });

  it("strictly validates public MEGA share URLs", () => {
    expect(isValidMegaShareUrl("https://mega.nz/folder/AbCdEf#123456")).toBe(true);
    expect(isValidMegaShareUrl("https://mega.nz/file/XyZ123#abcdef")).toBe(true);
    expect(isValidMegaShareUrl("http://mega.nz/file/XyZ123#abcdef")).toBe(false);
    expect(isValidMegaShareUrl("https://evil.example/folder/XyZ")).toBe(false);
    expect(isValidMegaShareUrl("javascript:alert(1)")).toBe(false);

    const badSource = megaSourceUpsertSchema.safeParse({
      label: "Invalid",
      source_type: "shared_url",
      mega_url: "https://evil.example/file/123",
    });
    expect(badSource.success).toBe(false);
  });

  it("refuses private account exposure when MEGA_APPROVED_FOLDERS is empty", async () => {
    process.env.MEGA_EMAIL = "owner@example.com";
    process.env.MEGA_PASSWORD = "secret-password";
    process.env.MEGA_APPROVED_FOLDERS = "";
    process.env.MEGA_SHARED_URLS = "";

    expect(isMegaServerEnvConfigured()).toBe(false);

    await expect(
      readMegaApprovedAccountFolderReadOnly("PrivateVault")
    ).rejects.toThrow("MEGA_APPROVED_FOLDERS");
  });

  it("rejects unapproved folder reads even when allowlist is configured", async () => {
    process.env.MEGA_EMAIL = "owner@example.com";
    process.env.MEGA_PASSWORD = "secret-password";
    process.env.MEGA_APPROVED_FOLDERS = "Portfolio Public,Certificates";

    expect(isMegaServerEnvConfigured()).toBe(true);

    await expect(
      readMegaApprovedAccountFolderReadOnly("Personal Taxes")
    ).rejects.toThrow("not listed in server MEGA_APPROVED_FOLDERS");
  });

  it("returns unconfigured catalog cleanly and rejects unknown streaming IDs", async () => {
    delete process.env.MEGA_SHARED_URLS;
    delete process.env.MEGA_EMAIL;
    delete process.env.MEGA_PASSWORD;
    delete process.env.MEGA_APPROVED_FOLDERS;

    const catalog = await getPublicDigitalLibraryCatalog();
    expect(catalog.configured).toBe(false);
    expect(catalog.items).toEqual([]);

    const missing = await resolveApprovedFileForStreaming("env:does-not-exist");
    expect(missing).toBeNull();
  });

  it("allows only explicitly mapped career/certificate/resume nodes and rejects private document nodeIds", async () => {
    expect(getApprovedMegaCareerAsset("nWhTQBTa")?.fileName).toBe(
      "Basics of Python.jpg"
    );
    expect(getApprovedMegaCareerAsset("DHohURgB")?.fileName).toBe(
      "GOKUL_PRASANTH_S_Resume.docx"
    );

    // Private nodes inside My Details (e.g. Aadhar / Pan) must strictly be denied
    expect(getApprovedMegaCareerAsset("GCogVLgB")).toBeNull();
    expect(getApprovedMegaCareerAsset("nPxUADDb")).toBeNull();
    await expect(resolveApprovedCareerAssetByNodeId("GCogVLgB")).resolves.toBeNull();
  });
});
