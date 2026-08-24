import { Router, type IRouter, type Request, type Response } from "express";
import { requireAuth, requireB2BClient, requireStoreAdmin, type JwtPayload } from "../middlewares/auth";
import {
  ObjectNotFoundError,
  ObjectStorageService,
  UploadValidationError,
  type StoredObject,
} from "../lib/objectStorage";
import { getSetting } from "../lib/settings";

const router: IRouter = Router();
const objectStorageService = new ObjectStorageService();

const PRODUCT_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const ARTWORK_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
  "application/pdf",
]);
const MAX_PRODUCT_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_ARTWORK_BYTES = 20 * 1024 * 1024;

function getAuthenticatedUser(req: Request): JwtPayload {
  return (req as Request & { user: JwtPayload }).user;
}

function requestOrigin(req: Request): string {
  const forwardedProto = req.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const forwardedHost = req.get("x-forwarded-host")?.split(",")[0]?.trim();
  const protocol = forwardedProto || req.protocol;
  const host = forwardedHost || req.get("host");
  return `${protocol}://${host}`;
}

function publicProductImageUrl(req: Request, objectPath: string): string {
  const objectId = objectPath.replace(/^\/objects\/uploads\//, "");
  return `${requestOrigin(req)}/api/storage/product-images/${objectId}`;
}

function uploadUrl(req: Request, uploadToken: string): string {
  return `${requestOrigin(req)}/api/storage/uploads/${uploadToken}`;
}

function paramValue(value: string | string[]): string {
  return Array.isArray(value) ? value[0] : value;
}

function contentLength(req: Request): number | undefined {
  const raw = req.get("content-length");
  if (!raw) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

async function sendObject(res: Response, object: StoredObject, cacheControl: string): Promise<void> {
  const download = await objectStorageService.getDownloadDetails(object);
  res.setHeader("Content-Type", download.contentType);
  res.setHeader("Content-Length", String(download.contentLength));
  res.setHeader("Cache-Control", cacheControl);
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (download.contentType === "image/svg+xml" || download.contentType === "application/pdf") {
    // SVG can contain active content when directly navigated to. The UI reads
    // authorized artwork as a Blob for its preview, while direct requests are
    // sandboxed and downloaded instead of executing in the platform origin.
    res.setHeader("Content-Security-Policy", "sandbox");
    res.setHeader("Content-Disposition", "attachment");
  }
  download.stream.pipe(res);
}

function sendStorageError(req: Request, res: Response, error: unknown, message: string): void {
  if (error instanceof UploadValidationError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }
  if (error instanceof ObjectNotFoundError) {
    res.status(404).json({ error: "File not found" });
    return;
  }
  req.log.error({ err: error }, message);
  res.status(500).json({ error: message });
}

router.post(
  "/storage/product-images/request-url",
  requireStoreAdmin,
  async (req: Request, res: Response): Promise<void> => {
    const { name, contentType, size } = req.body as { name?: string; contentType?: string; size?: number };
    if (!name || !contentType || !PRODUCT_IMAGE_TYPES.has(contentType.toLowerCase())) {
      res.status(400).json({ error: "A JPEG, PNG, WebP, or GIF image is required." });
      return;
    }
    if (typeof size !== "number" || size <= 0 || size > MAX_PRODUCT_IMAGE_BYTES) {
      res.status(413).json({ error: "Product images must be between 1 byte and 10 MB." });
      return;
    }

    try {
      const user = getAuthenticatedUser(req);
      const upload = await objectStorageService.createPendingUpload({
        contentType: contentType.toLowerCase(),
        maxBytes: MAX_PRODUCT_IMAGE_BYTES,
        ownerId: String(user.id),
        ownerRole: user.role,
      });
      res.json({
        uploadURL: uploadUrl(req, upload.uploadToken),
        objectPath: upload.objectPath,
        publicUrl: publicProductImageUrl(req, upload.objectPath),
        metadata: { name, size, contentType },
      });
    } catch (error) {
      sendStorageError(req, res, error, "Failed to generate product image upload URL");
    }
  },
);

/**
 * The browser receives an opaque, short-lived upload token after an
 * authenticated request. The token acts like a presigned URL and lets the
 * browser stream the selected file into the VPS-mounted volume.
 */
router.put("/storage/uploads/:uploadToken", async (req: Request, res: Response): Promise<void> => {
  try {
    await objectStorageService.writePendingUpload({
      uploadToken: paramValue(req.params.uploadToken),
      input: req,
      contentType: req.get("content-type"),
      contentLength: contentLength(req),
    });
    res.sendStatus(204);
  } catch (error) {
    sendStorageError(req, res, error, "Failed to save upload to local storage");
  }
});

router.post(
  "/storage/product-images/finalize",
  requireStoreAdmin,
  async (req: Request, res: Response): Promise<void> => {
    const { objectPath } = req.body as { objectPath?: string };
    if (!objectPath?.startsWith("/objects/uploads/")) {
      res.status(400).json({ error: "Invalid product image object path." });
      return;
    }

    try {
      const user = getAuthenticatedUser(req);
      await objectStorageService.assertObjectOwner({
        objectPath,
        ownerId: String(user.id),
        ownerRole: user.role,
      });
      await objectStorageService.setObjectVisibility(objectPath, "public");
      res.json({ objectPath, publicUrl: publicProductImageUrl(req, objectPath) });
    } catch (error) {
      sendStorageError(req, res, error, "Failed to finalize product image upload");
    }
  },
);

router.get("/storage/product-images/*path", async (req: Request, res: Response): Promise<void> => {
  const raw = req.params.path;
  const imageId = Array.isArray(raw) ? raw.join("/") : raw;
  try {
    const object = await objectStorageService.getObject(`/objects/uploads/${imageId}`);
    if (object.metadata.visibility !== "public") {
      res.status(404).json({ error: "Image not found" });
      return;
    }
    await sendObject(res, object, "public, max-age=3600");
  } catch (error) {
    sendStorageError(req, res, error, "Failed to serve product image");
  }
});

router.post(
  "/storage/uploads/request-url",
  requireB2BClient,
  async (req: Request, res: Response): Promise<void> => {
    const enabled = await getSetting("featureArtworkUploads", "true");
    if (enabled === "false") {
      res.status(403).json({ error: "Artwork uploads are currently disabled." });
      return;
    }

    const { name, contentType, size } = req.body as { name?: string; contentType?: string; size?: number };
    if (!name || !contentType || !ARTWORK_TYPES.has(contentType.toLowerCase())) {
      res.status(400).json({ error: "Artwork must be a JPEG, PNG, WebP, SVG, or PDF file." });
      return;
    }
    if (typeof size !== "number" || size <= 0 || size > MAX_ARTWORK_BYTES) {
      res.status(413).json({ error: "Artwork files must be between 1 byte and 20 MB." });
      return;
    }

    try {
      const user = getAuthenticatedUser(req);
      const upload = await objectStorageService.createPendingUpload({
        contentType: contentType.toLowerCase(),
        maxBytes: MAX_ARTWORK_BYTES,
        ownerId: String(user.id),
        ownerRole: user.role,
      });
      res.json({
        uploadURL: uploadUrl(req, upload.uploadToken),
        objectPath: upload.objectPath,
        metadata: { name, size, contentType },
      });
    } catch (error) {
      sendStorageError(req, res, error, "Failed to generate artwork upload URL");
    }
  },
);

router.get("/storage/public-objects/*filePath", async (req: Request, res: Response): Promise<void> => {
  const raw = req.params.filePath;
  const filePath = Array.isArray(raw) ? raw.join("/") : raw;
  try {
    const object = await objectStorageService.getPublicAsset(filePath);
    await sendObject(res, object, "public, max-age=3600");
  } catch (error) {
    sendStorageError(req, res, error, "Failed to serve public file");
  }
});

router.get("/storage/objects/*path", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const raw = req.params.path;
  const wildcardPath = Array.isArray(raw) ? raw.join("/") : raw;
  try {
    const object = await objectStorageService.getObject(`/objects/${wildcardPath}`);
    const user = getAuthenticatedUser(req);
    const allowed =
      user.role === "super_admin" ||
      (object.metadata.ownerId === String(user.id) && object.metadata.ownerRole === user.role);
    if (!allowed) {
      res.status(404).json({ error: "File not found" });
      return;
    }
    await sendObject(res, object, "private, no-store");
  } catch (error) {
    sendStorageError(req, res, error, "Failed to serve uploaded file");
  }
});

export default router;