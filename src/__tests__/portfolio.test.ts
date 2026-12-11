import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SEED_PORTFOLIO_DATA } from "@/data/seed-portfolio";
import { APPROVED_MEGA_CAREER_ASSETS, getApprovedMegaCareerAsset } from "@/lib/mega-portfolio-map";
import { extractZipTextEntry, parseDocxResumeBlocks } from "@/lib/docx-preview";
import {
  cleanDocumentTitle,
} from "@/lib/library-helpers";
import {
  enrichCertificationsWithSeed,
  enrichExperiencesWithSeed,
  enrichProjectsWithSeed,
  getInternshipRelatedDocuments,
  getInternshipSlug,
  getRegularCertifications,
  isPublicSkillAllowed,
} from "@/lib/portfolio-enrichment";
import {
  clearGitHubCacheForTests,
  fetchGitHubPublicData,
  isValidGitHubUsername,
} from "@/lib/github";
import { checkSlidingRateLimit, resetRateLimiterForTests } from "@/lib/rate-limit";
import {
  getSiteUrl,
  getSupabaseAnonKey,
  getSupabaseDatabaseUrl,
  getSupabaseServiceRoleKey,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import {
  contactSubmissionSchema,
  isAllowedHref,
  profileUpdateSchema,
  sanitizeUploadFilename,
  validateUploadMagicBytes,
} from "@/lib/validation";

describe("GOKULPRASANTH S Portfolio Seed & Authenticity Guardrails", () => {
  it("contains exact verified owner identity, 6 projects, and 27 MEGA-mapped certifications", () => {
    expect(SEED_PORTFOLIO_DATA.profile.full_name).toBe("GOKULPRASANTH S");
    expect(SEED_PORTFOLIO_DATA.profile.brand_name).toBe("GOKULPRASANTH S");
    expect(SEED_PORTFOLIO_DATA.profile.designation).toBe("FULL STACK DEVELOPER");
    expect(SEED_PORTFOLIO_DATA.profile.hero_headline).toBe("FULL STACK DEVELOPMENT");
    expect(SEED_PORTFOLIO_DATA.profile.location).toBe(
      "Bengaluru, Karnataka, India, 560100"
    );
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
    expect(modalSource).toContain("Loading {cleanTitle}");
    expect(modalSource).toContain("Retry Preview");
    expect(modalSource).toContain("URL.createObjectURL(blob)");
    expect(modalSource).toContain("URL.revokeObjectURL(objectUrl)");
    expect(modalSource).toContain("PdfAsImagesViewer");
    expect(modalSource).not.toContain("mode=download");
    expect(modalSource).not.toContain("<iframe");
    expect(modalSource).not.toContain("Open PDF");
  });

  it("renders all PDFs as images instead of browser PDF iframes across viewers", () => {
    const viewerFiles = [
      path.join(process.cwd(), "src", "components", "ui", "MegaDocumentModal.tsx"),
      path.join(process.cwd(), "src", "components", "sections", "LibraryPreviewModal.tsx"),
      path.join(process.cwd(), "src", "components", "ui", "ResumeActionButton.tsx"),
    ];
    for (const file of viewerFiles) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).not.toContain("<iframe");
      expect(content).not.toContain('type="application/pdf"');
      expect(content).not.toContain("<object");
      expect(content).toContain("PdfAsImagesViewer");
    }
    const html5App = fs.readFileSync(
      path.join(process.cwd(), "html5", "js", "app.js"),
      "utf8"
    );
    expect(html5App).not.toContain('createElement("iframe")');
    expect(
      fs.existsSync(
        path.join(process.cwd(), "public", "vendor", "pdfjs", "pdf.worker.min.mjs")
      )
    ).toBe(true);
  });

  it("enriches minimal stored project rows with code, demo, document, preview URLs, and screenshots", () => {
    const raw = [
      {
        ...SEED_PORTFOLIO_DATA.projects[0],
        github_url: null,
        live_demo_url: null,
        document_url: null,
        thumbnail_url: null,
        images: [],
      },
    ];
    const enriched = enrichProjectsWithSeed(raw);
    expect(enriched[0]?.github_url).toBe("https://github.com/DevNexus-code/EDUNEX");
    expect(enriched[0]?.live_demo_url).toBe("https://edunex-five.vercel.app");
    expect(enriched[0]?.document_url).toBe("https://github.com/DevNexus-code/EDUNEX/tree/main/docs");
    expect(enriched[0]?.thumbnail_url).toBe("/images/projects/edunex-system.svg");
    expect(enriched[0]?.images).toHaveLength(7);
    expect(enriched[0]?.images?.[0]?.image_url).toBe(
      "/images/projects/edunex/01-institutional-dashboard.jpg"
    );
    for (const img of enriched[0]?.images ?? []) {
      const diskPath = path.join(process.cwd(), "public", img.image_url.replace(/^\//, ""));
      expect(fs.existsSync(diskPath)).toBe(true);
    }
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

  it("supports Supabase publishable/secret keys and ignores placeholder database URLs", () => {
    const prevAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const prevPub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const prevSvc = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const prevSec = process.env.SUPABASE_SECRET_KEY;
    const prevDb = process.env.DATABASE_URL;

    try {
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test123";
      expect(getSupabaseAnonKey()).toBe("sb_publishable_test123");

      delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      process.env.SUPABASE_SECRET_KEY = "sb_secret_test123";
      expect(getSupabaseServiceRoleKey()).toBe("sb_secret_test123");

      process.env.DATABASE_URL =
        "postgresql://postgres:[YOUR-DATABASE-PASSWORD]@db.example.supabase.co:5432/postgres";
      expect(getSupabaseDatabaseUrl()).toBeNull();

      process.env.DATABASE_URL =
        "postgresql://postgres:actualPass@db.example.supabase.co:5432/postgres";
      expect(getSupabaseDatabaseUrl()).toBe(
        "postgresql://postgres:actualPass@db.example.supabase.co:5432/postgres"
      );
    } finally {
      if (prevAnon !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevAnon;
      else delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (prevPub !== undefined) process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = prevPub;
      else delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      if (prevSvc !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevSvc;
      else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (prevSec !== undefined) process.env.SUPABASE_SECRET_KEY = prevSec;
      else delete process.env.SUPABASE_SECRET_KEY;
      if (prevDb !== undefined) process.env.DATABASE_URL = prevDb;
      else delete process.env.DATABASE_URL;
    }
  });

  it("shows all requested skill categories including Databases and Cloud while hiding internal service names across public UI and admin UI", () => {
    const publicSkills = SEED_PORTFOLIO_DATA.skills.filter(isPublicSkillAllowed);
    const categories = new Set(publicSkills.map((skill) => skill.category));
    expect(categories).toEqual(
      new Set([
        "Programming",
        "Frontend",
        "Backend",
        "Databases",
        "Cloud and Platforms",
        "Development",
      ])
    );

    const hiddenSkillPattern = /mega\s*cloud|smtp|resend|gmail|cybersecurity/i;
    for (const skill of publicSkills) {
      expect(skill.name).not.toMatch(hiddenSkillPattern);
      expect(skill.category).not.toMatch(/cybersecurity/i);
    }

    expect(
      isPublicSkillAllowed({ name: "PostgreSQL", category: "Databases" })
    ).toBe(true);
    expect(
      isPublicSkillAllowed({ name: "Supabase", category: "Cloud and Platforms" })
    ).toBe(true);
    expect(
      isPublicSkillAllowed({ name: "Vercel", category: "Cloud and Platforms" })
    ).toBe(true);
    expect(
      isPublicSkillAllowed({ name: "Prisma ORM", category: "Development" })
    ).toBe(true);
    expect(
      isPublicSkillAllowed({ name: "Role-Based Access Control (RBAC)", category: "Cybersecurity" })
    ).toBe(false);

    const projectVendorRe =
      /\b(mysql|mongodb|postgres|postgresql|firebase|firestore|supabase|prisma|vercel|heroku|netlify|railway|smtp|resend|gmail)\b|google\s*sso|cloud\s*functions/i;
    for (const proj of SEED_PORTFOLIO_DATA.projects) {
      expect(proj.overview).not.toMatch(projectVendorRe);
      expect(proj.solution).not.toMatch(projectVendorRe);
      for (const feat of proj.features) {
        expect(feat).not.toMatch(projectVendorRe);
      }
      for (const tech of proj.tech_stack) {
        expect(tech).not.toMatch(projectVendorRe);
      }
    }

    const uiFilesToCheck = [
      "src/components/hero/HeroSection.tsx",
      "src/components/layout/Navbar.tsx",
      "src/components/layout/Footer.tsx",
      "src/components/sections/AboutSection.tsx",
      "src/components/sections/ContactSection.tsx",
      "src/components/sections/DigitalLibrarySection.tsx",
      "src/components/sections/LibraryPreviewModal.tsx",
      "src/components/admin/AdminLoginForm.tsx",
      "src/components/admin/FirebaseAdminLogin.tsx",
      "src/components/admin/AdminDashboardShell.tsx",
      "src/components/admin/AdminDigitalLibraryTab.tsx",
      "src/components/admin/AdminGitHubAndSettingsTab.tsx",
      "src/components/admin/AdminLinkedInSyncTab.tsx",
      "src/app/api/contact/route.ts",
      "src/app/api/library/route.ts",
      "src/app/api/library/file/route.ts",
      "src/app/api/admin/contact/test-email/route.ts",
      "html5/index.html",
      "html5/projects/edunex-student-staff-management.html",
      "html5/projects/ai-budget-utilization-monitoring.html",
      "html5/projects/google-menswear-ecommerce-pos.html",
      "html5/projects/jarvis-ecommerce.html",
    ];

    const leakedUiPattern =
      /Open in MEGA|MEGA Cloud|SMTP_USER|SMTP_PASS|RESEND_API_KEY|Gmail App Password|PostgreSQL RLS|Supabase Auth|Supabase RLS|Firebase Authentication|Oracle Database|Cloud Functions|Google SSO|MySQL|MongoDB|Firestore|\bPrisma\b|\bVercel\b/i;

    for (const rel of uiFilesToCheck) {
      const content = fs.readFileSync(path.join(process.cwd(), rel), "utf8");
      // Ignore HTML/JS mailto/href URLs and only inspect visible text/UI labels for UI leaks cleanly
      const sanitizedForHrefScan = content
        .replace(/https?:\/\/[^\s"'<>]+/g, "")
        .replace(/mailto:[^\s"'<>]+/g, "")
        .replace(/[a-z0-9._%+-]+@gmail\.com/gi, "");
      expect(sanitizedForHrefScan, `Unexpected provider leak in ${rel}`).not.toMatch(
        leakedUiPattern
      );
    }

    const heroSource = fs.readFileSync(
      path.join(process.cwd(), "src/components/hero/HeroSection.tsx"),
      "utf8"
    );
    const hero3DSource = fs.readFileSync(
      path.join(process.cwd(), "src/components/hero/Hero3DPortrait.tsx"),
      "utf8"
    );
    const cursorSource = fs.readFileSync(
      path.join(process.cwd(), "src/components/ui/InteractiveCursor.tsx"),
      "utf8"
    );
    expect(heroSource).toContain("Hero3DPortrait");
    expect(hero3DSource).not.toMatch(/<video|autoPlay|nexus-float-slow/i);
    expect(hero3DSource).toContain("preserve-3d");
    expect(hero3DSource).toContain("rotateX");
    expect(hero3DSource).toContain("rotateY");
    expect(hero3DSource).toContain("translate3d");
    expect(hero3DSource).toContain("requestAnimationFrame");
    expect(hero3DSource).toContain("prefers-reduced-motion");
    expect(hero3DSource).toContain("/images/hero-portrait-foreground.png");
    expect(
      fs.existsSync(
        path.join(process.cwd(), "public/images/hero-portrait-foreground.png")
      )
    ).toBe(true);
    expect(
      fs.existsSync(
        path.join(process.cwd(), "public/images/profile-circle-avatar.jpg")
      )
    ).toBe(true);
    expect(cursorSource).toContain("(hover: hover) and (pointer: fine)");
    expect(cursorSource).toContain("requestAnimationFrame");
    expect(heroSource).toContain("Download Resume");
    expect(heroSource).toContain("Know More");
    expect(heroSource).toContain("Bengaluru, Karnataka, India, 560100");
  });

  it("ensures Control Room authentication works reliably across deployed mobile and multi-worker runtimes", () => {
    const serverAuthSource = fs.readFileSync(
      path.join(process.cwd(), "src/lib/firebase/server.ts"),
      "utf8"
    );
    const loginSource = fs.readFileSync(
      path.join(process.cwd(), "src/components/admin/FirebaseAdminLogin.tsx"),
      "utf8"
    );
    const nextConfigSource = fs.readFileSync(
      path.join(process.cwd(), "next.config.ts"),
      "utf8"
    );

    expect(serverAuthSource).not.toContain("process.pid");
    expect(loginSource).toContain("signInWithRedirect");
    expect(loginSource).toContain("getRedirectResult");
    expect(nextConfigSource).toContain("same-origin-allow-popups");
  });

  it("cleans document titles without mutating filenames, separates internship certs, validates Instagram config, and supports dedicated internship pages", () => {
    expect(cleanDocumentTitle("Google Resume Document.pdf")).toBe("Google Resume");
    expect(cleanDocumentTitle("Google Presentation Resume.pdf")).toBe(
      "Google Presentation Resume"
    );
    expect(cleanDocumentTitle("MongoDB and the Document Model.pdf")).toBe(
      "MongoDB and the Document Model"
    );
    expect(cleanDocumentTitle("Basics of Python.jpg")).toBe("Basics of Python");
    expect(cleanDocumentTitle("Wartens Ltd — Intern ID Card (PDF)")).toBe(
      "Wartens Ltd — Intern ID Card"
    );
    expect(cleanDocumentTitle("ID Badge Image")).toBe("ID Badge");
    expect(
      cleanDocumentTitle("Internship Performance Letter (60 Days / 120 Hours)")
    ).toBe("Internship Performance Letter (60 Days / 120 Hours)");
    expect(
      cleanDocumentTitle("Learning Agreement (WL/INT/AGR/2026/00934)")
    ).toBe("Learning Agreement (WL/INT/AGR/2026/00934)");
    expect(cleanDocumentTitle("docs/sub/Google Resume Document.pdf")).toBe(
      "Google Resume"
    );

    const enrichedExperiences = enrichExperiencesWithSeed(
      SEED_PORTFOLIO_DATA.experiences
    );
    const regularCerts = getRegularCertifications(
      SEED_PORTFOLIO_DATA.certifications,
      enrichedExperiences
    );
    // EDU TANTR course cert belongs to EDU TANTR internship, not duplicated in general certifications
    expect(regularCerts.some((c) => c.id === "cert-edutantr-course")).toBe(false);
    expect(regularCerts.some((c) => c.provider === "Infosys Springboard")).toBe(true);
    expect(regularCerts.some((c) => c.provider === "Oracle")).toBe(true);
    expect(regularCerts.some((c) => c.provider === "MongoDB University")).toBe(true);

    const eduTantr = enrichedExperiences.find((e) => e.id === "exp-3");
    expect(eduTantr).toBeTruthy();
    const eduTantrSlug = getInternshipSlug(eduTantr!);
    expect(eduTantrSlug).toBe("edu-tantr-full-stack-web-development-internship");

    const eduDocs = getInternshipRelatedDocuments(
      eduTantr!,
      SEED_PORTFOLIO_DATA.certifications
    );
    expect(eduDocs.some((d) => d.nodeId === "7OwX3ZKY")).toBe(true);
    expect(eduDocs.some((d) => d.nodeId === "XLoBkRSD")).toBe(true);
    expect(eduDocs.some((d) => d.nodeId === "bPgxkRpa")).toBe(true);
    expect(eduDocs.length).toBe(5);
    for (const doc of eduDocs) {
      expect(doc.title).not.toMatch(/\.(pdf|png|jpe?g|docx?)$/i);
    }

    expect(
      fs.existsSync(
        path.join(process.cwd(), "src/app/internships/[slug]/page.tsx")
      )
    ).toBe(true);
    expect(
      fs.existsSync(path.join(process.cwd(), "public/images/logos/instagram.svg"))
    ).toBe(true);

    const parsedProfileEmptyIg = profileUpdateSchema.safeParse({
      ...SEED_PORTFOLIO_DATA.profile,
      instagram_username: "@gokul_dev",
      instagram_url: "",
    });
    expect(parsedProfileEmptyIg.success).toBe(true);
    if (parsedProfileEmptyIg.success) {
      expect(parsedProfileEmptyIg.data.instagram_username).toBe("@gokul_dev");
      expect(parsedProfileEmptyIg.data.instagram_url).toBeNull();
    }

    const parsedProfileFullIg = profileUpdateSchema.safeParse({
      ...SEED_PORTFOLIO_DATA.profile,
      instagram_username: "gokul_dev",
      instagram_url: "https://instagram.com/gokul_dev",
    });
    expect(parsedProfileFullIg.success).toBe(true);

    const pdfViewerSource = fs.readFileSync(
      path.join(process.cwd(), "src/components/ui/PdfAsImagesViewer.tsx"),
      "utf8"
    );
    const contactSource = fs.readFileSync(
      path.join(process.cwd(), "src/components/sections/ContactSection.tsx"),
      "utf8"
    );
    const librarySource = fs.readFileSync(
      path.join(process.cwd(), "src/components/sections/DigitalLibrarySection.tsx"),
      "utf8"
    );
    const modalSource = fs.readFileSync(
      path.join(process.cwd(), "src/components/sections/LibraryPreviewModal.tsx"),
      "utf8"
    );
    const homePageSource = fs.readFileSync(
      path.join(process.cwd(), "src/app/page.tsx"),
      "utf8"
    );
    const footerSource = fs.readFileSync(
      path.join(process.cwd(), "src/components/layout/Footer.tsx"),
      "utf8"
    );

    expect(pdfViewerSource).toContain("ZoomIn");
    expect(pdfViewerSource).toContain("ZoomOut");
    expect(pdfViewerSource).toContain("Next page");
    expect(pdfViewerSource).toContain("Fullscreen");
    expect(contactSource).toContain("data-instagram-pending");
    expect(librarySource).toContain("DocumentThumbnail");
    expect(librarySource).toContain("cleanDocumentTitle");
    expect(modalSource).not.toContain("DOCUMENT IMAGE");
    expect(homePageSource).not.toContain("DigitalLibrarySection");
    expect(footerSource).toContain('href="/library"');
    expect(
      fs.existsSync(path.join(process.cwd(), "src/app/library/page.tsx"))
    ).toBe(true);
  });
});
