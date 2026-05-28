import { Router, type IRouter } from "express";
import multer from "multer";
import { db, shipmentsTable, alertsTable, uploadLogsTable } from "@workspace/db";
import {
  validateXml,
  parseXml,
  checkBilling,
  checkConsistency,
} from "../lib/xmlService.js";
import { logger } from "../lib/logger.js";

const router: IRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (
      file.mimetype === "text/xml" ||
      file.mimetype === "application/xml" ||
      file.originalname.endsWith(".xml")
    ) {
      cb(null, true);
    } else {
      cb(new Error("Only XML files are accepted"));
    }
  },
});

router.post(
  "/upload",
  upload.single("file"),
  async (req, res): Promise<void> => {
    const filename = req.file?.originalname ?? "unknown.xml";

    if (!req.file) {
      res.status(400).json({ success: false, message: "No file uploaded" });
      return;
    }

    const xmlContent = req.file.buffer.toString("utf-8");

    const validation = validateXml(xmlContent);
    if (!validation.valid) {
      await db.insert(uploadLogsTable).values({
        filename,
        status: "failed",
        errorMessage: validation.error,
      });
      res
        .status(400)
        .json({ success: false, message: validation.error });
      return;
    }

    let parsed;
    try {
      parsed = parseXml(xmlContent);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "XML parse error";
      await db.insert(uploadLogsTable).values({
        filename,
        status: "failed",
        errorMessage: msg,
      });
      res.status(400).json({ success: false, message: msg });
      return;
    }

    const { billingFlag, calculatedAmount } = checkBilling(parsed);
    const { consistencyFlag, flagReasons } = checkConsistency(parsed);

    const shipmentId = String(parsed.ShipmentId);
    const weight = parseFloat(String(parsed.Weight)) || 0;
    const invoicedAmount = parseFloat(String(parsed.InvoicedAmount)) || 0;

    try {
      await db
        .insert(shipmentsTable)
        .values({
          shipmentId,
          vendor: String(parsed.Vendor),
          origin: String(parsed.Origin),
          destination: String(parsed.Destination),
          status: parsed.Status ? String(parsed.Status) : "Pending",
          weight,
          invoicedAmount,
          calculatedAmount,
          billingFlag,
          consistencyFlag,
          flagReasons,
          rawJson: parsed as Record<string, unknown>,
        })
        .onConflictDoUpdate({
          target: shipmentsTable.shipmentId,
          set: {
            vendor: String(parsed.Vendor),
            origin: String(parsed.Origin),
            destination: String(parsed.Destination),
            status: parsed.Status ? String(parsed.Status) : "Pending",
            weight,
            invoicedAmount,
            calculatedAmount,
            billingFlag,
            consistencyFlag,
            flagReasons,
            rawJson: parsed as Record<string, unknown>,
          },
        });

      if (billingFlag) {
        const diff = Math.abs(invoicedAmount - calculatedAmount);
        const pct = ((diff / calculatedAmount) * 100).toFixed(1);
        await db.insert(alertsTable).values({
          shipmentId,
          alertType: "billing",
          severity: diff > calculatedAmount * 0.3 ? "high" : "medium",
          message: `Billing discrepancy for ${shipmentId}: invoiced $${invoicedAmount} vs calculated $${calculatedAmount} (${pct}% variance)`,
          resolved: false,
        });
      }

      if (consistencyFlag && flagReasons.length > 0) {
        await db.insert(alertsTable).values({
          shipmentId,
          alertType: "consistency",
          severity: flagReasons.length > 2 ? "high" : "low",
          message: `Data anomalies in ${shipmentId}: ${flagReasons.join("; ")}`,
          resolved: false,
        });
      }

      await db.insert(uploadLogsTable).values({
        filename,
        status: "success",
        shipmentId,
      });

      res.status(201).json({
        success: true,
        message: "Shipment saved successfully",
        shipmentId,
        billingFlag,
        consistencyFlag,
        flagReasons,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Database error";
      logger.error({ err }, "Upload DB error");
      await db.insert(uploadLogsTable).values({
        filename,
        status: "failed",
        errorMessage: msg,
      });
      res.status(500).json({ success: false, message: msg });
    }
  },
);

export default router;
