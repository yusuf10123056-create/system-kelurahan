import { Elysia } from "elysia";
import { requirePermission } from "../middleware/permission-middleware";
import {
  CreateMutasiBody,
  CreatePendudukBody,
  IdParams,
  MutasiQuery,
  PendudukListQuery,
  PendudukSementaraQuery,
  UpdatePendudukBody,
  UpsertPendudukSementaraBody,
} from "../models/kependudukan-model";
import { KependudukanService } from "../services/kependudukan-service";

export const kependudukanController = new Elysia({ prefix: "/api" })
  .use(
    new Elysia()
      .use(requirePermission("kependudukan", "R"))
      .get("/keluarga", async () => {
        const data = await KependudukanService.listKeluarga();
        return { data };
      })
      .get(
        "/penduduk",
        async ({ query, user }) => {
          return await KependudukanService.listPenduduk(query, user.role_kode);
        },
        { query: PendudukListQuery }
      )
      .get(
        "/penduduk-sementara",
        async ({ query, user }) => {
          const data = await KependudukanService.listSementara(
            query,
            user.role_kode
          );
          return { data };
        },
        { query: PendudukSementaraQuery }
      )
      .get(
        "/mutasi-penduduk",
        async ({ query, user }) => {
          const data = await KependudukanService.listMutasi(
            query,
            user.role_kode
          );
          return { data };
        },
        { query: MutasiQuery }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("kependudukan", "C"))
      .post(
        "/penduduk",
        async ({ body, user, set }) => {
          const data = await KependudukanService.createPenduduk(body, user);
          set.status = 201;
          return { data };
        },
        { body: CreatePendudukBody }
      )
      .post(
        "/penduduk-sementara",
        async ({ body, user, set }) => {
          const data = await KependudukanService.createSementara(body, user);
          set.status = 201;
          return { data };
        },
        { body: UpsertPendudukSementaraBody }
      )
      .post(
        "/mutasi-penduduk",
        async ({ body, user, set }) => {
          const data = await KependudukanService.createMutasi(body, user);
          set.status = 201;
          return { data };
        },
        { body: CreateMutasiBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("kependudukan", "U"))
      .put(
        "/penduduk/:id",
        async ({ params, body, user }) => {
          const data = await KependudukanService.updatePenduduk(
            params.id,
            body,
            user
          );
          return { data };
        },
        { params: IdParams, body: UpdatePendudukBody }
      )
      .put(
        "/penduduk-sementara/:id",
        async ({ params, body, user }) => {
          const data = await KependudukanService.updateSementara(
            params.id,
            body,
            user
          );
          return { data };
        },
        { params: IdParams, body: UpsertPendudukSementaraBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("kependudukan", "D"))
      .delete(
        "/penduduk/:id",
        async ({ params, user }) => {
          await KependudukanService.removePenduduk(params.id, user);
          return { data: "OK" };
        },
        { params: IdParams }
      )
      .delete(
        "/penduduk-sementara/:id",
        async ({ params, user }) => {
          await KependudukanService.removeSementara(params.id, user);
          return { data: "OK" };
        },
        { params: IdParams }
      )
      .delete(
        "/mutasi-penduduk/:id",
        async ({ params, user }) => {
          await KependudukanService.removeMutasi(params.id, user);
          return { data: "OK" };
        },
        { params: IdParams }
      )
  );
