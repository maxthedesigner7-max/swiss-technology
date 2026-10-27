import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getActiveSession } from "@/lib/auth";
import { uploadUrlPrefix, uploadsRoot } from "@/lib/uploads";

const MAX_BYTES = 10 * 1024 * 1024;

// The extension is derived from the MIME type, never from the uploaded file name.
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

export async function POST(request: Request) {
  const session = await getActiveSession();
  if (!session) {
    return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  }
  // Uploads only come from the product editor.
  if (!session.permissions.includes("products")) {
    return NextResponse.json({ error: "Your account can't edit products." }, { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload request." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file received." }, { status: 400 });
  }

  const extension = ALLOWED_TYPES[file.type];
  if (!extension) {
    return NextResponse.json(
      { error: `"${file.name}" is not a JPG, PNG, WebP, AVIF or GIF image.` },
      { status: 415 },
    );
  }
  if (file.size === 0) {
    return NextResponse.json({ error: `"${file.name}" is empty.` }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: `"${file.name}" is larger than 10 MB.` }, { status: 413 });
  }

  const directory = path.join(uploadsRoot(), "products");
  await mkdir(directory, { recursive: true });

  const fileName = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${extension}`;
  await writeFile(path.join(directory, fileName), Buffer.from(await file.arrayBuffer()));

  return NextResponse.json({
    url: `${uploadUrlPrefix()}/products/${fileName}`,
    name: file.name,
    size: file.size,
  });
}
