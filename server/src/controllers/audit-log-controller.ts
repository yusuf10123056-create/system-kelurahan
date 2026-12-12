import { Elysia } from "elysia";
import { requirePermission } from "../middleware/permission-middleware";
import { AuditLogQuery } from "../models/audit-log-model";
import { AuditLogService } from "../services/audit-log-service";

export const auditLogController = new Elysia({ prefix: "/api/audit-log" })
  .use(requirePermission("audit_log", "R"))
  .get(
    "/",
    async ({ query }) => {
      return await AuditLogService.list(query);
    },
    { query: AuditLogQuery }
  );
