import { Elysia } from "elysia";
import { requirePermission } from "../middleware/permission-middleware";
import {
  MasterIdParams,
  MasterListQuery,
  MasterSlugParams,
  ToggleMasterStatusBody,
  UpsertMasterBody,
} from "../models/master-model";
import { MasterService } from "../services/master-service";

export const masterController = new Elysia({ prefix: "/api/master" })
  .use(
    new Elysia()
      .use(requirePermission("beranda", "R"))
      .get("/readiness", async () => {
        const data = await MasterService.getReadiness();
        return { data };
      })
  )
  .use(
    new Elysia()
      .use(requirePermission("master_referensi", "R"))
      .get(
        "/:slug",
        async ({ params, query }) => {
          const data = await MasterService.list(params.slug, query);
          return { data };
        },
        { params: MasterSlugParams, query: MasterListQuery }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("master_referensi", "C"))
      .post(
        "/:slug/seed-standar",
        async ({ params, user }) => {
          const data = await MasterService.seedStandard(params.slug, user);
          return { data };
        },
        { params: MasterSlugParams }
      )
      .post(
        "/:slug",
        async ({ params, body, user, set }) => {
          const data = await MasterService.create(params.slug, body, user);
          set.status = 201;
          return { data };
        },
        { params: MasterSlugParams, body: UpsertMasterBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("master_referensi", "U"))
      .put(
        "/:slug/:id",
        async ({ params, body, user }) => {
          const data = await MasterService.update(
            params.slug,
            params.id,
            body,
            user
          );
          return { data };
        },
        { params: MasterIdParams, body: UpsertMasterBody }
      )
      .patch(
        "/:slug/:id/status",
        async ({ params, body, user }) => {
          const data = await MasterService.toggleStatus(
            params.slug,
            params.id,
            body.aktif,
            user
          );
          return { data };
        },
        { params: MasterIdParams, body: ToggleMasterStatusBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("master_referensi", "D"))
      .delete(
        "/:slug/:id",
        async ({ params, user }) => {
          await MasterService.remove(params.slug, params.id, user);
          return { data: "OK" };
        },
        { params: MasterIdParams }
      )
  );
