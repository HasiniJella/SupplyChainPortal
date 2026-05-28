import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import shipmentsRouter from "./shipments.js";
import alertsRouter from "./alerts.js";
import uploadLogsRouter from "./uploadLogs.js";
import uploadRouter from "./upload.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(shipmentsRouter);
router.use(alertsRouter);
router.use(uploadLogsRouter);
router.use(uploadRouter);

export default router;
