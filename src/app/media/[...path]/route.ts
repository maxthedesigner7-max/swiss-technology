import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { usesExternalUploads, uploadsRoot } from "@/lib/uploads";

export const dynamic = "force-dynamic";

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
};

/**
 * Serves files from `UPLOAD_DIR` when the uploads live outside `public/`.
 * Without `UPLOAD_DIR` the static files under `public/uploads` are used and
 * this route stays disabled.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  if (!usesExternalUploads()) {
    return new Response("Not found", { status: 404 });
  }

  const { path: segments } = await params;
  const root = path.resolve(uploadsRoot());
  const resolved = path.resolve(root, segments.join("/"));
  const relative = path.relative(root, resolved);

  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    return new Response("Not found", { status: 404 });
  }

  const contentType = CONTENT_TYPES[path.extname(resolved).toLowerCase()];
  if (!contentType) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const info = await stat(resolved);
    if (!info.isFile()) return new Response("Not found", { status: 404 });

    const file = await readFile(resolved);
    return new Response(new Uint8Array(file), {
      headers: {
        "content-type": contentType,
        "content-length": String(info.size),
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
