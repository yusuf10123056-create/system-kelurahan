import { Elysia } from "elysia";
import { requirePermission } from "../middleware/permission-middleware";
import {
  CreateDisposisiBody,
  CreateSuratMasukBody,
  SuratMasukIdParams,
  SuratMasukQuery,
} from "../models/surat-masuk-model";
import { SuratMasukService } from "../services/surat-masuk-service";

export const suratMasukController = new Elysia({ prefix: "/api/surat-masuk" })
  .use(
    new Elysia()
      .use(requirePermission("surat_masuk", "R"))
      .get(
        "/",
        async ({ query }) => {
          return await SuratMasukService.list(query);
        },
        { query: SuratMasukQuery }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("surat_masuk", "C"))
      .post(
        "/",
        async ({ body, user, set }) => {
          const data = await SuratMasukService.create(body, user);
          set.status = 201;
          return { data };
        },
        { body: CreateSuratMasukBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("surat_masuk", "D"))
      .delete(
        "/:id",
        async ({ params, user }) => {
          await SuratMasukService.remove(params.id, user);
          return { data: "OK" };
        },
        { params: SuratMasukIdParams }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("surat_masuk", "A"))
      .post(
        "/:id/disposisi",
        async ({ params, body, user }) => {
          const data = await SuratMasukService.createDisposisi(
            params.id,
            body,
            user
          );
          return { data };
        },
        { params: SuratMasukIdParams, body: CreateDisposisiBody }
      )
  );
