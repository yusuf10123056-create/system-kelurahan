import { Elysia } from "elysia";
import { requirePermission } from "../middleware/permission-middleware";
import {
  CreateSuratKeluarBody,
  SuratKeluarIdParams,
  SuratKeluarQuery,
} from "../models/surat-keluar-model";
import { SuratKeluarService } from "../services/surat-keluar-service";

export const suratKeluarController = new Elysia({
  prefix: "/api/surat-keluar",
})
  .use(
    new Elysia()
      .use(requirePermission("surat_keluar", "R"))
      .get(
        "/",
        async ({ query }) => {
          return await SuratKeluarService.list(query);
        },
        { query: SuratKeluarQuery }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("surat_keluar", "C"))
      .post(
        "/",
        async ({ body, user, set }) => {
          const data = await SuratKeluarService.create(body, user);
          set.status = 201;
          return { data };
        },
        { body: CreateSuratKeluarBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("surat_keluar", "U"))
      .post(
        "/:id/terkirim",
        async ({ params, user }) => {
          const data = await SuratKeluarService.markSent(params.id, user);
          return { data };
        },
        { params: SuratKeluarIdParams }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("surat_keluar", "D"))
      .delete(
        "/:id",
        async ({ params, user }) => {
          await SuratKeluarService.remove(params.id, user);
          return { data: "OK" };
        },
        { params: SuratKeluarIdParams }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("surat_keluar", "A"))
      .post(
        "/:id/setujui",
        async ({ params, user }) => {
          const data = await SuratKeluarService.lurahDecide(
            params.id,
            "DISETUJUI",
            user
          );
          return { data };
        },
        { params: SuratKeluarIdParams }
      )
      .post(
        "/:id/tolak",
        async ({ params, user }) => {
          const data = await SuratKeluarService.lurahDecide(
            params.id,
            "DITOLAK",
            user
          );
          return { data };
        },
        { params: SuratKeluarIdParams }
      )
  );
