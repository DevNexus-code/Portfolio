import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { verifyAdminApiRequest } from "@/lib/auth/admin";
import { saveLocalUploadedMedia } from "@/lib/local-portfolio-store";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_RESUME_MIME_TYPES,
  MAX_UPLOAD_SIZE_BYTES,
  sanitizeUploadFilename,
  validateUploadMagicBytes,
  type UploadKind,
} from "@/lib/validation";

const VALID_KINDS = new Set<UploadKind>([
  "portrait",
  "project",
  "certificate",
  "resume",
  "og",
]);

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
      { error: "Invalid multipart form data." },
      { status: 400 }
    );
  }

  const kindRaw = String(formData.get("kind") || "").trim() as UploadKind;
  if (!VALID_KINDS.has(kindRaw)) {
    return NextResponse.json(
      { error: "Unsupported upload category." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "No file provided for upload." },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_SIZE_BYTES) {
    return NextResponse.json(
      { error: "File must be between 1 byte and 5 MB." },
      { status: 400 }
    );
  }

  const allowedTypes =
    kindRaw === "resume" ? ALLOWED_RESUME_MIME_TYPES : ALLOWED_IMAGE_MIME_TYPES;

  if (!allowedTypes.has(file.type)) {
    return NextResponse.json(
      {
        error:
          kindRaw === "resume"
            ? "Resume uploads must be PDF files (application/pdf)."
            : "Images must be PNG, JPEG, WebP, or AVIF.",
      },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const magic = validateUploadMagicBytes(bytes, file.type);
  if (!magic.valid) {
    return NextResponse.json(
      { error: magic.reason || "Invalid file contents." },
      { status: 400 }
    );
  }

  const cleanName = sanitizeUploadFilename(file.name);
  const objectPath = `${kindRaw}/${Date.now()}-${randomUUID().slice(0, 8)}-${cleanName}`;

  if (!auth.supabase) {
    try {
      const publicUrl = await saveLocalUploadedMedia(objectPath, bytes);
      return NextResponse.json(
        {
          ok: true,
          url: publicUrl,
          path: objectPath,
          filename: file.name,
        },
        { status: 201 }
      );
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error
              ? err.message
              : "Unable to persist uploaded asset in workspace storage.",
        },
        { status: 500 }
      );
    }
  }

  const { error: uploadError } = await auth.supabase.storage
    .from("portfolio-media")
    .upload(objectPath, bytes, {
      contentType: file.type,
      upsert: false,
      cacheControl: "3600",
    });

  if (uploadError) {
    return NextResponse.json(
      { error: `Storage upload failed: ${uploadError.message}` },
      { status: 500 }
    );
  }

  const {
    data: { publicUrl },
  } = auth.supabase.storage.from("portfolio-media").getPublicUrl(objectPath);

  return NextResponse.json(
    {
      ok: true,
      url: publicUrl,
      path: objectPath,
      filename: file.name,
    },
    { status: 201 }
  );
}
