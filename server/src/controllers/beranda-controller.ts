import { Elysia } from "elysia";
import type { RoleCode } from "../application/permissions";
import { authMiddleware } from "../middleware/auth-middleware";
import { BerandaService } from "../services/beranda-service";

export const berandaController = new Elysia({ prefix: "/api/beranda" })
  .use(authMiddleware)
  .get("/", async ({ role }) => {
    const data = await BerandaService.getSummary(role.kode as RoleCode);
    return { data };
  });
