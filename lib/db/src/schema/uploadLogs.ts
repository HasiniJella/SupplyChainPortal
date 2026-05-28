import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const uploadLogsTable = pgTable("upload_logs", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull(),
  status: text("status").notNull(),
  shipmentId: text("shipment_id"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertUploadLogSchema = createInsertSchema(uploadLogsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertUploadLog = z.infer<typeof insertUploadLogSchema>;
export type UploadLog = typeof uploadLogsTable.$inferSelect;
