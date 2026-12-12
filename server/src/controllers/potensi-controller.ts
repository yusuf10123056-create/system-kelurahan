import { Elysia } from "elysia";
import { requirePermission } from "../middleware/permission-middleware";
import {
  CreateIndikatorBody,
  CreatePeriodeBody,
  IndikatorIdParams,
  LogPotensiAuditBody,
  PeriodeIdParams,
  PotensiKatalogQuery,
  PotensiNilaiQuery,
  ToggleIndikatorStatusBody,
  UpdateIndikatorBody,
  UpsertPotensiNilaiBody,
} from "../models/potensi-model";
import { PotensiService } from "../services/potensi-service";

export const potensiController = new Elysia({ prefix: "/api/potensi" })
  .use(
    new Elysia()
      .use(requirePermission("potensi_lain", "R"))
      .get("/periode", async () => {
        const data = await PotensiService.listPeriode();
        return { data };
      })
      .get(
        "/nilai",
        async ({ query }) => {
          const data = await PotensiService.getNilaiBundle(query);
          return { data };
        },
        { query: PotensiNilaiQuery }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("katalog_indikator", "R"))
      .get(
        "/katalog",
        async ({ query }) => {
          const data = await PotensiService.listKatalog(query);
          return { data };
        },
        { query: PotensiKatalogQuery }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("potensi_sendiri", "V"))
      .post(
        "/periode",
        async ({ body, user, set }) => {
          const data = await PotensiService.createPeriode(body, user);
          set.status = 201;
          return { data };
        },
        { body: CreatePeriodeBody }
      )
      .post(
        "/periode/:id/kunci",
        async ({ params, user }) => {
          const data = await PotensiService.setPeriodeStatus(
            params.id,
            "DIKUNCI",
            user
          );
          return { data };
        },
        { params: PeriodeIdParams }
      )
      .post(
        "/periode/:id/buka",
        async ({ params, user }) => {
          const data = await PotensiService.setPeriodeStatus(
            params.id,
            "TERBUKA",
            user
          );
          return { data };
        },
        { params: PeriodeIdParams }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("katalog_indikator", "C"))
      .post("/katalog/seed-standar", async ({ user }) => {
        const data = await PotensiService.seedKatalogStandar(user);
        return { data };
      })
      .post(
        "/katalog",
        async ({ body, user, set }) => {
          const data = await PotensiService.createIndikator(body, user);
          set.status = 201;
          return { data };
        },
        { body: CreateIndikatorBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("katalog_indikator", "U"))
      .put(
        "/katalog/:id",
        async ({ params, body, user }) => {
          const data = await PotensiService.updateIndikator(
            params.id,
            body,
            user
          );
          return { data };
        },
        { params: IndikatorIdParams, body: UpdateIndikatorBody }
      )
      .patch(
        "/katalog/:id/status",
        async ({ params, body, user }) => {
          const data = await PotensiService.toggleIndikatorStatus(
            params.id,
            body.aktif,
            user
          );
          return { data };
        },
        { params: IndikatorIdParams, body: ToggleIndikatorStatusBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("potensi_sendiri", "U"))
      .put(
        "/nilai",
        async ({ body, user }) => {
          const data = await PotensiService.upsertNilai(body, user);
          return { data };
        },
        { body: UpsertPotensiNilaiBody }
      )
      .post(
        "/audit",
        async ({ body, user }) => {
          const data = await PotensiService.logPotensiAudit(
            body.keterangan,
            user
          );
          return { data };
        },
        { body: LogPotensiAuditBody }
      )
  );
