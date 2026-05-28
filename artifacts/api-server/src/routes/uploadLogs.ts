import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { db, uploadLogsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/upload-logs", async (_req, res): Promise<void> => {
  const logs = await db
    .select()
    .from(uploadLogsTable)
    .orderBy(desc(uploadLogsTable.createdAt));

  res.json({
    success: true,
    count: logs.length,
    data: logs.map((l) => ({
      ...l,
      createdAt: l.createdAt.toISOString(),
    })),
  });
});

export default router;
