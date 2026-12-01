export type MegaAssetGroup = "certificate" | "internship" | "resume";

export interface ApprovedMegaAssetEntry {
  nodeId: string;
  fileName: string;
  mimeType: string;
  previewKind: "image" | "pdf" | "none";
  group: MegaAssetGroup;
  folderHint: string;
  title: string;
}

export const MEGA_RESUME_ASSET: ApprovedMegaAssetEntry = {
  nodeId: process.env.MEGA_RESUME_NODE_ID?.trim() || "DHohURgB",
  fileName:
    process.env.MEGA_RESUME_FILENAME?.trim() || "GOKUL_PRASANTH_S_Resume.docx",
  mimeType:
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  previewKind: "none",
  group: "resume",
  folderHint: "",
  title: "GOKULPRASANTH S — Resume",
};

/**
 * Explicit allowlist of verified public/career MEGA Cloud node IDs mapped to
 * Certificates, Internships, and Resume. Private folders (e.g. "My Details",
 * personal photos, backups) are intentionally excluded and rejected server-side.
 */
export const APPROVED_MEGA_CAREER_ASSETS: ApprovedMegaAssetEntry[] = [
  // Resume
  MEGA_RESUME_ASSET,

  // Infosys Springboard (Infosys Certificate & NM Certification)
  {
    nodeId: "nWhTQBTa",
    fileName: "Basics of Python.jpg",
    mimeType: "image/jpeg",
    previewKind: "image",
    group: "certificate",
    folderHint: "Infosys Certificate",
    title: "Basics of Python",
  },
  {
    nodeId: "3Ox3GJJQ",
    fileName: "Object Oriented Programming using Python.jpg",
    mimeType: "image/jpeg",
    previewKind: "image",
    group: "certificate",
    folderHint: "Infosys Certificate",
    title: "Object-Oriented Programming using Python",
  },
  {
    nodeId: "bH53TJwD",
    fileName: "Introduction to Data Science.jpg",
    mimeType: "image/jpeg",
    previewKind: "image",
    group: "certificate",
    folderHint: "Infosys Certificate",
    title: "Introduction to Data Science",
  },
  {
    nodeId: "zWohBBgS",
    fileName: "Introduction to Agile methodology.jpg",
    mimeType: "image/jpeg",
    previewKind: "image",
    group: "certificate",
    folderHint: "Infosys Certificate",
    title: "Introduction to Agile Methodology",
  },
  {
    nodeId: "eToTSJSb",
    fileName: "NM_Certificate (2).pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "NM Certification",
    title: "Foundation of Coding with Python",
  },
  {
    nodeId: "6SpVXTwQ",
    fileName: "NM_Certificate (3).pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "NM Certification",
    title: "Advanced Data Science with Python",
  },

  // Oracle & Naan Mudhalvan
  {
    nodeId: "zHZ11Ria",
    fileName: "Oracle Cloud Infrastructure 2025 Certified AI Foundations Associate.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "Oreacl",
    title: "Oracle Cloud Infrastructure 2025 Certified AI Foundations Associate",
  },
  {
    nodeId: "vSxFiDyT",
    fileName: "NM_Certificate (4).pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "NM Certification",
    title: "Oracle Database Foundation",
  },
  {
    nodeId: "uThRGTLa",
    fileName: "NM_Certificate (1).pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "NM Certification",
    title: "English Language Communication — Cambridge",
  },

  // Besant Technologies & EDU Tantr course certificate
  {
    nodeId: "2LoVHZaQ",
    fileName: "besant technologies SQL.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "besant technologies",
    title: "Sql Training",
  },
  {
    nodeId: "7OwX3ZKY",
    fileName: "COURSE COMPLETION CERTIFICATE Edu Tantr!.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "EDU INTREN",
    title: "Full Stack Web Development Course Completion",
  },

  // MongoDB University (12 verified certificates in MEGA Mongo DB Certificate folder)
  {
    nodeId: "2fBRnJRT",
    fileName: "Introduction to MongoDB for Students.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "Mongo DB Certificate",
    title: "Introduction to MongoDB for Students",
  },
  {
    nodeId: "DXZBjB5R",
    fileName: "Connecting to a MongoDB Database.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "Mongo DB Certificate",
    title: "Connecting to a MongoDB Database",
  },
  {
    nodeId: "aGRXTLZL",
    fileName: "MongoDB and the Document Model.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "Mongo DB Certificate",
    title: "MongoDB and the Document Model",
  },
  {
    nodeId: "fGJB1LoQ",
    fileName: "Getting Started with MongoDB Atlas.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "Mongo DB Certificate",
    title: "Getting Started with MongoDB Atlas",
  },
  {
    nodeId: "HeZxDLDR",
    fileName: "MongoDB CRUD Operations - Insert and Find Documents.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "Mongo DB Certificate",
    title: "MongoDB CRUD Operations: Insert and Find Documents",
  },
  {
    nodeId: "SeQlTDwL",
    fileName: "MongoDB CRUD Operations - Replace and Delete Documents.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "Mongo DB Certificate",
    title: "MongoDB CRUD Operations: Replace and Delete Documents",
  },
  {
    nodeId: "mWZRGZRR",
    fileName: "MongoDB CRUD Operations - Modifying Query Results.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "Mongo DB Certificate",
    title: "MongoDB CRUD Operations: Modifying Query Results",
  },
  {
    nodeId: "OOZhDZxJ",
    fileName: "MongoDB Aggregation.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "Mongo DB Certificate",
    title: "MongoDB Aggregation",
  },
  {
    nodeId: "vbJnQBZB",
    fileName: "MongoDB Indexes.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "Mongo DB Certificate",
    title: "MongoDB Indexes",
  },
  {
    nodeId: "SCInCbSR",
    fileName: "MongoDB Atlas Search.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "Mongo DB Certificate",
    title: "MongoDB Atlas Search",
  },
  {
    nodeId: "eSYDAZyS",
    fileName: "MongoDB Data Modeling Intro.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "Mongo DB Certificate",
    title: "MongoDB Data Modeling Intro",
  },
  {
    nodeId: "iWYX2BLR",
    fileName: "MongoDB Transactions.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "Mongo DB Certificate",
    title: "MongoDB Transactions",
  },

  // Other Certifications
  {
    nodeId: "XXhjBTSQ",
    fileName: "HubSpot Digital Marketing Certification.png",
    mimeType: "image/png",
    previewKind: "image",
    group: "certificate",
    folderHint: "Other Certifications",
    title: "Digital Marketing Certified",
  },
  {
    nodeId: "HPIWHJoC",
    fileName: "Watershed Development Course.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "Other Certifications",
    title: "Watershed Development Course — Watershed Yatra",
  },
  {
    nodeId: "efxRkDCD",
    fileName: "MY Bharat.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "certificate",
    folderHint: "Other Certifications",
    title: "MY Bharat — Certificate of Recognition",
  },
  {
    nodeId: "ybxRVRAI",
    fileName: "ntegrity Pledge.jpg",
    mimeType: "image/jpeg",
    previewKind: "image",
    group: "certificate",
    folderHint: "Other Certifications",
    title: "Integrity Pledge",
  },

  // Internships (Certificates & Supporting Documents)
  {
    nodeId: "rXg1hZxZ",
    fileName: "Auspify Technologies.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "internship",
    folderHint: "Internship Certifications",
    title: "Auspify Technologies — Internship Completion Certificate",
  },
  {
    nodeId: "fehFjDib",
    fileName: "Unified Mentor Pvt. Ltd.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "internship",
    folderHint: "Internship Certifications",
    title: "Unified Mentor Pvt. Ltd. — Certificate of Internship",
  },
  {
    nodeId: "XLoBkRSD",
    fileName: "INTERNSHIP CERTIFICATE Edu Tantr!.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "internship",
    folderHint: "Internship Certifications",
    title: "EDU TANTR — Internship Certificate",
  },
  {
    nodeId: "bPgxkRpa",
    fileName: "GOKULPRASANTH S .pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "internship",
    folderHint: "EDU INTREN",
    title: "EDU TANTR — Internship Offer Letter",
  },
  {
    nodeId: "HGpBXZCK",
    fileName: "GOKULPRASANTH.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "internship",
    folderHint: "EDU INTREN",
    title: "EDU TANTR — Internship Performance Letter",
  },
  {
    nodeId: "zPoRSJxZ",
    fileName: "Edu Tantr! Report.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "internship",
    folderHint: "EDU INTREN",
    title: "EDU TANTR — Internship Report",
  },
  {
    nodeId: "HbgnyBjK",
    fileName: "PLC Programming internship.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "internship",
    folderHint: "Internship Certifications",
    title: "Wartens Ltd / EDWartens — Completion Certificate (PLC)",
  },
  {
    nodeId: "POgH3ZYC",
    fileName: "WL-INT-AGR-2026-00934.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "internship",
    folderHint: "PLC Programming internship",
    title: "Wartens Ltd — Learning Agreement (WL/INT/AGR/2026/00934)",
  },
  {
    nodeId: "rOhD3Rpa",
    fileName: "WL-INT-ATT-2026-00312.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "internship",
    folderHint: "PLC Programming internship",
    title: "Wartens Ltd — Internship Attendance Report",
  },
  {
    nodeId: "LehnlJKD",
    fileName: "WL-INT-LOG-2026-00312.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "internship",
    folderHint: "PLC Programming internship",
    title: "Wartens Ltd — Internship Logbook (Daily Diary)",
  },
  {
    nodeId: "bPhVHDrY",
    fileName: "WL-INT-SKL-2026-00208.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "internship",
    folderHint: "PLC Programming internship",
    title: "Wartens Ltd — Skills Transcript",
  },
  {
    nodeId: "nPpBnbqJ",
    fileName: "WL-INT-IDC-2026-00848.pdf",
    mimeType: "application/pdf",
    previewKind: "pdf",
    group: "internship",
    folderHint: "PLC Programming internship",
    title: "Wartens Ltd — Intern ID Card (PDF)",
  },
  {
    nodeId: "afpllLha",
    fileName: "wartens-id-card-WL-INT-2026-01072.png",
    mimeType: "image/png",
    previewKind: "image",
    group: "internship",
    folderHint: "PLC Programming internship",
    title: "Wartens Ltd — Virtual Intern Badge (PNG)",
  },
];

const CAREER_ASSET_BY_NODE_ID = new Map(
  APPROVED_MEGA_CAREER_ASSETS.map((entry) => [entry.nodeId, entry])
);

export function getApprovedMegaCareerAsset(
  nodeId: string
): ApprovedMegaAssetEntry | null {
  return CAREER_ASSET_BY_NODE_ID.get(nodeId) ?? null;
}

export function buildMegaAssetPreviewUrl(nodeId: string): string {
  return `/api/mega-asset?nodeId=${encodeURIComponent(nodeId)}&mode=preview`;
}

export function buildMegaAssetDownloadUrl(nodeId: string): string {
  return `/api/mega-asset?nodeId=${encodeURIComponent(nodeId)}&mode=download`;
}
