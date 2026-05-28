import { Router, type IRouter } from "express";
import { eq, ilike, or, and, sql, desc } from "drizzle-orm";
import { db, shipmentsTable } from "@workspace/db";
import {
  GetShipmentsQueryParams,
  GetShipmentByIdParams,
  DeleteShipmentParams,
  UpdateShipmentStatusParams,
  UpdateShipmentStatusBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/shipments/stats", async (req, res): Promise<void> => {
  const all = await db.select().from(shipmentsTable);

  const total = all.length;
  const pending = all.filter((s) => s.status === "Pending").length;
  const inTransit = all.filter((s) => s.status === "In Transit").length;
  const delivered = all.filter((s) => s.status === "Delivered").length;
  const exception = all.filter((s) => s.status === "Exception").length;
  const billingFlags = all.filter((s) => s.billingFlag).length;
  const consistencyFlags = all.filter((s) => s.consistencyFlag).length;
  const totalWeight = all.reduce((sum, s) => sum + (s.weight || 0), 0);
  const totalInvoiced = all.reduce((sum, s) => sum + (s.invoicedAmount || 0), 0);

  const recentActivity = await db
    .select()
    .from(shipmentsTable)
    .orderBy(desc(shipmentsTable.createdAt))
    .limit(5);

  const formatShipment = (s: typeof shipmentsTable.$inferSelect) => ({
    ...s,
    flagReasons: s.flagReasons ?? [],
    createdAt: s.createdAt.toISOString(),
  });

  res.json({
    total,
    pending,
    inTransit,
    delivered,
    exception,
    billingFlags,
    consistencyFlags,
    totalWeight: parseFloat(totalWeight.toFixed(2)),
    totalInvoiced: parseFloat(totalInvoiced.toFixed(2)),
    recentActivity: recentActivity.map(formatShipment),
  });
});

router.get("/shipments", async (req, res): Promise<void> => {
  const parsed = GetShipmentsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ success: false, message: parsed.error.message });
    return;
  }

  const { status, vendor, search } = parsed.data;

  const conditions = [];

  if (status) {
    conditions.push(eq(shipmentsTable.status, status));
  }

  if (vendor) {
    conditions.push(ilike(shipmentsTable.vendor, `%${vendor}%`));
  }

  if (search) {
    conditions.push(
      or(
        ilike(shipmentsTable.shipmentId, `%${search}%`),
        ilike(shipmentsTable.vendor, `%${search}%`),
        ilike(shipmentsTable.origin, `%${search}%`),
        ilike(shipmentsTable.destination, `%${search}%`),
      ),
    );
  }

  const shipments =
    conditions.length > 0
      ? await db
          .select()
          .from(shipmentsTable)
          .where(conditions.length === 1 ? conditions[0] : and(...conditions))
          .orderBy(desc(shipmentsTable.createdAt))
      : await db
          .select()
          .from(shipmentsTable)
          .orderBy(desc(shipmentsTable.createdAt));

  res.json({
    success: true,
    count: shipments.length,
    data: shipments.map((s) => ({
      ...s,
      flagReasons: s.flagReasons ?? [],
      createdAt: s.createdAt.toISOString(),
    })),
  });
});

router.get("/shipments/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetShipmentByIdParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ success: false, message: params.error.message });
    return;
  }

  const [shipment] = await db
    .select()
    .from(shipmentsTable)
    .where(eq(shipmentsTable.shipmentId, params.data.id));

  if (!shipment) {
    res
      .status(404)
      .json({ success: false, message: "Shipment not found" });
    return;
  }

  res.json({
    success: true,
    data: {
      ...shipment,
      flagReasons: shipment.flagReasons ?? [],
      createdAt: shipment.createdAt.toISOString(),
    },
  });
});

router.delete("/shipments/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteShipmentParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ success: false, message: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(shipmentsTable)
    .where(eq(shipmentsTable.shipmentId, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ success: false, message: "Shipment not found" });
    return;
  }

  res.json({ success: true, message: "Shipment deleted" });
});

router.patch("/shipments/:id/status", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateShipmentStatusParams.safeParse({ id: rawId });
  if (!params.success) {
    res.status(400).json({ success: false, message: params.error.message });
    return;
  }

  const body = UpdateShipmentStatusBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ success: false, message: body.error.message });
    return;
  }

  const [updated] = await db
    .update(shipmentsTable)
    .set({ status: body.data.status })
    .where(eq(shipmentsTable.shipmentId, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ success: false, message: "Shipment not found" });
    return;
  }

  res.json({
    success: true,
    data: {
      ...updated,
      flagReasons: updated.flagReasons ?? [],
      createdAt: updated.createdAt.toISOString(),
    },
  });
});

export default router;
