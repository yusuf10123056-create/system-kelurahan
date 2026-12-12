import { Elysia } from "elysia";
import { requirePermission } from "../middleware/permission-middleware";
import {
  KejadianIdParams,
  KejadianQuery,
  LayananIdParams,
  LayananQuery,
  ProyekIdParams,
  ProyekQuery,
  UpsertKejadianBody,
  UpsertLayananBody,
  UpsertProyekBody,
} from "../models/administrasi-model";
import { AdministrasiService } from "../services/administrasi-service";

export const administrasiController = new Elysia({ prefix: "/api" })
  .use(
    new Elysia()
      .use(requirePermission("layanan", "R"))
      .get(
        "/layanan",
        async ({ query, user }) => {
          const data = await AdministrasiService.listLayanan(
            query,
            user.role_kode
          );
          return { data };
        },
        { query: LayananQuery }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("layanan", "C"))
      .post(
        "/layanan",
        async ({ body, user, set }) => {
          const data = await AdministrasiService.createLayanan(body, user);
          set.status = 201;
          return { data };
        },
        { body: UpsertLayananBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("layanan", "U"))
      .put(
        "/layanan/:id",
        async ({ params, body, user }) => {
          const data = await AdministrasiService.updateLayanan(
            params.id,
            body,
            user
          );
          return { data };
        },
        { params: LayananIdParams, body: UpsertLayananBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("layanan", "D"))
      .delete(
        "/layanan/:id",
        async ({ params, user }) => {
          await AdministrasiService.removeLayanan(params.id, user);
          return { data: "OK" };
        },
        { params: LayananIdParams }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("trantibum", "R"))
      .get(
        "/buku-kejadian",
        async ({ query }) => {
          const data = await AdministrasiService.listKejadian(query);
          return { data };
        },
        { query: KejadianQuery }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("trantibum", "C"))
      .post(
        "/buku-kejadian",
        async ({ body, user, set }) => {
          const data = await AdministrasiService.createKejadian(body, user);
          set.status = 201;
          return { data };
        },
        { body: UpsertKejadianBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("trantibum", "U"))
      .put(
        "/buku-kejadian/:id",
        async ({ params, body, user }) => {
          const data = await AdministrasiService.updateKejadian(
            params.id,
            body,
            user
          );
          return { data };
        },
        { params: KejadianIdParams, body: UpsertKejadianBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("trantibum", "D"))
      .delete(
        "/buku-kejadian/:id",
        async ({ params, user }) => {
          await AdministrasiService.removeKejadian(params.id, user);
          return { data: "OK" };
        },
        { params: KejadianIdParams }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("potensi_sendiri", "R"))
      .get(
        "/proyek",
        async ({ query }) => {
          const data = await AdministrasiService.listProyek(query);
          return { data };
        },
        { query: ProyekQuery }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("potensi_sendiri", "C"))
      .post(
        "/proyek",
        async ({ body, user, set }) => {
          const data = await AdministrasiService.createProyek(body, user);
          set.status = 201;
          return { data };
        },
        { body: UpsertProyekBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("potensi_sendiri", "U"))
      .put(
        "/proyek/:id",
        async ({ params, body, user }) => {
          const data = await AdministrasiService.updateProyek(
            params.id,
            body,
            user
          );
          return { data };
        },
        { params: ProyekIdParams, body: UpsertProyekBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("potensi_sendiri", "D"))
      .delete(
        "/proyek/:id",
        async ({ params, user }) => {
          await AdministrasiService.removeProyek(params.id, user);
          return { data: "OK" };
        },
        { params: ProyekIdParams }
      )
  );
