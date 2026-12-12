import { Elysia } from "elysia";
import type { RoleCode } from "../application/permissions";
import { requirePermission } from "../middleware/permission-middleware";
import {
  AgregatSdmQuery,
  AgregatWilayahQuery,
  LaporanBulananQuery,
  type SdmDimensi,
} from "../models/agregat-model";
import { AgregatService } from "../services/agregat-service";

export const agregatController = new Elysia({ prefix: "/api" })
  .use(requirePermission("laporan_turunan", "R"))
  .get(
    "/agregat/sdm",
    async ({ query }) => {
      const dimensi: SdmDimensi = query.dimensi ?? "umur";
      const data = await AgregatService.getAnalisisSdm(dimensi, {
        rwId: query.rw_id,
        rtId: query.rt_id,
        tglAcuan: query.tgl_acuan,
      });
      return { data };
    },
    { query: AgregatSdmQuery }
  )
  .get(
    "/agregat/umur",
    async ({ query }) => {
      const data = await AgregatService.getAnalisisSdm("umur", {
        rwId: query.rw_id,
        rtId: query.rt_id,
        tglAcuan: query.tgl_acuan,
      });
      return { data };
    },
    { query: AgregatWilayahQuery }
  )
  .get(
    "/agregat/pendidikan",
    async ({ query }) => {
      const data = await AgregatService.getAnalisisSdm("pendidikan", {
        rwId: query.rw_id,
        rtId: query.rt_id,
        tglAcuan: query.tgl_acuan,
      });
      return { data };
    },
    { query: AgregatWilayahQuery }
  )
  .get(
    "/agregat/disabilitas",
    async ({ query }) => {
      const data = await AgregatService.getAnalisisSdm("disabilitas", {
        rwId: query.rw_id,
        rtId: query.rt_id,
        tglAcuan: query.tgl_acuan,
      });
      return { data };
    },
    { query: AgregatWilayahQuery }
  )
  .get(
    "/agregat/tenaga-kerja",
    async ({ query }) => {
      const data = await AgregatService.getAnalisisSdm("tenaga-kerja", {
        rwId: query.rw_id,
        rtId: query.rt_id,
        tglAcuan: query.tgl_acuan,
      });
      return { data };
    },
    { query: AgregatWilayahQuery }
  )
  .get(
    "/agregat/mata-pencaharian",
    async ({ query }) => {
      const data = await AgregatService.getAnalisisSdm("mata-pencaharian", {
        rwId: query.rw_id,
        rtId: query.rt_id,
        tglAcuan: query.tgl_acuan,
      });
      return { data };
    },
    { query: AgregatWilayahQuery }
  )
  .get(
    "/agregat/agama",
    async ({ query }) => {
      const data = await AgregatService.getAnalisisSdm("agama", {
        rwId: query.rw_id,
        rtId: query.rt_id,
        tglAcuan: query.tgl_acuan,
      });
      return { data };
    },
    { query: AgregatWilayahQuery }
  )
  .get(
    "/laporan/bulanan-penduduk",
    async ({ query, role }) => {
      const data = await AgregatService.getLaporanBulanan(
        {
          bulan: query.bulan,
          rwId: query.rw_id,
          rtId: query.rt_id,
        },
        role.kode as RoleCode
      );
      return { data };
    },
    { query: LaporanBulananQuery }
  );
