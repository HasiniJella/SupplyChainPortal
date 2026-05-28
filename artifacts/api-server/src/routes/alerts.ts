import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, alertsTable } from "@workspace/db";
import { GetAlertsQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/alerts", async (req, res): Promise<void> => {
  const parsed = GetAlertsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ success: false, message: parsed.error.message });
    return;
  }

  const { type } = parsed.data;

  let alerts;
  if (type && type !== "all") {
    alerts = await db
      .select()
      .from(alertsTable)
      .where(eq(alertsTable.alertType, type))
      .orderBy(desc(alertsTable.createdAt));
  } else {
    alerts = await db
      .select()
      .from(alertsTable)
      .orderBy(desc(alertsTable.createdAt));
  }

  res.json({
    success: true,
    count: alerts.length,
    data: alerts.map((a) => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
    })),
  });
});

export default router;
