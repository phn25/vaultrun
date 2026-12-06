import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { get, put } from "@vercel/blob";

// The only place that knows WHERE receipt files are kept.
// On Vercel: the private Blob store (Vercel adds BLOB_STORE_ID when the store is connected).
// On my PC and in GitHub Actions: a .receipts folder next to the code (gitignored).
// Sprint 10 (AWS): swap the Blob lines for S3 here; nothing else changes.
const useBlob = Boolean(process.env.BLOB_STORE_ID);
const localFolder = path.join(process.cwd(), ".receipts");

// File types we accept (the AI can read all of these in Session 2), with their file ending
export const receiptTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};
export const maxReceiptBytes = 4 * 1024 * 1024; // 4 MB (Vercel refuses uploads over 4.5 MB)

// Keeps the file and returns its "locker number", like "receipts/1f0c….jpg".
// A random name: two receipts called IMG_0001.jpg never clash, and nobody can guess one.
export async function saveReceipt(file: File): Promise<string> {
  const pathname = `receipts/${randomUUID()}.${receiptTypes[file.type]}`;

  if (useBlob) {
    await put(pathname, file, { access: "private", contentType: file.type });
  } else {
    const fullPath = path.join(localFolder, pathname);
    await mkdir(path.dirname(fullPath), { recursive: true });
    await writeFile(fullPath, Buffer.from(await file.arrayBuffer()));
  }
  return pathname;
}

// Gets a kept file back: its bytes and its type. null = not found
export async function readReceipt(pathname: string): Promise<{ body: BodyInit; contentType: string } | null> {
  const ending = pathname.split(".").pop() ?? "";
  const contentType = Object.keys(receiptTypes).find((type) => receiptTypes[type] === ending);
  if (!contentType) return null;

  if (useBlob) {
    const result = await get(pathname, { access: "private" });
    if (result?.statusCode !== 200) return null;
    return { body: result.stream, contentType };
  }

  try {
    const bytes = await readFile(path.join(localFolder, pathname));
    return { body: new Uint8Array(bytes), contentType };
  } catch {
    return null; // no such file in the folder
  }
}
