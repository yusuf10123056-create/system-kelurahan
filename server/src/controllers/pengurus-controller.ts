import { Elysia } from "elysia";
import { requirePermission } from "../middleware/permission-middleware";
import {
  EntityIdParams,
  LinmasQuery,
  PengurusQuery,
  UpsertLinmasBody,
  UpsertPengurusBody,
  UpsertSkBody,
} from "../models/pengurus-model";
import { PengurusService } from "../services/pengurus-service";

export const pengurusController = new Elysia({ prefix: "/api" })
  .use(
    new Elysia()
      .use(requirePermission("pengurus", "R"))
      .get("/sk-kepengurusan", async () => {
        const data = await PengurusService.listSk();
        return { data };
      })
      .get(
        "/pengurus",
        async ({ query }) => {
          const data = await PengurusService.listPengurus(query);
          return { data };
        },
        { query: PengurusQuery }
      )
      .get(
        "/linmas",
        async ({ query, user }) => {
          const data = await PengurusService.listLinmas(query, user.role_kode);
          return { data };
        },
        { query: LinmasQuery }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("pengurus", "C"))
      .post(
        "/sk-kepengurusan",
        async ({ body, user, set }) => {
          const data = await PengurusService.createSk(body, user);
          set.status = 201;
          return { data };
        },
        { body: UpsertSkBody }
      )
      .post(
        "/pengurus",
        async ({ body, user, set }) => {
          const data = await PengurusService.createPengurus(body, user);
          set.status = 201;
          return { data };
        },
        { body: UpsertPengurusBody }
      )
      .post(
        "/linmas",
        async ({ body, user, set }) => {
          const data = await PengurusService.createLinmas(body, user);
          set.status = 201;
          return { data };
        },
        { body: UpsertLinmasBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("pengurus", "U"))
      .put(
        "/sk-kepengurusan/:id",
        async ({ params, body, user }) => {
          const data = await PengurusService.updateSk(params.id, body, user);
          return { data };
        },
        { params: EntityIdParams, body: UpsertSkBody }
      )
      .put(
        "/pengurus/:id",
        async ({ params, body, user }) => {
          const data = await PengurusService.updatePengurus(
            params.id,
            body,
            user
          );
          return { data };
        },
        { params: EntityIdParams, body: UpsertPengurusBody }
      )
      .put(
        "/linmas/:id",
        async ({ params, body, user }) => {
          const data = await PengurusService.updateLinmas(
            params.id,
            body,
            user
          );
          return { data };
        },
        { params: EntityIdParams, body: UpsertLinmasBody }
      )
  )
  .use(
    new Elysia()
      .use(requirePermission("pengurus", "D"))
      .delete(
        "/sk-kepengurusan/:id",
        async ({ params, user }) => {
          await PengurusService.removeSk(params.id, user);
          return { data: "OK" };
        },
        { params: EntityIdParams }
      )
      .delete(
        "/pengurus/:id",
        async ({ params, user }) => {
          await PengurusService.removePengurus(params.id, user);
          return { data: "OK" };
        },
        { params: EntityIdParams }
      )
      .delete(
        "/linmas/:id",
        async ({ params, user }) => {
          await PengurusService.removeLinmas(params.id, user);
          return { data: "OK" };
        },
        { params: EntityIdParams }
      )
  );
