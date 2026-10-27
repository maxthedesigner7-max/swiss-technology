import "server-only";

import path from "node:path";

/**
 * Where admin-uploaded product photos live.
 *
 * By default they are written to `public/uploads` and served as static files.
 * Set `UPLOAD_DIR` to keep them outside the project folder (recommended when
 * the project lives in a synced directory such as OneDrive, or when the app
 * runs in a container) — the files are then served by `/media/[...path]`.
 */
export function uploadsRoot(): string {
  const configured = process.env.UPLOAD_DIR?.trim();
  if (configured) return path.resolve(configured);
  return path.join(process.cwd(), "public", "uploads");
}

export function usesExternalUploads(): boolean {
  return Boolean(process.env.UPLOAD_DIR?.trim());
}

/** URL prefix stored in the database for a newly uploaded file. */
export function uploadUrlPrefix(): string {
  return usesExternalUploads() ? "/media" : "/uploads";
}
