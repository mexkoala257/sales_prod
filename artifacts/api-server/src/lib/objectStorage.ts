import { randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { access, mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

export type StoredObjectVisibility = "public" | "private";

export type StoredObjectMetadata = {
  contentType: string;
  visibility: StoredObjectVisibility;
  ownerId: string;
  ownerRole: string;
  createdAt: string;
};

export type StoredObject = {
  filePath: string;
  metadata: StoredObjectMetadata;
};

type PendingUpload = {
  objectPath: string;
  contentType: string;
  maxBytes: number;
  ownerId: string;
  ownerRole: string;
  expiresAt: number;
};

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
  }
}

export class UploadValidationError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "UploadValidationError";
  }
}

/**
 * Files are stored on the API host rather than via Replit's object-storage
 * sidecar. In Docker, UPLOADS_DIR is a named VPS volume mounted at
 * /app/uploads. Each object has a small metadata sidecar that records its
 * owner, visibility, and content type.
 */
export class ObjectStorageService {
  private readonly pendingUploads = new Map<string, PendingUpload>();

  private get uploadsDirectory(): string {
    return process.env.UPLOADS_DIR || path.join(process.cwd(), "uploads");
  }

  private objectFilePath(objectPath: string): string {
    if (!objectPath.startsWith("/objects/uploads/")) {
      throw new ObjectNotFoundError();
    }

    const relativePath = objectPath.slice("/objects/".length);
    const resolved = path.resolve(this.uploadsDirectory, relativePath);
    const uploadsRoot = path.resolve(this.uploadsDirectory);
    if (!resolved.startsWith(`${uploadsRoot}${path.sep}`)) {
      throw new ObjectNotFoundError();
    }
    return resolved;
  }

  private metadataFilePath(filePath: string): string {
    return `${filePath}.metadata.json`;
  }

  private async ensureUploadsDirectory(): Promise<void> {
    await mkdir(path.join(this.uploadsDirectory, "uploads"), { recursive: true });
  }

  async createPendingUpload({
    contentType,
    maxBytes,
    ownerId,
    ownerRole,
  }: {
    contentType: string;
    maxBytes: number;
    ownerId: string;
    ownerRole: string;
  }): Promise<{ objectPath: string; uploadToken: string }> {
    await this.ensureUploadsDirectory();

    const objectId = randomUUID();
    const uploadToken = randomUUID();
    const objectPath = `/objects/uploads/${objectId}`;
    this.pendingUploads.set(uploadToken, {
      objectPath,
      contentType,
      maxBytes,
      ownerId,
      ownerRole,
      expiresAt: Date.now() + 15 * 60 * 1000,
    });

    return { objectPath, uploadToken };
  }

  async writePendingUpload({
    uploadToken,
    input,
    contentType,
    contentLength,
  }: {
    uploadToken: string;
    input: NodeJS.ReadableStream;
    contentType: string | undefined;
    contentLength: number | undefined;
  }): Promise<string> {
    const pending = this.pendingUploads.get(uploadToken);
    if (!pending || pending.expiresAt < Date.now()) {
      this.pendingUploads.delete(uploadToken);
      throw new UploadValidationError("This upload link has expired. Please try again.", 410);
    }

    const normalizedContentType = contentType?.split(";")[0]?.trim().toLowerCase();
    if (normalizedContentType !== pending.contentType.toLowerCase()) {
      throw new UploadValidationError("The uploaded file type does not match the selected file.", 415);
    }
    if (contentLength != null && (!Number.isFinite(contentLength) || contentLength > pending.maxBytes)) {
      throw new UploadValidationError("The uploaded file is too large.", 413);
    }

    const filePath = this.objectFilePath(pending.objectPath);
    const temporaryPath = `${filePath}.${randomUUID()}.uploading`;
    let receivedBytes = 0;
    const limiter = new Transform({
      transform(chunk: Buffer, _encoding, callback) {
        receivedBytes += chunk.length;
        if (receivedBytes > pending.maxBytes) {
          callback(new UploadValidationError("The uploaded file is too large.", 413));
          return;
        }
        callback(null, chunk);
      },
    });

    try {
      await pipeline(input, limiter, createWriteStream(temporaryPath, { flags: "wx" }));
      await rename(temporaryPath, filePath);
      const metadata: StoredObjectMetadata = {
        contentType: pending.contentType,
        visibility: "private",
        ownerId: pending.ownerId,
        ownerRole: pending.ownerRole,
        createdAt: new Date().toISOString(),
      };
      await writeFile(this.metadataFilePath(filePath), JSON.stringify(metadata), "utf8");
      return pending.objectPath;
    } catch (error) {
      await rm(temporaryPath, { force: true });
      throw error;
    } finally {
      this.pendingUploads.delete(uploadToken);
    }
  }

  async getObject(objectPath: string): Promise<StoredObject> {
    const filePath = this.objectFilePath(objectPath);
    try {
      await access(filePath);
      const metadata = JSON.parse(await readFile(this.metadataFilePath(filePath), "utf8")) as StoredObjectMetadata;
      return { filePath, metadata };
    } catch {
      throw new ObjectNotFoundError();
    }
  }

  async setObjectVisibility(
    objectPath: string,
    visibility: StoredObjectVisibility,
  ): Promise<StoredObject> {
    const object = await this.getObject(objectPath);
    const metadata = { ...object.metadata, visibility };
    await writeFile(this.metadataFilePath(object.filePath), JSON.stringify(metadata), "utf8");
    return { ...object, metadata };
  }

  async assertObjectOwner({
    objectPath,
    ownerId,
    ownerRole,
  }: {
    objectPath: string;
    ownerId: string;
    ownerRole: string;
  }): Promise<StoredObject> {
    const object = await this.getObject(objectPath);
    if (object.metadata.ownerId !== ownerId || object.metadata.ownerRole !== ownerRole) {
      throw new UploadValidationError("You do not have access to this upload.", 403);
    }
    return object;
  }

  async getDownloadDetails(object: StoredObject): Promise<{
    stream: ReturnType<typeof createReadStream>;
    contentType: string;
    contentLength: number;
  }> {
    const contentLength = await this.getObjectSize(object);
    return {
      stream: createReadStream(object.filePath),
      contentType: object.metadata.contentType || "application/octet-stream",
      contentLength,
    };
  }

  async getObjectSize(object: StoredObject): Promise<number> {
    const fileInfo = await stat(object.filePath);
    return fileInfo.size;
  }

  async getPublicAsset(filePath: string): Promise<StoredObject> {
    const normalized = filePath.replace(/^\/+/, "");
    const publicRoot = path.resolve(this.uploadsDirectory, "public");
    const resolved = path.resolve(publicRoot, normalized);
    if (!resolved.startsWith(`${publicRoot}${path.sep}`)) {
      throw new ObjectNotFoundError();
    }
    try {
      await access(resolved);
      const contentType = mimeTypeFromPath(resolved);
      return {
        filePath: resolved,
        metadata: {
          contentType,
          visibility: "public",
          ownerId: "system",
          ownerRole: "system",
          createdAt: "",
        },
      };
    } catch {
      throw new ObjectNotFoundError();
    }
  }
}

function mimeTypeFromPath(filePath: string): string {
  const extension = path.extname(filePath).toLowerCase();
  return {
    ".gif": "image/gif",
    ".jpeg": "image/jpeg",
    ".jpg": "image/jpeg",
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
  }[extension] || "application/octet-stream";
}