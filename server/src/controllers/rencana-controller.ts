import { Elysia } from "elysia";
import { requirePermission } from "../middleware/permission-middleware";
import {
  CreateRencanaBody,
  RencanaApproveBody,
  RencanaIdParams,
  RencanaQuery,
  RencanaRejectBody,
  UpdateRencanaBody,
} from "../models/rencana-model";
import { RencanaService } from "../services/rencana-service";

export const rencanaController = new Elysia({ prefix: "/api/rencana" })
  .use(
    new Elysia()
      .use(requirePermission("rencana", "R"))
      .get(
        "/",
        async ({ query, user }) => {
          return await RencanaService.list(query, user.role_kode);
        },
        { query: RencanaQuery }
      )
      .get(
        "/:id/riwayat",
        async ({ params }) => {
          const data = await RencanaService.listRiwayat(params.id);
          return { data };
        },
        { params: RencanaIdParams }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("rencana", "C"))
      .post(
        "/",
        async ({ body, user, set }) => {
          const data = await RencanaService.create(body, user);
          set.status = 201;
          return { data };
        },
        { body: CreateRencanaBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("rencana", "U"))
      .put(
        "/:id",
        async ({ params, body, user }) => {
          const data = await RencanaService.update(params.id, body, user);
          return { data };
        },
        { params: RencanaIdParams, body: UpdateRencanaBody }
      )
      .delete(
        "/:id",
        async ({ params, user }) => {
          await RencanaService.remove(params.id, user);
          return { data: "OK" };
        },
        { params: RencanaIdParams }
      )
      .post(
        "/:id/ajukan",
        async ({ params, user }) => {
          const data = await RencanaService.ajukan(params.id, user);
          return { data };
        },
        { params: RencanaIdParams }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("rencana", "V"))
      .post(
        "/:id/verifikasi",
        async ({ params, body, user }) => {
          const data = await RencanaService.sekelVerify(
            params.id,
            "DIVERIFIKASI",
            body.catatan,
            user
          );
          return { data };
        },
        { params: RencanaIdParams, body: RencanaApproveBody }
      )
      .post(
        "/:id/kembalikan",
        async ({ params, body, user }) => {
          const data = await RencanaService.sekelVerify(
            params.id,
            "REVISI",
            body.catatan,
            user
          );
          return { data };
        },
        { params: RencanaIdParams, body: RencanaRejectBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("rencana", "A"))
      .post(
        "/:id/setujui",
        async ({ params, body, user }) => {
          const data = await RencanaService.lurahDecide(
            params.id,
            "DISETUJUI",
            body.catatan,
            user
          );
          return { data };
        },
        { params: RencanaIdParams, body: RencanaApproveBody }
      )
      .post(
        "/:id/revisi",
        async ({ params, body, user }) => {
          const data = await RencanaService.lurahDecide(
            params.id,
            "REVISI",
            body.catatan,
            user
          );
          return { data };
        },
        { params: RencanaIdParams, body: RencanaRejectBody }
      )
      .post(
        "/:id/tolak",
        async ({ params, body, user }) => {
          const data = await RencanaService.lurahDecide(
            params.id,
            "DITOLAK",
            body.catatan,
            user
          );
          return { data };
        },
        { params: RencanaIdParams, body: RencanaRejectBody }
      )
  );
