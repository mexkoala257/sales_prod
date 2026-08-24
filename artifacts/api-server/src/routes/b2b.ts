import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db } from "@workspace/db";
import {
  b2bClientsTable,
  b2bClientProductsTable,
  productsTable,
  productVariantsTable,
  productImagesTable,
  artworkTable,
  ordersTable,
  orderItemsTable,
  storesTable,
} from "@workspace/db";
import { eq, and, asc, inArray, or } from "drizzle-orm";
import { requireB2BClient } from "../middlewares/auth";
import type { JwtPayload } from "../middlewares/auth";
import { CreateB2BOrderBody } from "@workspace/api-zod";
import { getSetting } from "../lib/settings";
import { pushOrderToShopify } from "../lib/shopify";
import { ObjectNotFoundError, ObjectStorageService, UploadValidationError } from "../lib/objectStorage";

const router: IRouter = Router();
const objectStorageService = new ObjectStorageService();

// ── Feature flag guard ────────────────────────────────────────────
async function requireB2BFeature(_req: Request, res: Response, next: NextFunction): Promise<void> {
  const enabled = await getSetting("featureB2BPortal", "true");
  if (enabled === "false") {
    res.status(403).json({ error: "B2B Portal is currently disabled." });
    return;
  }
  next();
}

router.use("/b2b", requireB2BFeature);

function getClientId(req: any): number {
  return (req.user as JwtPayload).id;
}
function getStoreId(req: any): number {
  return (req.user as JwtPayload).storeId!;
}

// ── Profile ───────────────────────────────────────────────────────
router.get("/b2b/profile", requireB2BClient, async (req, res): Promise<void> => {
  const clientId = getClientId(req);
  const [client] = await db.select().from(b2bClientsTable).where(eq(b2bClientsTable.id, clientId));
  if (!client) { res.status(404).json({ error: "Client not found" }); return; }
  const [store] = await db.select().from(storesTable).where(eq(storesTable.id, client.storeId));
  res.json({
    id: client.id,
    email: client.email,
    companyName: client.companyName,
    contactName: client.contactName,
    phone: client.phone,
    discountPercent: parseFloat(client.discountPercent as string),
    paymentTerms: client.paymentTerms,
    storeName: store?.name ?? "",
  });
});

// ── Catalog helpers ───────────────────────────────────────────────
async function buildCatalogProduct(clientId: number, product: any) {
  const [client] = await db.select({ discountPercent: b2bClientsTable.discountPercent }).from(b2bClientsTable).where(eq(b2bClientsTable.id, clientId));
  const discountPercent = parseFloat(client?.discountPercent as string ?? "0");
  const price = parseFloat(product.price as string);
  const wholesalePrice = price * (1 - discountPercent / 100);

  const variants = await db.select().from(productVariantsTable).where(eq(productVariantsTable.productId, product.id));
  const images = await db.select().from(productImagesTable)
    .where(eq(productImagesTable.productId, product.id))
    .orderBy(asc(productImagesTable.displayOrder));

  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price,
    wholesalePrice: Math.round(wholesalePrice * 100) / 100,
    discountPercent,
    status: product.status,
    preOrder: product.preOrder,
    preOrderNotice: product.preOrderNotice,
    variants: variants.map((v) => ({ ...v, price: v.price ? parseFloat(v.price as string) : null })),
    images,
  };
}

// ── Catalog ───────────────────────────────────────────────────────
router.get("/b2b/catalog", requireB2BClient, async (req, res): Promise<void> => {
  const clientId = getClientId(req);
  const storeId = getStoreId(req);

  const assigned = await db.select({ productId: b2bClientProductsTable.productId }).from(b2bClientProductsTable).where(eq(b2bClientProductsTable.b2bClientId, clientId));
  const productIds = assigned.map((r) => r.productId);

  let products: any[] = [];
  if (productIds.length > 0) {
    products = await db.select().from(productsTable).where(
      and(
        eq(productsTable.storeId, storeId),
        inArray(productsTable.id, productIds),
        eq(productsTable.status, "active"),
        or(eq(productsTable.channel, "all"), eq(productsTable.channel, "b2b"))
      )
    );
  }

  const result = await Promise.all(products.map((p) => buildCatalogProduct(clientId, p)));
  res.json(result);
});

// ── Matrix ────────────────────────────────────────────────────────
router.get("/b2b/matrix", requireB2BClient, async (req, res): Promise<void> => {
  const clientId = getClientId(req);
  const storeId = getStoreId(req);

  const assigned = await db.select({ productId: b2bClientProductsTable.productId }).from(b2bClientProductsTable).where(eq(b2bClientProductsTable.b2bClientId, clientId));
  const productIds = assigned.map((r) => r.productId);

  let products: any[] = [];
  if (productIds.length > 0) {
    products = await db.select().from(productsTable).where(
      and(
        eq(productsTable.storeId, storeId),
        inArray(productsTable.id, productIds),
        eq(productsTable.status, "active"),
        or(eq(productsTable.channel, "all"), eq(productsTable.channel, "b2b"))
      )
    );
  }

  const result = await Promise.all(products.map((p) => buildCatalogProduct(clientId, p)));
  res.json(result);
});

// ── Artwork ───────────────────────────────────────────────────────
router.get("/b2b/artwork", requireB2BClient, async (req, res): Promise<void> => {
  const clientId = getClientId(req);
  const artworks = await db.select().from(artworkTable).where(eq(artworkTable.b2bClientId, clientId));
  res.json(artworks.map((a) => ({ ...a, uploadedAt: a.uploadedAt.toISOString() })));
});

// POST /b2b/artwork — register artwork after presigned upload
router.post("/b2b/artwork", requireB2BClient, async (req, res): Promise<void> => {
  const artworkEnabled = await getSetting("featureArtworkUploads", "true");
  if (artworkEnabled === "false") {
    res.status(403).json({ error: "Artwork uploads are currently disabled." });
    return;
  }

  const clientId = getClientId(req);
  const { objectPath, name, fileType, fileSizeBytes } = req.body;

  if (
    typeof objectPath !== "string" ||
    !objectPath.startsWith("/objects/uploads/") ||
    typeof name !== "string" ||
    !name ||
    typeof fileType !== "string" ||
    !fileType
  ) {
    res.status(400).json({ error: "objectPath, name, and fileType are required" });
    return;
  }
  if (fileSizeBytes != null && (typeof fileSizeBytes !== "number" || fileSizeBytes <= 0 || fileSizeBytes > 20 * 1024 * 1024)) {
    res.status(400).json({ error: "fileSizeBytes must be between 1 byte and 20 MB." });
    return;
  }

  try {
    const object = await objectStorageService.assertObjectOwner({
      objectPath,
      ownerId: String(clientId),
      ownerRole: "b2b_client",
    });
    if (object.metadata.contentType !== fileType.toLowerCase()) {
      res.status(400).json({ error: "The registered file type does not match the uploaded file." });
      return;
    }
    const storedFileSize = await objectStorageService.getObjectSize(object);

    // Build a protected serving URL from the local VPS object path.
    const url = `/api/storage${objectPath}`;
    const [artwork] = await db
      .insert(artworkTable)
      .values({ b2bClientId: clientId, name, url, fileType, fileSizeBytes: storedFileSize })
      .returning();

    res.status(201).json({ ...artwork, uploadedAt: artwork.uploadedAt.toISOString() });
  } catch (error) {
    if (error instanceof UploadValidationError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    if (error instanceof ObjectNotFoundError) {
      res.status(404).json({ error: "The uploaded file was not found." });
      return;
    }
    req.log.error({ err: error }, "Failed to register B2B artwork");
    res.status(500).json({ error: "Failed to register artwork upload" });
  }
});

router.delete("/b2b/artwork/:artworkId", requireB2BClient, async (req, res): Promise<void> => {
  const clientId = getClientId(req);
  const id = parseInt(req.params.artworkId as string, 10);
  await db.delete(artworkTable).where(and(eq(artworkTable.id, id), eq(artworkTable.b2bClientId, clientId)));
  res.sendStatus(204);
});

// ── Orders ────────────────────────────────────────────────────────
router.get("/b2b/orders", requireB2BClient, async (req, res): Promise<void> => {
  const clientId = getClientId(req);
  const orders = await db.select().from(ordersTable).where(eq(ordersTable.b2bClientId, clientId));

  const result = await Promise.all(
    orders.map(async (order) => {
      const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, order.id));
      return {
        ...order,
        total: parseFloat(order.total as string),
        storeName: null,
        b2bCompanyName: null,
        items: items.map((i) => ({ ...i, unitPrice: parseFloat(i.unitPrice as string), lineTotal: parseFloat(i.lineTotal as string) })),
      };
    })
  );

  res.json(result);
});

router.post("/b2b/orders", requireB2BClient, async (req, res): Promise<void> => {
  const clientId = getClientId(req);
  const storeId = getStoreId(req);
  const parsed = CreateB2BOrderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { items, paymentTerms, notes, shippingAddress } = parsed.data as any;
  const [client] = await db.select().from(b2bClientsTable).where(eq(b2bClientsTable.id, clientId));
  if (!client || client.storeId !== storeId) {
    res.status(403).json({ error: "B2B client account is not available for this storefront." });
    return;
  }
  if (items.length === 0) {
    res.status(400).json({ error: "Add at least one order item." });
    return;
  }

  const discountPercent = parseFloat(client?.discountPercent as string ?? "0");
  const assignedRows = await db
    .select({ productId: b2bClientProductsTable.productId })
    .from(b2bClientProductsTable)
    .where(eq(b2bClientProductsTable.b2bClientId, clientId));
  const assignedProductIds = new Set(assignedRows.map(row => row.productId));

  const validatedItems: Array<{
    productId: number;
    productName: string;
    variantId: number | null;
    variantLabel: string | null;
    quantity: number;
    unitPrice: number;
    artworkId: number | null;
    artworkName: string | null;
    artworkUrl: string | null;
    teamMember: { memberName: string; printedName: string } | null;
  }> = [];

  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      res.status(400).json({ error: "Every item quantity must be a whole number of at least 1." });
      return;
    }
    if (!assignedProductIds.has(item.productId)) {
      res.status(403).json({ error: "One or more selected products are not available to your account." });
      return;
    }

    const [product] = await db.select().from(productsTable).where(
      and(
        eq(productsTable.id, item.productId),
        eq(productsTable.storeId, storeId),
        eq(productsTable.status, "active"),
        or(eq(productsTable.channel, "all"), eq(productsTable.channel, "b2b")),
      ),
    );
    if (!product) {
      res.status(400).json({ error: "One or more selected products are no longer available." });
      return;
    }

    let variantId: number | null = null;
    let variantLabel: string | null = null;
    if (item.variantId != null) {
      const [variant] = await db.select().from(productVariantsTable).where(
        and(eq(productVariantsTable.id, item.variantId), eq(productVariantsTable.productId, product.id)),
      );
      if (!variant) {
        res.status(400).json({ error: "A selected variant does not belong to its product." });
        return;
      }
      variantId = variant.id;
      variantLabel = [variant.color, variant.size].filter(Boolean).join(" / ");
    }

    const teamMember = item.teamMember
      ? {
          memberName: typeof item.teamMember.memberName === "string" ? item.teamMember.memberName.trim() : "",
          printedName: typeof item.teamMember.printedName === "string" ? item.teamMember.printedName.trim() : "",
        }
      : null;
    if (teamMember && (!variantId || !teamMember.memberName || !teamMember.printedName)) {
      res.status(400).json({
        error: "Every personalized item must include a member name, variant, quantity, and printed name.",
      });
      return;
    }

    let artworkId: number | null = null;
    let artworkName: string | null = null;
    let artworkUrl: string | null = null;
    if (item.artworkId != null) {
      const [art] = await db.select().from(artworkTable).where(
        and(eq(artworkTable.id, item.artworkId), eq(artworkTable.b2bClientId, clientId)),
      );
      if (!art) {
        res.status(403).json({ error: "Selected artwork is not available to your account." });
        return;
      }
      artworkId = art.id;
      artworkName = art.name;
      artworkUrl = art.url;
    }

    const unitPrice = Math.round(
      parseFloat(product.price as string) * (1 - discountPercent / 100) * 100,
    ) / 100;
    validatedItems.push({
      productId: product.id,
      productName: product.name,
      variantId,
      variantLabel,
      quantity: item.quantity,
      unitPrice,
      artworkId,
      artworkName,
      artworkUrl,
      teamMember,
    });
  }

  const total = validatedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const { order, orderItems } = await db.transaction(async (tx) => {
    const [order] = await tx
      .insert(ordersTable)
      .values({
        storeId,
        type: "b2b",
        status: "received",
        fulfillmentStep: 1,
        total: total.toString(),
        paymentTerms,
        b2bClientId: clientId,
        notes,
        shippingAddress,
      })
      .returning();

    const orderItemValues = validatedItems.map((item) => ({
      orderId: order.id,
      productId: item.productId,
      productName: item.productName,
      variantId: item.variantId,
      variantLabel: item.variantLabel,
      quantity: item.quantity,
      unitPrice: item.unitPrice.toString(),
      lineTotal: (item.unitPrice * item.quantity).toString(),
      artworkId: item.artworkId,
      artworkName: item.artworkName,
      artworkUrl: item.artworkUrl,
      teamMember: item.teamMember,
    }));
    const orderItems = await tx.insert(orderItemsTable).values(orderItemValues).returning();
    return { order, orderItems };
  });

  // Fire-and-forget: push to Shopify as a draft order for fulfillment tracking.
  // Never blocks or fails the local order save.
  void pushOrderToShopify(order.id);

  res.status(201).json({
    ...order,
    total: parseFloat(order.total as string),
    storeName: null,
    b2bCompanyName: client?.companyName ?? null,
    items: orderItems.map((i) => ({ ...i, unitPrice: parseFloat(i.unitPrice as string), lineTotal: parseFloat(i.lineTotal as string) })),
  });
});

router.get("/b2b/orders/:orderId", requireB2BClient, async (req, res): Promise<void> => {
  const clientId = getClientId(req);
  const id = parseInt(req.params.orderId as string, 10);
  const [order] = await db.select().from(ordersTable).where(and(eq(ordersTable.id, id), eq(ordersTable.b2bClientId, clientId)));
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }
  const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, id));
  res.json({
    ...order,
    total: parseFloat(order.total as string),
    storeName: null,
    b2bCompanyName: null,
    items: items.map((i) => ({ ...i, unitPrice: parseFloat(i.unitPrice as string), lineTotal: parseFloat(i.lineTotal as string) })),
  });
});

export default router;
