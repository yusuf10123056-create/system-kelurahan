import { Elysia } from "elysia";
import { requirePermission } from "../middleware/permission-middleware";
import {
  CreateLaporanBody,
  KembalikanLaporanBody,
  LaporanKasiIdParams,
  LaporanKasiQuery,
} from "../models/laporan-kasi-model";
import { LaporanKasiService } from "../services/laporan-kasi-service";

export const laporanKasiController = new Elysia({
  prefix: "/api/laporan-kasi",
})
  .use(
    new Elysia()
      .use(requirePermission("laporan_kasi", "R"))
      .get(
        "/",
        async ({ query }) => {
          return await LaporanKasiService.list(query);
        },
        { query: LaporanKasiQuery }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("laporan_kasi", "C"))
      .post(
        "/",
        async ({ body, user, set }) => {
          const data = await LaporanKasiService.create(body, user);
          set.status = 201;
          return { data };
        },
        { body: CreateLaporanBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("laporan_kasi", "U"))
      .post(
        "/:id/kirim",
        async ({ params, user }) => {
          const data = await LaporanKasiService.kirim(params.id, user);
          return { data };
        },
        { params: LaporanKasiIdParams }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("laporan_kasi", "A"))
      .post(
        "/:id/terima",
        async ({ params, user }) => {
          const data = await LaporanKasiService.terima(params.id, user);
          return { data };
        },
        { params: LaporanKasiIdParams }
      )
      .post(
        "/:id/kembalikan",
        async ({ params, body, user }) => {
          const data = await LaporanKasiService.kembalikan(
            params.id,
            body.catatan_lurah,
            user
          );
          return { data };
        },
        { params: LaporanKasiIdParams, body: KembalikanLaporanBody }
      )
  );
