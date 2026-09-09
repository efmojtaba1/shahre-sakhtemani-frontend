import fs from "fs/promises";
import path from "path";
import { put, del, get } from "@vercel/blob";
import type { ImageCategory } from "@/config/upload";
import { isRemoteBlobImageUrl } from "@/lib/upload/blob-url";
import { publicImageUrlToFilePath } from "@/lib/upload/resolve-stored-image";

export { isPrivateBlobImageUrl, isRemoteBlobImageUrl } from "@/lib/upload/blob-url";

export class BlobStorageNotConfiguredError extends Error {
  constructor() {
    super("BLOB_READ_WRITE_TOKEN is required on Vercel");
    this.name = "BlobStorageNotConfiguredError";
  }
}

function blobToken(): string | undefined {
  return process.env.BLOB_READ_WRITE_TOKEN?.trim() || undefined;
}

export function isVercelRuntime(): boolean {
  return process.env.VERCEL === "1";
}

export function isBlobStorageEnabled(): boolean {
  return Boolean(blobToken());
}

function contentTypeForFilename(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  const map: Record<string, string> = {
    ".avif": "image/avif",
    ".webp": "image/webp",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
  };
  return map[ext] ?? "application/octet-stream";
}

function requireBlobToken(): string {
  const token = blobToken();
  if (token) return token;
  throw new BlobStorageNotConfiguredError();
}

async function putToBlobStore(
  pathname: string,
  buffer: Buffer,
  contentType: string
) {
  const token = requireBlobToken();
  const base = {
    contentType,
    addRandomSuffix: false,
    token,
  } as const;

  try {
    return await put(pathname, buffer, { ...base, access: "public" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (
      message.includes("private store") ||
      message.includes("private access")
    ) {
      return await put(pathname, buffer, { ...base, access: "private" });
    }
    throw error;
  }
}

/**
 * ذخیره تصویر — روی Vercel: Blob؛ لوکال: public/images
 */
export async function saveProcessedImage(input: {
  buffer: Buffer;
  category: ImageCategory;
  filename: string;
}): Promise<{ url: string; path: string; storage: "vercel-blob" | "local-fs" }> {
  const { buffer, category, filename } = input;

  if (isVercelRuntime() || isBlobStorageEnabled()) {
    const blob = await putToBlobStore(
      `${category}/${filename}`,
      buffer,
      contentTypeForFilename(filename)
    );
    return { url: blob.url, path: blob.url, storage: "vercel-blob" };
  }

  const uploadDir = path.join(process.cwd(), "public", "images", category);
  await fs.mkdir(uploadDir, { recursive: true });
  const filePath = path.join(uploadDir, filename);
  await fs.writeFile(filePath, buffer);

  const publicPath = `/images/${category}/${filename}`;
  return { url: publicPath, path: publicPath, storage: "local-fs" };
}

/** استریم تصویر Blob خصوصی برای پروکسی API */
export async function fetchPrivateBlobImage(url: string) {
  const token = requireBlobToken();
  return get(url, { access: "private", token });
}

/** حذف تصویر از Blob یا دیسک لوکال */
export async function deleteStoredImage(url: string): Promise<void> {
  if (isRemoteBlobImageUrl(url)) {
    const token = blobToken();
    await del(url, token ? { token } : undefined);
    return;
  }

  const filePath = publicImageUrlToFilePath(url);
  if (!filePath) {
    throw new Error("invalid_image_path");
  }

  await fs.unlink(filePath);
}
