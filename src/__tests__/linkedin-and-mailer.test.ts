import zlib from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import nodemailer from "nodemailer";
import {
  getContactMailConfigurationStatus,
  sendContactNotificationEmail,
} from "@/lib/contact-mailer";
import {
  categorizeLinkedInSkill,
  mergeLinkedInRecords,
  parseLinkedInImportInputs,
  parseLinkedInPositionsCsv,
  parseLinkedInSkillsCsv,
} from "@/lib/linkedin-import";
import { SEED_PORTFOLIO_DATA } from "@/data/seed-portfolio";

function buildSyntheticZip(
  entries: Array<{ name: string; content: string }>
): Buffer {
  const localParts: Buffer[] = [];
  const cdParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const rawBuf = Buffer.from(entry.content, "utf8");
    const compBuf = zlib.deflateRawSync(rawBuf);

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(compBuf.length, 18);
    lh.writeUInt32LE(rawBuf.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);

    const localChunk = Buffer.concat([lh, nameBuf, compBuf]);
    localParts.push(localChunk);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(8, 10);
    cd.writeUInt32LE(compBuf.length, 20);
    cd.writeUInt32LE(rawBuf.length, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt32LE(offset, 42);

    cdParts.push(Buffer.concat([cd, nameBuf]));
    offset += localChunk.length;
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

function buildSyntheticPdf(streamText: string): Buffer {
  const escaped = streamText
    .replace(/\u2022/g, "\\225")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/\n/g, ") Tj T* (");
  const operatorStream = `BT\n(${escaped}) Tj\nET`;
  const compressed = zlib.deflateSync(Buffer.from(operatorStream, "latin1"));
  return Buffer.concat([
    Buffer.from("%PDF-1.4\n1 0 obj\n<< /Filter /FlateDecode >>\nstream\n", "latin1"),
    compressed,
    Buffer.from("\nendstream\nendobj\n%%EOF", "latin1"),
  ]);
}

describe("LinkedIn CSV, ZIP, and PDF Importer", () => {
  it("parses LinkedIn Positions.csv with quoted descriptions and infers role types", () => {
    const csv =
      "\uFEFFCompany Name,Title,Description,Location,Started On,Finished On\n" +
      'Auspify Technologies,Full Stack Development Intern,"Built APIs, auth, and UI dashboards",Remote,Oct 2026,Nov 2026\n' +
      'Acme Systems,Junior Software Engineer,"Maintained Node.js and PostgreSQL services",Bengaluru,Dec 2026,\n';

    const roles = parseLinkedInPositionsCsv(csv);
    expect(roles).toHaveLength(2);
    expect(roles[0]).toMatchObject({
      organization: "Auspify Technologies",
      role_title: "Full Stack Development Intern",
      entry_type: "internship",
      period_label: "Oct 2026 – Nov 2026",
      description: "Built APIs, auth, and UI dashboards",
    });
    expect(roles[1]).toMatchObject({
      organization: "Acme Systems",
      role_title: "Junior Software Engineer",
      entry_type: "additional_training",
      period_label: "Dec 2026 – Present",
    });
  });

  it("categorizes and deduplicates LinkedIn Skills.csv", () => {
    const skills = parseLinkedInSkillsCsv(
      "Name\nDocker\ndocker\nFastAPI\nTeam Leadership\n"
    );
    expect(skills).toEqual([
      { name: "Docker", category: "Cloud and Platforms" },
      { name: "FastAPI", category: "Backend" },
      { name: "Team Leadership", category: "LinkedIn Skills" },
    ]);
    expect(categorizeLinkedInSkill("React Native")).toBe("Frontend");
    expect(categorizeLinkedInSkill("PostgreSQL")).toBe("Databases");
  });

  it("extracts Positions.csv and Skills.csv from a LinkedIn ZIP archive", () => {
    const zip = buildSyntheticZip([
      {
        name: "export/Positions.csv",
        content:
          "Company Name,Title,Location,Started On,Finished On\nOpenTech Labs,Backend Developer,Chennai,Jan 2027,\n",
      },
      {
        name: "export/Skills.csv",
        content: "Name\nKubernetes\nRedis\n",
      },
    ]);

    const parsed = parseLinkedInImportInputs({
      files: [{ name: "Basic_LinkedInDataExport.zip", bytes: zip }],
    });

    expect(parsed.experiences).toHaveLength(1);
    expect(parsed.experiences[0]?.organization).toBe("OpenTech Labs");
    expect(parsed.skills.map((s) => s.name)).toEqual(["Kubernetes", "Redis"]);
    expect(parsed.sourcesDetected).toEqual([
      "Basic_LinkedInDataExport.zip:export/Positions.csv",
      "Basic_LinkedInDataExport.zip:export/Skills.csv",
    ]);
  });

  it("parses compressed LinkedIn Profile PDF text streams cleanly", () => {
    const pdf = buildSyntheticPdf(
      "Gokulprasanth S\nExperience\nVertex Labs\nBackend Intern\nMay 2026 - Jul 2026\nBengaluru, India\nDeveloped REST APIs\nTop Skills\nDocker • Prisma ORM"
    );

    const parsed = parseLinkedInImportInputs({
      files: [{ name: "Profile.pdf", bytes: pdf }],
    });

    expect(parsed.experiences).toHaveLength(1);
    expect(parsed.experiences[0]).toMatchObject({
      organization: "Vertex Labs",
      role_title: "Backend Intern",
      entry_type: "internship",
      period_label: "May 2026 - Jul 2026",
      location_mode: "Bengaluru, India",
    });
    expect(parsed.skills.map((s) => s.name)).toEqual(["Docker", "Prisma ORM"]);
  });

  it("merges LinkedIn data non-destructively without losing verified MEGA certificates", () => {
    const merged = mergeLinkedInRecords({
      existingExperiences: SEED_PORTFOLIO_DATA.experiences,
      existingSkills: SEED_PORTFOLIO_DATA.skills,
      importedExperiences: [
        {
          organization: "Auspify Technologies",
          role_title: "Full Stack Development Intern",
          entry_type: "internship",
          location_mode: "Remote / Online",
          period_label: "October 2026 – November 2026",
          description: "Updated summary from LinkedIn",
          project_reference: null,
        },
        {
          organization: "NextWave Digital",
          role_title: "Junior Full Stack Developer",
          entry_type: "additional_training",
          location_mode: "Chennai",
          period_label: "Dec 2026 – Present",
          description: "Built Next.js apps",
          project_reference: null,
        },
      ],
      importedSkills: [
        { name: "Python", category: "Programming" },
        { name: "Docker", category: "Cloud and Platforms" },
      ],
    });

    const auspify = merged.experiences.find(
      (e) => e.organization === "Auspify Technologies"
    );
    expect(auspify?.certificate_node_id).toBe("rXg1hZxZ");
    expect(auspify?.description).toBe("Updated summary from LinkedIn");
    expect(merged.addedExperiences).toBe(1);
    expect(merged.updatedExperiences).toBe(1);
    expect(merged.addedSkills).toBe(1);
    expect(merged.skippedDuplicateSkills).toBe(1);
  });
});

describe("Contact Mailer (Gmail SMTP & Resend)", () => {
  const envBackup = { ...process.env };

  afterEach(() => {
    process.env = { ...envBackup };
    vi.restoreAllMocks();
  });

  it("reports not_configured cleanly when no email provider env vars exist", async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.GMAIL_USER;
    delete process.env.GMAIL_APP_PASSWORD;

    const status = getContactMailConfigurationStatus("prasanthgokul736@gmail.com");
    expect(status.configured).toBe(false);
    expect(status.providers).toEqual([]);

    const result = await sendContactNotificationEmail({
      sender_name: "Recruiter",
      sender_email: "hr@example.com",
      subject: "Interview",
      message: "Hello from portfolio visitor",
    });
    expect(result).toEqual({
      delivered: false,
      provider: null,
      status: "not_configured",
    });
  });

  it("delivers sanitized email via Resend HTTPS API when RESEND_API_KEY is set", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ id: "email_123" }), { status: 200 })
    );

    const res = await sendContactNotificationEmail(
      {
        sender_name: "Jane\r\nDoe",
        sender_email: "jane@example.com",
        subject: "Role Inquiry\nLine2",
        message: "Hi <script>alert(1)</script>",
      },
      "prasanthgokul736@gmail.com"
    );

    expect(res).toEqual({ delivered: true, provider: "resend", status: "sent" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    const body = JSON.parse(String(init?.body));
    expect(body.to).toEqual(["prasanthgokul736@gmail.com"]);
    expect(body.reply_to).toBe("jane@example.com");
    expect(body.subject).not.toMatch(/[\r\n]/);
    expect(body.html).not.toContain("<script>");
    expect(body.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });

  it("falls back to Gmail SMTP via nodemailer if Resend fails", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.GMAIL_USER = "prasanthgokul736@gmail.com";
    process.env.GMAIL_APP_PASSWORD = "abcd efgh ijkl mnop";

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("upstream error", { status: 500 })
    );

    const sendMailMock = vi.fn().mockResolvedValue({ messageId: "smtp_1" });
    const createTransportSpy = vi
      .spyOn(nodemailer, "createTransport")
      .mockReturnValue({ sendMail: sendMailMock } as never);

    const res = await sendContactNotificationEmail(
      {
        sender_name: "Hiring Lead",
        sender_email: "lead@company.com",
        subject: "Full Stack Role",
        message: "Would like to schedule a call.",
      },
      "prasanthgokul736@gmail.com"
    );

    expect(res).toEqual({ delivered: true, provider: "smtp", status: "sent" });
    expect(createTransportSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: {
          user: "prasanthgokul736@gmail.com",
          pass: "abcdefghijklmnop",
        },
      })
    );
    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        from: {
          name: "Hiring Lead via Portfolio",
          address: "prasanthgokul736@gmail.com",
        },
        to: "prasanthgokul736@gmail.com",
        replyTo: {
          name: "Hiring Lead",
          address: "lead@company.com",
        },
      })
    );
  });
});
