import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { env } from "../config/env.js";
import { AppError } from "../utils/errors.js";

const PDF_MAGIC = Buffer.from("%PDF-");
export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface StorageAdapter {
  save(buffer: Buffer, userId: string): Promise<string>;
  read(storageKey: string): Promise<Buffer>;
  delete(storageKey: string): Promise<void>;
}

/**
 * Validates that an uploaded buffer is genuinely a PDF file (checks magic bytes)
 * and enforces the maximum size limit.
 */
export function validatePdfBuffer(buffer: Buffer, mimeType: string, originalName: string): void {
  if (buffer.length === 0) {
    throw new AppError("Uploaded file is empty.", 400, "EMPTY_FILE");
  }
  if (buffer.length > MAX_RESUME_SIZE_BYTES) {
    throw new AppError("Resume exceeds the 5 MB file size limit.", 400, "FILE_TOO_LARGE");
  }
  const hasPdfExt = originalName.toLowerCase().endsWith(".pdf");
  const isPdfMime = mimeType === "application/pdf";
  const hasPdfMagic =
    buffer.length >= PDF_MAGIC.length &&
    buffer.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC);

  if (!hasPdfExt || !isPdfMime || !hasPdfMagic) {
    throw new AppError(
      "Only valid PDF files are accepted. Please upload a real .pdf document.",
      400,
      "INVALID_FILE_TYPE"
    );
  }
}

class LocalPrivateStorageAdapter implements StorageAdapter {
  private readonly baseDir: string;

  constructor(dir: string) {
    this.baseDir = path.resolve(process.cwd(), dir);
  }

  private resolveSafePath(storageKey: string): string {
    // Reject any path traversal attempts strictly
    if (
      storageKey.includes("..") ||
      storageKey.includes("\\") ||
      path.isAbsolute(storageKey)
    ) {
      throw new AppError("Invalid storage key.", 400, "INVALID_STORAGE_KEY");
    }
    const resolved = path.resolve(this.baseDir, storageKey);
    if (!resolved.startsWith(this.baseDir + path.sep)) {
      throw new AppError("Invalid storage path.", 400, "INVALID_STORAGE_KEY");
    }
    return resolved;
  }

  async save(buffer: Buffer, userId: string): Promise<string> {
    const safeUserDir = userId.replace(/[^a-zA-Z0-9-]/g, "");
    const filename = `${crypto.randomUUID()}.pdf`;
    const storageKey = `${safeUserDir}/${filename}`;
    const fullPath = this.resolveSafePath(storageKey);

    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, buffer, { mode: 0o600 });
    return storageKey;
  }

  async read(storageKey: string): Promise<Buffer> {
    const fullPath = this.resolveSafePath(storageKey);
    try {
      return await fs.readFile(fullPath);
    } catch {
      throw new AppError("Resume file could not be found in private storage.", 404, "FILE_NOT_FOUND");
    }
  }

  async delete(storageKey: string): Promise<void> {
    const fullPath = this.resolveSafePath(storageKey);
    try {
      await fs.unlink(fullPath);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code !== "ENOENT") {
        throw err;
      }
    }
  }
}

/**
 * Storage adapter factory.
 * Defaults to private local disk storage outside the public web root.
 * Cloud object storage (Supabase Storage / S3-compatible) can be plugged in
 * here by implementing the StorageAdapter interface and setting STORAGE_PROVIDER=s3.
 */
export const storageService: StorageAdapter = new LocalPrivateStorageAdapter(
  env.resumeStorageDir
);
