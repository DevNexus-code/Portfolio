import zlib from "node:zlib";

export type ResumePreviewBlock =
  | { kind: "name"; text: string }
  | { kind: "subtitle"; text: string }
  | { kind: "contact"; text: string }
  | { kind: "section"; text: string }
  | { kind: "entry"; left: string; right: string | null }
  | { kind: "bullet"; label: string | null; text: string }
  | { kind: "paragraph"; text: string };

const MAX_XML_ENTRY_BYTES = 2 * 1024 * 1024;
const ZIP_EOCD_SIG = 0x06054b50;
const ZIP_CD_SIG = 0x02014b50;
const ZIP_LH_SIG = 0x04034b50;

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

export interface ZipTextEntry {
  name: string;
  text: string;
}

/**
 * Extracts matching UTF-8 text entries from a ZIP archive via its Central Directory
 * so streaming local-header data descriptors (bit 3) are always resolved reliably.
 */
export function findZipTextEntries(
  zipBuffer: Buffer,
  predicate: (entryName: string) => boolean,
  maxEntryBytes: number = MAX_XML_ENTRY_BYTES
): ZipTextEntry[] {
  if (zipBuffer.length < 22) return [];

  // Locate End of Central Directory (max comment size is 65535 bytes)
  const searchStart = Math.max(0, zipBuffer.length - 65557);
  let eocdOffset = -1;
  for (let i = zipBuffer.length - 22; i >= searchStart; i--) {
    if (zipBuffer.readUInt32LE(i) === ZIP_EOCD_SIG) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return [];

  const cdEntryCount = zipBuffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);
  if (cdOffset + 4 > zipBuffer.length) return [];

  const results: ZipTextEntry[] = [];
  let cursor = cdOffset;
  for (let i = 0; i < cdEntryCount && cursor + 46 <= zipBuffer.length; i++) {
    if (zipBuffer.readUInt32LE(cursor) !== ZIP_CD_SIG) break;

    const compMethod = zipBuffer.readUInt16LE(cursor + 10);
    const compSize = zipBuffer.readUInt32LE(cursor + 20);
    const uncompSize = zipBuffer.readUInt32LE(cursor + 24);
    const nameLen = zipBuffer.readUInt16LE(cursor + 28);
    const extraLen = zipBuffer.readUInt16LE(cursor + 30);
    const commentLen = zipBuffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cursor + 42);

    const nameStart = cursor + 46;
    const entryName = zipBuffer
      .subarray(nameStart, nameStart + nameLen)
      .toString("utf8");
    cursor = nameStart + nameLen + extraLen + commentLen;

    if (!predicate(entryName)) continue;
    if (uncompSize > maxEntryBytes || compSize > maxEntryBytes) {
      throw new Error("ZIP text entry exceeds safety limit.");
    }
    if (localHeaderOffset + 30 > zipBuffer.length) continue;
    if (zipBuffer.readUInt32LE(localHeaderOffset) !== ZIP_LH_SIG) continue;

    const lhNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const lhExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
    const dataEnd = dataStart + compSize;
    if (dataEnd > zipBuffer.length) continue;

    const compressed = zipBuffer.subarray(dataStart, dataEnd);
    const raw =
      compMethod === 0
        ? compressed
        : compMethod === 8
          ? zlib.inflateRawSync(compressed, { maxOutputLength: maxEntryBytes })
          : null;

    if (raw) {
      results.push({ name: entryName, text: raw.toString("utf8") });
    }
  }

  return results;
}

/**
 * Extracts a single UTF-8 XML entry from a ZIP archive using the Central Directory
 * so streaming local-header data descriptors (bit 3) are always resolved reliably.
 */
export function extractZipTextEntry(
  zipBuffer: Buffer,
  targetEntryPath: string
): string | null {
  const matches = findZipTextEntries(
    zipBuffer,
    (entryName) => entryName === targetEntryPath
  );
  return matches[0]?.text ?? null;
}

function isSectionHeading(text: string): boolean {
  if (text.length < 3 || text.length > 60) return false;
  return /^[A-Z0-9\s/&,-]+$/.test(text) && /[A-Z]{3,}/.test(text);
}

/**
 * Parses `word/document.xml` from a `.docx` buffer into clean structured resume blocks.
 */
export function parseDocxResumeBlocks(docxBuffer: Buffer): ResumePreviewBlock[] {
  const documentXml = extractZipTextEntry(docxBuffer, "word/document.xml");
  if (!documentXml) return [];

  const paragraphs = [...documentXml.matchAll(/<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g)];
  const blocks: ResumePreviewBlock[] = [];
  let seenFirstHeading = false;
  let headerLineIdx = 0;

  for (const match of paragraphs) {
    const inner = match[1];
    const isBullet = /<w:numPr\b/.test(inner);

    // Extract text runs and tabs in document order so right-aligned dates stay separated
    const tokens = [
      ...inner.matchAll(/(<w:tab\b[^>]*\/>|<w:t\b[^>]*>[\s\S]*?<\/w:t>)/g),
    ];
    let combined = "";
    for (const token of tokens) {
      const chunk = token[1];
      if (chunk.startsWith("<w:tab")) {
        combined += "\t";
      } else {
        const innerText = chunk.replace(/^<w:t\b[^>]*>/, "").replace(/<\/w:t>$/, "");
        combined += decodeXmlEntities(innerText);
      }
    }

    const cleaned = combined.replace(/[ \u00A0]+/g, " ").trim();
    if (!cleaned) continue;

    if (!seenFirstHeading && isSectionHeading(cleaned) && headerLineIdx > 0) {
      seenFirstHeading = true;
    }

    if (!seenFirstHeading) {
      if (headerLineIdx === 0) {
        blocks.push({ kind: "name", text: cleaned });
      } else if (headerLineIdx === 1) {
        blocks.push({ kind: "subtitle", text: cleaned });
      } else {
        blocks.push({ kind: "contact", text: cleaned });
      }
      headerLineIdx++;
      continue;
    }

    if (isSectionHeading(cleaned) && !isBullet) {
      blocks.push({ kind: "section", text: cleaned });
      continue;
    }

    if (isBullet) {
      const colonIdx = cleaned.indexOf(":");
      const prefix = colonIdx > 1 && colonIdx < 36 ? cleaned.slice(0, colonIdx).trim() : "";
      if (prefix && !/^https?$/i.test(prefix)) {
        blocks.push({
          kind: "bullet",
          label: prefix,
          text: cleaned.slice(colonIdx + 1).trim(),
        });
      } else {
        blocks.push({ kind: "bullet", label: null, text: cleaned });
      }
      continue;
    }

    if (cleaned.includes("\t")) {
      const [leftPart, ...rightParts] = cleaned.split("\t");
      const left = leftPart.trim();
      const right = rightParts.join(" ").trim() || null;
      blocks.push({ kind: "entry", left, right });
      continue;
    }

    if (cleaned.includes("  |  ") || cleaned.includes(" | ")) {
      const [leftPart, ...rest] = cleaned.split(/\s*\|\s*/);
      blocks.push({
        kind: "entry",
        left: leftPart.trim(),
        right: rest.join(" | ").trim() || null,
      });
      continue;
    }

    blocks.push({ kind: "paragraph", text: cleaned });
  }

  return blocks;
}
