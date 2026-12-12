import { Elysia } from "elysia";
import { requirePermission } from "../middleware/permission-middleware";
import {
  BulkCreateRtBody,
  CreateRtBody,
  CreateRwBody,
  RtIdParams,
  RtQuery,
  RwIdParams,
  RwQuery,
  ToggleWilayahStatusBody,
  UpdateRtBody,
  UpdateRwBody,
} from "../models/wilayah-model";
import { WilayahService } from "../services/wilayah-service";

export const wilayahController = new Elysia({ prefix: "/api" })
  .use(
    new Elysia()
      .use(requirePermission("master_wilayah", "R"))
      .get(
        "/rw",
        async ({ query }) => {
          return await WilayahService.listRw(query);
        },
        { query: RwQuery }
      )
      .get(
        "/rt",
        async ({ query }) => {
          return await WilayahService.listRt(query);
        },
        { query: RtQuery }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("master_wilayah", "C"))
      .post(
        "/rw",
        async ({ body, user, set }) => {
          const data = await WilayahService.createRw(body, user);
          set.status = 201;
          return { data };
        },
        { body: CreateRwBody }
      )
      .post(
        "/rt",
        async ({ body, user, set }) => {
          const data = await WilayahService.createRt(body, user);
          set.status = 201;
          return { data };
        },
        { body: CreateRtBody }
      )
      .post(
        "/rt/bulk",
        async ({ body, user, set }) => {
          const data = await WilayahService.bulkCreateRt(body, user);
          set.status = 201;
          return { data };
        },
        { body: BulkCreateRtBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("master_wilayah", "U"))
      .put(
        "/rw/:id",
        async ({ params, body, user }) => {
          const data = await WilayahService.updateRw(params.id, body, user);
          return { data };
        },
        { params: RwIdParams, body: UpdateRwBody }
      )
      .patch(
        "/rw/:id/status",
        async ({ params, body, user }) => {
          const data = await WilayahService.toggleRwStatus(
            params.id,
            body.aktif,
            user
          );
          return { data };
        },
        { params: RwIdParams, body: ToggleWilayahStatusBody }
      )
      .put(
        "/rt/:id",
        async ({ params, body, user }) => {
          const data = await WilayahService.updateRt(params.id, body, user);
          return { data };
        },
        { params: RtIdParams, body: UpdateRtBody }
      )
      .patch(
        "/rt/:id/status",
        async ({ params, body, user }) => {
          const data = await WilayahService.toggleRtStatus(
            params.id,
            body.aktif,
            user
          );
          return { data };
        },
        { params: RtIdParams, body: ToggleWilayahStatusBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("master_wilayah", "D"))
      .delete(
        "/rw/:id",
        async ({ params, user }) => {
          await WilayahService.removeRw(params.id, user);
          return { data: "OK" };
        },
        { params: RwIdParams }
      )
      .delete(
        "/rt/:id",
        async ({ params, user }) => {
          await WilayahService.removeRt(params.id, user);
          return { data: "OK" };
        },
        { params: RtIdParams }
      )
  );
