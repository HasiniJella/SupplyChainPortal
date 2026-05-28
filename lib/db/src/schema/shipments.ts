import {
  pgTable,
  text,
  serial,
  timestamp,
  real,
  boolean,
  jsonb,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const shipmentsTable = pgTable("shipments", {
  id: serial("id").primaryKey(),
  shipmentId: text("shipment_id").notNull().unique(),
  vendor: text("vendor").notNull(),
  origin: text("origin").notNull(),
  destination: text("destination").notNull(),
  status: text("status").notNull().default("Pending"),
  weight: real("weight").notNull(),
  invoicedAmount: real("invoiced_amount").notNull(),
  calculatedAmount: real("calculated_amount").notNull().default(0),
  billingFlag: boolean("billing_flag").notNull().default(false),
  consistencyFlag: boolean("consistency_flag").notNull().default(false),
  flagReasons: text("flag_reasons").array().notNull().default([]),
  rawJson: jsonb("raw_json"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertShipmentSchema = createInsertSchema(shipmentsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertShipment = z.infer<typeof insertShipmentSchema>;
export type Shipment = typeof shipmentsTable.$inferSelect;
