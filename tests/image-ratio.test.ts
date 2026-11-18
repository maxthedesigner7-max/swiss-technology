import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { heroPhotoFit } from "@/lib/hero-photo-fit";
import { imageRatio, imageSize } from "@/lib/image-ratio";

/* The smallest file each format needs for its size to be readable. */

function png(width: number, height: number): Buffer {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write("IHDR", 12, "latin1");
  b.writeUInt32BE(width, 16);
  b.writeUInt32BE(height, 20);
  return b;
}

function gif(width: number, height: number): Buffer {
  const b = Buffer.alloc(13);
  b.write("GIF89a", 0, "latin1");
  b.writeUInt16LE(width, 6);
  b.writeUInt16LE(height, 8);
  return b;
}

/** A JPEG header: a JFIF segment, optionally an EXIF orientation, a table segment, then the frame header. */
function jpeg(width: number, height: number, orientation?: number): Buffer {
  const parts: Buffer[] = [Buffer.from([0xff, 0xd8])];
  parts.push(Buffer.from([0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00]));
  if (orientation) {
    const tiff = Buffer.alloc(8 + 2 + 12 + 4);
    tiff.write("MM", 0, "latin1");
    tiff.writeUInt16BE(42, 2);
    tiff.writeUInt32BE(8, 4);
    tiff.writeUInt16BE(1, 8); // one entry
    tiff.writeUInt16BE(0x0112, 10); // orientation
    tiff.writeUInt16BE(3, 12);
    tiff.writeUInt32BE(1, 14);
    tiff.writeUInt16BE(orientation, 18);
    const body = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), tiff]);
    const head = Buffer.from([0xff, 0xe1, 0, 0]);
    head.writeUInt16BE(body.length + 2, 2);
    parts.push(head, body);
  }
  parts.push(Buffer.from([0xff, 0xc4, 0x00, 0x04, 0x00, 0x00])); // a Huffman table: not a frame header
  const frame = Buffer.alloc(19);
  frame[0] = 0xff;
  frame[1] = 0xc0;
  frame.writeUInt16BE(17, 2);
  frame[4] = 8;
  frame.writeUInt16BE(height, 5);
  frame.writeUInt16BE(width, 7);
  frame[9] = 3;
  parts.push(frame);
  return Buffer.concat(parts);
}

function webp(kind: "VP8X" | "VP8L" | "VP8 ", width: number, height: number): Buffer {
  const b = Buffer.alloc(30);
  b.write("RIFF", 0, "latin1");
  b.writeUInt32LE(22, 4);
  b.write("WEBP", 8, "latin1");
  b.write(kind, 12, "latin1");
  if (kind === "VP8X") {
    b.writeUIntLE(width - 1, 24, 3);
    b.writeUIntLE(height - 1, 27, 3);
  } else if (kind === "VP8L") {
    b[20] = 0x2f;
    b.writeUInt32LE(((width - 1) | ((height - 1) << 14)) >>> 0, 21);
  } else {
    b.writeUInt16LE(width, 26);
    b.writeUInt16LE(height, 28);
  }
  return b;
}

describe("imageSize", () => {
  it("reads PNG, GIF and the three kinds of WebP", () => {
    expect(imageSize(png(800, 1000))).toEqual({ width: 800, height: 1000 });
    expect(imageSize(gif(640, 480))).toEqual({ width: 640, height: 480 });
    expect(imageSize(webp("VP8X", 1200, 630))).toEqual({ width: 1200, height: 630 });
    expect(imageSize(webp("VP8L", 1200, 630))).toEqual({ width: 1200, height: 630 });
    expect(imageSize(webp("VP8 ", 1200, 630))).toEqual({ width: 1200, height: 630 });
  });

  it("reads a JPEG past its other segments, and does not mistake a table for the frame", () => {
    expect(imageSize(jpeg(800, 533))).toEqual({ width: 800, height: 533 });
  });

  it("turns a JPEG on its side for EXIF orientations 5 to 8, as browsers and the image optimizer do", () => {
    expect(imageSize(jpeg(4000, 3000, 1))).toEqual({ width: 4000, height: 3000 });
    expect(imageSize(jpeg(4000, 3000, 3))).toEqual({ width: 4000, height: 3000 });
    expect(imageSize(jpeg(4000, 3000, 6))).toEqual({ width: 3000, height: 4000 });
    expect(imageSize(jpeg(4000, 3000, 8))).toEqual({ width: 3000, height: 4000 });
  });

  it("gives null for anything it can't read, without throwing", () => {
    expect(imageSize(Buffer.alloc(0))).toBeNull();
    expect(imageSize(Buffer.from("hello, this is not a picture"))).toBeNull();
    expect(imageSize(jpeg(800, 533).subarray(0, 12))).toBeNull(); // cut off before the frame header
    expect(imageSize(png(10, 10).subarray(0, 20))).toBeNull();
    expect(imageSize(webp("VP8X", 10, 10).subarray(0, 20))).toBeNull();
  });
});

describe("imageRatio", () => {
  const root = mkdtempSync(path.join(tmpdir(), "swt-ratio-"));
  const outside = path.join(tmpdir(), `swt-ratio-secret-${process.pid}.png`);
  const before = process.env.UPLOAD_DIR;

  beforeAll(() => {
    process.env.UPLOAD_DIR = root;
    mkdirSync(path.join(root, "products"));
    writeFileSync(path.join(root, "products", "tall.png"), png(800, 1000));
    writeFileSync(path.join(root, "products", "wide.jpg"), jpeg(800, 533));
    writeFileSync(path.join(root, "products", "turned.jpg"), jpeg(4000, 3000, 6));
    writeFileSync(path.join(root, "products", "broken.jpg"), Buffer.from("not a picture"));
    writeFileSync(outside, png(100, 100)); // a real picture just outside the uploads folder
  });

  afterAll(() => {
    if (before === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = before;
    rmSync(root, { recursive: true, force: true });
    rmSync(outside, { force: true });
  });

  it("reads admin uploads (/media/…)", async () => {
    expect(await imageRatio("/media/products/tall.png")).toBe(0.8);
    expect(await imageRatio("/media/products/wide.jpg")).toBe(1.501);
    expect(await imageRatio("/media/products/turned.jpg")).toBe(0.75);
  });

  it("ignores a query string", async () => {
    expect(await imageRatio("/media/products/tall.png?v=2")).toBe(0.8);
  });

  it("reads catalogue photos in public/ (real files)", async () => {
    expect(await imageRatio("/products/iphone-15-pro-max-256gb/1.jpg")).toBeCloseTo(0.8, 2);
    expect(await imageRatio("/products/macbook-pro-16-m3-pro-512gb/1.jpg")).toBeCloseTo(1.5, 1);
  });

  it("has no shape for another site's photo, a missing file or a damaged one", async () => {
    expect(await imageRatio("https://example.com/a.jpg")).toBeNull();
    expect(await imageRatio("//cdn.example.com/a.jpg")).toBeNull();
    expect(await imageRatio("/media/products/missing.jpg")).toBeNull();
    expect(await imageRatio("/media/products/broken.jpg")).toBeNull();
    expect(await imageRatio("/media/products")).toBeNull(); // a folder
  });

  it("never reads outside the uploads and public folders", async () => {
    const name = path.basename(outside);
    expect(await imageRatio(`/media/../${name}`)).toBeNull();
    expect(await imageRatio(`/media/%2e%2e/${name}`)).toBeNull();
    expect(await imageRatio(`/media/products/../../${name}`)).toBeNull();
    expect(await imageRatio("/../package.json")).toBeNull();
  });

  it("notices when a file is replaced", async () => {
    const file = path.join(root, "products", "swap.png");
    writeFileSync(file, png(800, 1000));
    expect(await imageRatio("/media/products/swap.png")).toBe(0.8);
    writeFileSync(file, png(1000, 500));
    const later = new Date(Date.now() + 5000);
    utimesSync(file, later, later);
    expect(await imageRatio("/media/products/swap.png")).toBe(2);
  });
});

describe("heroPhotoFit", () => {
  it("fills the box with landscape photos, and shows everything else whole", () => {
    expect(heroPhotoFit(1.5)).toBe("object-cover");
    expect(heroPhotoFit(1.78)).toBe("object-cover");
    expect(heroPhotoFit(2)).toBe("object-cover");
    expect(heroPhotoFit(0.8)).toBe("object-contain");
    expect(heroPhotoFit(1)).toBe("object-contain");
    expect(heroPhotoFit(1.19)).toBe("object-contain");
    expect(heroPhotoFit(2.01)).toBe("object-contain");
  });

  it("lets in-between shapes fill the box from the small-tablet width up, but not on phones", () => {
    expect(heroPhotoFit(1.2)).toBe("object-contain sm:object-cover");
    expect(heroPhotoFit(1.33)).toBe("object-contain sm:object-cover");
    expect(heroPhotoFit(1.449)).toBe("object-contain sm:object-cover");
    expect(heroPhotoFit(1.45)).toBe("object-cover");
  });

  it("shows the whole photo when its shape isn't known", () => {
    expect(heroPhotoFit(null)).toBe("object-contain");
    expect(heroPhotoFit(undefined)).toBe("object-contain");
    expect(heroPhotoFit(Number.NaN)).toBe("object-contain");
  });
});
