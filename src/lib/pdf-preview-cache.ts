"use client";

const MAX_BLOBS = 30;
const MAX_CONCURRENT_THUMB_RENDERS = 2;
const SESSION_THUMB_PREFIX = "nexus:doc-thumb:v2:";

const thumbnailCache = new Map<string, string>();
const blobCache = new Map<string, Blob>();
const inFlightBlobs = new Map<string, Promise<Blob>>();
const inFlightThumbs = new Map<string, Promise<string>>();

interface QueueTask {
  run: () => void;
}

const renderQueue: QueueTask[] = [];
let activeRenders = 0;

function pumpQueue() {
  while (activeRenders < MAX_CONCURRENT_THUMB_RENDERS && renderQueue.length > 0) {
    const next = renderQueue.shift();
    if (!next) return;
    activeRenders++;
    next.run();
  }
}

function scheduleQueued<T>(work: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    renderQueue.push({
      run: () => {
        work()
          .then(resolve, reject)
          .finally(() => {
            activeRenders = Math.max(0, activeRenders - 1);
            pumpQueue();
          });
      },
    });
    pumpQueue();
  });
}

function cacheBlob(key: string, blob: Blob) {
  if (blobCache.has(key)) {
    blobCache.delete(key);
  } else if (blobCache.size >= MAX_BLOBS) {
    const oldest = blobCache.keys().next().value;
    if (oldest) blobCache.delete(oldest);
  }
  blobCache.set(key, blob);
}

export function getCachedPdfThumbnail(sourceUrl: string): string | null {
  const mem = thumbnailCache.get(sourceUrl);
  if (mem) return mem;

  if (typeof window === "undefined") return null;
  try {
    const persisted = window.sessionStorage.getItem(
      `${SESSION_THUMB_PREFIX}${sourceUrl}`
    );
    if (persisted && persisted.startsWith("data:image/")) {
      thumbnailCache.set(sourceUrl, persisted);
      return persisted;
    }
  } catch {
    // Ignore storage access errors in private browsing modes
  }
  return null;
}

function storePdfThumbnail(sourceUrl: string, dataUrl: string) {
  thumbnailCache.set(sourceUrl, dataUrl);
  if (typeof window === "undefined" || dataUrl.length > 220_000) return;
  try {
    window.sessionStorage.setItem(`${SESSION_THUMB_PREFIX}${sourceUrl}`, dataUrl);
  } catch {
    // Ignore sessionStorage quota limits gracefully
  }
}

export async function getOrFetchDocumentBlob(
  sourceUrl: string,
  signal?: AbortSignal
): Promise<Blob> {
  const cached = blobCache.get(sourceUrl);
  if (cached) return cached;

  let pending = inFlightBlobs.get(sourceUrl);
  if (!pending) {
    pending = fetch(sourceUrl, { credentials: "same-origin" })
      .then(async (res) => {
        if (!res.ok) {
          const msg = await res.text().catch(() => "");
          throw new Error(msg.trim() || `Unable to load preview (${res.status}).`);
        }
        const blob = await res.blob();
        cacheBlob(sourceUrl, blob);
        return blob;
      })
      .finally(() => {
        inFlightBlobs.delete(sourceUrl);
      });
    inFlightBlobs.set(sourceUrl, pending);
  }

  if (!signal) return pending;

  return await new Promise<Blob>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const onAbort = () => reject(new DOMException("Aborted", "AbortError"));
    signal.addEventListener("abort", onAbort, { once: true });
    pending.then(
      (blob) => {
        signal.removeEventListener("abort", onAbort);
        resolve(blob);
      },
      (err) => {
        signal.removeEventListener("abort", onAbort);
        reject(err);
      }
    );
  });
}

async function renderFirstPageDataUrl(sourceUrl: string): Promise<string> {
  const blob = await getOrFetchDocumentBlob(sourceUrl);
  const buffer = await blob.arrayBuffer();

  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/vendor/pdfjs/pdf.worker.min.mjs";

  const task = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    cMapUrl: "/vendor/pdfjs/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/vendor/pdfjs/standard_fonts/",
    iccUrl: "/vendor/pdfjs/iccs/",
    wasmUrl: "/vendor/pdfjs/wasm/",
  });

  try {
    const doc = await task.promise;
    if (doc.numPages < 1) {
      throw new Error("Document contains no renderable pages.");
    }
    const page = await doc.getPage(1);
    const baseViewport = page.getViewport({ scale: 1 });
    const targetWidth = 560;
    const scale = Math.min(
      1.8,
      Math.max(0.55, targetWidth / Math.max(baseViewport.width, 280))
    );
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) {
      throw new Error("Canvas context unavailable.");
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      canvas,
      viewport,
    }).promise;

    const dataUrl = canvas.toDataURL("image/jpeg", 0.84);
    page.cleanup();
    canvas.width = 0;
    canvas.height = 0;

    storePdfThumbnail(sourceUrl, dataUrl);
    return dataUrl;
  } finally {
    await task.destroy().catch(() => {});
  }
}

export function enqueuePdfThumbnail(sourceUrl: string): Promise<string> {
  const cached = getCachedPdfThumbnail(sourceUrl);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightThumbs.get(sourceUrl);
  if (pending) return pending;

  const task = scheduleQueued(() => renderFirstPageDataUrl(sourceUrl)).finally(
    () => {
      inFlightThumbs.delete(sourceUrl);
    }
  );
  inFlightThumbs.set(sourceUrl, task);
  return task;
}
