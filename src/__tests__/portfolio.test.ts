import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SEED_PORTFOLIO_DATA } from "@/data/seed-portfolio";
import { APPROVED_MEGA_CAREER_ASSETS, getApprovedMegaCareerAsset } from "@/lib/mega-portfolio-map";
import { extractZipTextEntry, parseDocxResumeBlocks } from "@/lib/docx-preview";
import {
  enrichCertificationsWithSeed,
  enrichProjectsWithSeed,
} from "@/lib/portfolio-enrichment";
import {
  clearGitHubCacheForTests,
  fetchGitHubPublicData,
  isValidGitHubUsername,
} from "@/lib/github";
import { checkSlidingRateLimit, resetRateLimiterForTests } from "@/lib/rate-limit";
import { getSiteUrl, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  contactSubmissionSchema,
  isAllowedHref,
  sanitizeUploadFilename,
  validateUploadMagicBytes,
} from "@/lib/validation";

describe("GOKULPRASANTH S Portfolio Seed & Authenticity Guardrails", () => {
  it("contains exact verified owner identity, 6 projects, and 27 MEGA-mapped certifications", () => {
    expect(SEED_PORTFOLIO_DATA.profile.full_name).toBe("GOKULPRASANTH S");
    expect(SEED_PORTFOLIO_DATA.profile.brand_name).toBe("GOKULPRASANTH S");
    expect(SEED_PORTFOLIO_DATA.profile.designation).toBe("FULL STACK DEVELOPER");
    expect(SEED_PORTFOLIO_DATA.profile.hero_headline).toBe("FULL STACK DEVELOPMENT");
    expect(SEED_PORTFOLIO_DATA.profile.location).toBe("Tirupattur, Tamil Nadu, India");
    expect(SEED_PORTFOLIO_DATA.profile.secondary_location).toBeNull();
    expect(SEED_PORTFOLIO_DATA.projects).toHaveLength(6);
    expect(SEED_PORTFOLIO_DATA.certifications).toHaveLength(27);
  });

  it("wires verified GitHub handle, server-side resume endpoint, and project previews without fabricating demo URLs", () => {
    expect(SEED_PORTFOLIO_DATA.profile.github_verified).toBe(true);
    expect(SEED_PORTFOLIO_DATA.profile.hero_portrait_url).toBeNull();
    expect(SEED_PORTFOLIO_DATA.profile.resume_url).toBe("/api/resume");
    expect(SEED_PORTFOLIO_DATA.profile.resume_filename).toBe(
      "GOKUL_PRASANTH_S_Resume.docx"
    );
    for (const project of SEED_PORTFOLIO_DATA.projects) {
      expect(project.github_url).toMatch(/^https:\/\/github\.com\/DevNexus-code\//);
      expect(project.document_url).toBeTruthy();
      expect(project.thumbnail_url).toMatch(/^\/images\/projects\/.+\.svg$/);
    }
    const edunex = SEED_PORTFOLIO_DATA.projects.find(
      (p) => p.slug === "edunex-student-staff-management"
    );
    expect(edunex?.live_demo_url).toBe("https://edunex-five.vercel.app");
    for (const cert of SEED_PORTFOLIO_DATA.certifications) {
      expect(cert.mega_node_id).toBeTruthy();
      expect(getApprovedMegaCareerAsset(cert.mega_node_id!)).not.toBeNull();
    }
    expect(APPROVED_MEGA_CAREER_ASSETS.length).toBeGreaterThanOrEqual(40);
  });

  it("includes Besant Technologies in Education, 4 internships, and completed B.Sc. Computer Science details", () => {
    const internships = SEED_PORTFOLIO_DATA.experiences.filter(
      (e) => e.entry_type === "internship"
    );
    expect(internships).toHaveLength(4);

    const besant = SEED_PORTFOLIO_DATA.education.find((e) =>
      e.institution.includes("Besant Technologies")
    );
    expect(besant?.institution).toBe("Besant Technologies");
    expect(besant?.degree_or_program).toBe(
      "Python Full Stack Developer and MERN Stack Developer"
    );

    const bsc = SEED_PORTFOLIO_DATA.education.find((e) =>
      e.degree_or_program.includes("B.Sc. Computer Science")
    );
    expect(bsc?.institution).toBe(
      "Government Arts And Science College, Tirupattur"
    );
    expect(bsc?.university_or_board).toBe("Thiruvalluvar University");
    expect(bsc?.duration_label).toBe("2023 – 2026");
    expect(bsc?.status_label).toBe("Completed");
    expect(bsc?.completion_label).toBe("April 2026");
    expect(bsc?.grade_or_cgpa).toBe("CGPA: 7.28/10");
    expect(bsc?.notes).toBeNull();
    expect(bsc?.verification_status).not.toBe("pending_verification");
    expect(bsc?.verification_status).not.toBe("verified");
  });
});

describe("Security, Validation, and Rate Limiting", () => {
  afterEach(() => {
    resetRateLimiterForTests();
  });

  it("rejects invalid contact payloads and filled honeypots", () => {
    const valid = contactSubmissionSchema.safeParse({
      sender_name: "Recruiter Name",
      sender_email: "recruiter@example.com",
      subject: "Full Stack Role",
      message: "Hello Gokul, we would like to schedule an interview.",
      company_website: "",
    });
    expect(valid.success).toBe(true);

    const botHoneypot = contactSubmissionSchema.safeParse({
      sender_name: "Bot",
      sender_email: "bot@example.com",
      subject: "Spam",
      message: "Automated promotional spam message content.",
      company_website: "https://spam.example",
    });
    expect(botHoneypot.success).toBe(false);
  });

  it("validates upload magic bytes and blocks spoofed payloads", () => {
    const validPng = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    expect(validateUploadMagicBytes(validPng, "image/png").valid).toBe(true);

    const htmlSpoofingPng = new TextEncoder().encode("<html><script>alert(1)</script></html>");
    expect(validateUploadMagicBytes(htmlSpoofingPng, "image/png").valid).toBe(false);

    const validPdf = new TextEncoder().encode("%PDF-1.7 sample header bytes");
    expect(validateUploadMagicBytes(validPdf, "application/pdf").valid).toBe(true);
    expect(validateUploadMagicBytes(htmlSpoofingPng, "application/pdf").valid).toBe(false);
  });

  it("sanitizes filenames and blocks unsafe javascript: URLs", () => {
    expect(sanitizeUploadFilename("../../Evil Script!.png")).toBe("evil-script.png");
    expect(sanitizeUploadFilename("..\\.\\secret..pdf")).toBe("secret.pdf");
    expect(isAllowedHref("https://github.com/DevNexus-code")).toBe(true);
    expect(isAllowedHref("mailto:prasanthgokul736@gmail.com")).toBe(true);
    expect(isAllowedHref("javascript:alert(1)")).toBe(false);
    expect(isAllowedHref("data:text/html,<script>")).toBe(false);
  });

  it("enforces sliding-window rate limits", () => {
    for (let i = 0; i < 5; i++) {
      expect(checkSlidingRateLimit("ip:test", 5, 60_000).allowed).toBe(true);
    }
    const blocked = checkSlidingRateLimit("ip:test", 5, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("treats placeholder Supabase environment values as unconfigured", () => {
    expect(isSupabaseConfigured()).toBe(false);
    expect(getSiteUrl(null)).toBe("http://localhost:3000");
  });
});

describe("GitHub Public API Client & Caching", () => {
  afterEach(() => {
    clearGitHubCacheForTests();
    vi.restoreAllMocks();
  });

  it("validates GitHub usernames strictly", () => {
    expect(isValidGitHubUsername("DevNexus-code")).toBe(true);
    expect(isValidGitHubUsername("../evil")).toBe(false);
    expect(isValidGitHubUsername("-badstart")).toBe(false);
  });

  it("caches GitHub responses and handles rate limits gracefully", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            login: "DevNexus-code",
            name: "Gokul",
            avatar_url: "https://avatars.githubusercontent.com/u/1?v=4",
            html_url: "https://github.com/DevNexus-code",
            bio: null,
            public_repos: 1,
            followers: 0,
            following: 0,
            location: null,
          }),
          { status: 200, headers: { "x-ratelimit-remaining": "59" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 101,
              name: "nexus-sample",
              full_name: "DevNexus-code/nexus-sample",
              description: "Sample repo",
              html_url: "https://github.com/DevNexus-code/nexus-sample",
              homepage: null,
              language: "TypeScript",
              stargazers_count: 3,
              forks_count: 1,
              topics: ["nextjs"],
              fork: false,
              pushed_at: "2026-10-01T00:00:00Z",
            },
          ]),
          { status: 200 }
        )
      );

    const first = await fetchGitHubPublicData("DevNexus-code", 30);
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.cached).toBe(false);
      expect(first.repos).toHaveLength(1);
    }

    const second = await fetchGitHubPublicData("DevNexus-code", 30);
    expect(second.ok).toBe(true);
    if (second.ok) {
      expect(second.cached).toBe(true);
    }
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Simulate rate limit when bypassing cache on a fresh username
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "API rate limit exceeded" }), {
        status: 403,
        headers: {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": "1800000000",
        },
      })
    );
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "API rate limit exceeded" }), {
        status: 403,
      })
    );

    const rateLimited = await fetchGitHubPublicData("another-user", 30, true);
    expect(rateLimited.ok).toBe(false);
    if (!rateLimited.ok) {
      expect(rateLimited.code).toBe("RATE_LIMITED");
    }
  });
});

function buildTestZip(entries: Array<{ name: string; content: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const cdParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const compressed = zlib.deflateRawSync(entry.content);

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(entry.content.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    nameBuf.copy(local, 30);

    localParts.push(local, compressed);

    const cd = Buffer.alloc(46 + nameBuf.length);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(8, 10);
    cd.writeUInt32LE(compressed.length, 20);
    cd.writeUInt32LE(entry.content.length, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt32LE(offset, 42);
    nameBuf.copy(cd, 46);

    cdParts.push(cd);
    offset += local.length + compressed.length;
  }

  const cdBuf = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);

  return Buffer.concat([...localParts, cdBuf, eocd]);
}

describe("DOCX Resume Preview Extractor", () => {
  it("parses compressed word/document.xml paragraphs, entities, bullets, and tabs", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:r><w:t>GOKUL PRASANTH S</w:t></w:r></w:p>
          <w:p><w:r><w:t>Python Full Stack &amp; MERN Stack Developer</w:t></w:r></w:p>
          <w:p><w:r><w:t>PROFESSIONAL SUMMARY</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr><w:r><w:t>Frontend: React, Next.js</w:t></w:r></w:p>
          <w:p><w:r><w:t>Wartens Ltd</w:t><w:tab/><w:t>October 2026 – November 2026</w:t></w:r></w:p>
        </w:body>
      </w:document>`;

    const zip = buildTestZip([{ name: "word/document.xml", content: Buffer.from(xml, "utf8") }]);
    expect(extractZipTextEntry(zip, "word/document.xml")).toContain("GOKUL PRASANTH S");

    const blocks = parseDocxResumeBlocks(zip);
    expect(blocks).toEqual([
      { kind: "name", text: "GOKUL PRASANTH S" },
      { kind: "subtitle", text: "Python Full Stack & MERN Stack Developer" },
      { kind: "section", text: "PROFESSIONAL SUMMARY" },
      { kind: "bullet", label: "Frontend", text: "React, Next.js" },
      { kind: "entry", left: "Wartens Ltd", right: "October 2026 – November 2026" },
    ]);
  });

  it("returns empty blocks cleanly for non-zip buffers", () => {
    expect(parseDocxResumeBlocks(Buffer.from("not a zip archive"))).toEqual([]);
  });
});

describe("Certificate Preview Modal & DB Enrichment", () => {
  it("restores verified MEGA node IDs onto minimal Supabase certification rows without duplicating seed entries", () => {
    const dbRows = [
      {
        id: "db-cert-1",
        title: "Basics of Python",
        provider: "Infosys Springboard",
        issue_date: null,
        valid_until: null,
        credential_id: null,
        credential_url: null,
        certificate_image_url: null,
        category: "Python" as const,
        skills: ["Python"],
        description: "Foundational Python certification",
        verification_status: "verified" as const,
        display_order: 1,
        is_published: true,
      },
    ];

    const enriched = enrichCertificationsWithSeed(dbRows);
    expect(enriched).toHaveLength(27);

    const pythonCert = enriched.find(
      (c) => c.provider === "Infosys Springboard" && c.title === "Basics of Python"
    );
    expect(pythonCert?.mega_node_id).toBe("nWhTQBTa");
    expect(pythonCert?.preview_kind).toBe("image");
    expect(pythonCert?.file_name).toBe("Basics of Python.jpg");
  });

  it("includes explicit loading, error recovery, and single-request preview states in MegaDocumentModal", () => {
    const modalSource = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "ui", "MegaDocumentModal.tsx"),
      "utf8"
    );
    expect(modalSource).toContain("Loading document preview");
    expect(modalSource).toContain("Retry Preview");
    expect(modalSource).toContain("URL.createObjectURL(blob)");
    expect(modalSource).toContain("URL.revokeObjectURL(objectUrl)");
    expect(modalSource).not.toContain("mode=download");
  });

  it("enriches minimal stored project rows with code, demo, document, and preview URLs", () => {
    const raw = [
      {
        ...SEED_PORTFOLIO_DATA.projects[0],
        github_url: null,
        live_demo_url: null,
        document_url: null,
        thumbnail_url: null,
      },
    ];
    const enriched = enrichProjectsWithSeed(raw);
    expect(enriched[0]?.github_url).toBe("https://github.com/DevNexus-code/EDUNEX");
    expect(enriched[0]?.live_demo_url).toBe("https://edunex-five.vercel.app");
    expect(enriched[0]?.document_url).toBe("https://github.com/DevNexus-code/EDUNEX/tree/main/docs");
    expect(enriched[0]?.thumbnail_url).toBe("/images/projects/edunex-system.svg");
  });

  it("removes non-resume download links from ExperienceSection while preserving Resume downloads", () => {
    const expSource = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "sections", "ExperienceSection.tsx"),
      "utf8"
    );
    const resumeBtnSource = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "ui", "ResumeActionButton.tsx"),
      "utf8"
    );
    const footerSource = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "layout", "Footer.tsx"),
      "utf8"
    );

    expect(expSource).not.toContain("mode=download");
    expect(resumeBtnSource).toContain("download={downloadName}");
    expect(footerSource).toContain("DOWNLOAD RESUME");
  });
});
