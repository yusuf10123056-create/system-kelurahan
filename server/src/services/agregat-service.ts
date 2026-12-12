import { eq } from "drizzle-orm";
import { db } from "../application/database";
import type { RoleCode } from "../application/permissions";
import type {
  AgregatRow,
  AnalisisSdmResponse,
  DisabilitasGroups,
  LaporanBulananResponse,
  QuadKwn,
  SdmDimensi,
  TripleCount,
} from "../models/agregat-model";
import {
  keluarga,
  linmas,
  mutasiPenduduk,
  penduduk,
  pendudukSementara,
  pengurus,
  refAgama,
  refDisabilitas,
  refEtnis,
  refGolDarah,
  refHubunganKeluarga,
  refJabatanPengurus,
  refMataPencaharian,
  refPekerjaan,
  refPendidikan,
  refStatusKawin,
  rt,
  rw,
  skKepengurusan,
} from "../schema";

function formatTanggalId(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const parts = isoDate.slice(0, 10).split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function hitungUsia(tglLahirIso: string, refDate: Date = new Date()): number {
  const parts = tglLahirIso.slice(0, 10).split("-").map(Number);
  const y = parts[0] ?? 1970;
  const m = parts[1] ?? 1;
  const d = parts[2] ?? 1;
  let age = refDate.getFullYear() - y;
  const mDiff = refDate.getMonth() + 1 - m;
  if (mDiff < 0 || (mDiff === 0 && refDate.getDate() < d)) {
    age -= 1;
  }
  return Math.max(0, age);
}

function hitungStandarUsiaSekolah(usia: number): string {
  if (usia < 7) return "Belum Usia Sekolah";
  if (usia <= 12) return "Usia SD";
  if (usia <= 15) return "Usia SLTP";
  if (usia <= 18) return "Usia SLTA";
  return "Dewasa / Lulus";
}

function maskNikForRole(nik: string, roleKode: RoleCode): string {
  if (roleKode === "KASI_PEM") return nik;
  if (!nik) return "—";
  return `${nik.slice(0, 6)}**********`;
}

function emptyTriple(): TripleCount {
  return { l: 0, p: 0, t: 0 };
}

function emptyQuad(): QuadKwn {
  return {
    wni: emptyTriple(),
    ket: emptyTriple(),
    wna: emptyTriple(),
    total: emptyTriple(),
  };
}

function addToQuad(
  quad: QuadKwn,
  kwn: string | null | undefined,
  jk: string
) {
  const bucket =
    kwn === "WNI_KET" ? quad.ket : kwn === "WNA" ? quad.wna : quad.wni;
  if (jk === "L") {
    bucket.l += 1;
    quad.total.l += 1;
  } else {
    bucket.p += 1;
    quad.total.p += 1;
  }
  bucket.t += 1;
  quad.total.t += 1;
}

const UMUR_GROUPS = [
  { label: "0 - 04", min: 0, max: 4 },
  { label: "05 - 09", min: 5, max: 9 },
  { label: "10 - 14", min: 10, max: 14 },
  { label: "15 - 19", min: 15, max: 19 },
  { label: "20 - 24", min: 20, max: 24 },
  { label: "25 - 29", min: 25, max: 29 },
  { label: "30 - 34", min: 30, max: 34 },
  { label: "35 - 39", min: 35, max: 39 },
  { label: "40 - 44", min: 40, max: 44 },
  { label: "45 - 49", min: 45, max: 49 },
  { label: "50 - 54", min: 50, max: 54 },
  { label: "55 - 59", min: 55, max: 59 },
  { label: "60 - 64", min: 60, max: 64 },
  { label: "65 - ...", min: 65, max: 200 },
];

const PENDIDIKAN_LABELS = [
  "Tidak/Belum Sekolah",
  "Usia 7 - 45 tahun tidak pernah sekolah",
  "Tidak Tamat SD/sederajat",
  "Sedang TK/Sederajat",
  "Sedang SD/sederajat",
  "Tamat SD/sederajat",
  "Sedang SLTP/sederajat",
  "Tamat SLTP/sederajat",
  "Sedang SLTA/sederajat",
  "Tamat SLTA/sederajat",
  "Sedang D-1/sederajat",
  "Tamat D-1/sederajat",
  "Sedang D-2/sederajat",
  "Tamat D-2/sederajat",
  "Sedang D-3/sederajat",
  "Tamat D-3/sederajat",
  "Sedang D-4/sederajat",
  "Tamat D-4/sederajat",
  "Sedang S-1/sederajat",
  "Tamat S-1/sederajat",
  "Sedang S-2/sederajat",
  "Tamat S-2/sederajat",
  "Sedang S-3/sederajat",
  "Tamat S-3/sederajat",
];

export class AgregatService {
  private static async loadActivePenduduk(filter: {
    rwId?: string;
    rtId?: string;
  }) {
    const [allPenduduk, allKeluarga, allRt] = await Promise.all([
      db.select().from(penduduk).where(eq(penduduk.status_penduduk, "AKTIF")),
      db.select().from(keluarga),
      db.select().from(rt),
    ]);
    const kkMap = new Map(allKeluarga.map((k) => [k.id, k]));
    const rtMap = new Map(allRt.map((r) => [r.id, r]));

    return allPenduduk.filter((p) => {
      const kk = kkMap.get(p.keluarga_id);
      if (!kk) return false;
      if (filter.rtId && kk.rt_id !== filter.rtId) return false;
      if (filter.rwId) {
        const rtRow = rtMap.get(kk.rt_id);
        if (!rtRow || rtRow.rw_id !== filter.rwId) return false;
      }
      return true;
    });
  }

  static async getAnalisisSdm(
    dimensi: SdmDimensi,
    filter: { rwId?: string; rtId?: string; tglAcuan?: string }
  ): Promise<AnalisisSdmResponse> {
    const refDate = filter.tglAcuan ? new Date(filter.tglAcuan) : new Date();
    const aktif = await AgregatService.loadActivePenduduk({
      rwId: filter.rwId,
      rtId: filter.rtId,
    });

    let rows: AgregatRow[] = [];
    let extraNote: string | undefined;
    let disabilitasGroups: DisabilitasGroups | undefined;

    switch (dimensi) {
      case "umur": {
        rows = [
          { key: "lt1", label: "< 1 Tahun", l: 0, p: 0, total: 0 },
          ...Array.from({ length: 60 }, (_, idx) => {
            const age = idx + 1;
            return {
              key: `age-${age}`,
              label: age <= 35 ? `${age} Tahun` : `${age}`,
              l: 0,
              p: 0,
              total: 0,
            };
          }),
          { key: "gt60", label: "> 60 Tahun", l: 0, p: 0, total: 0 },
        ];
        for (const p of aktif) {
          const age = hitungUsia(p.tgl_lahir, refDate);
          const idx = age < 1 ? 0 : age > 60 ? 61 : age;
          const b = rows[idx];
          if (!b) continue;
          if (p.jenis_kelamin === "L") b.l += 1;
          else b.p += 1;
          b.total += 1;
        }
        break;
      }

      case "agama": {
        const masters = await db.select().from(refAgama);
        const sorted = [...masters].sort(
          (a, b) => (a.urutan ?? 999) - (b.urutan ?? 999)
        );
        const map = new Map<string, AgregatRow>();
        for (const m of sorted) {
          map.set(m.id, { key: m.id, label: m.nama, l: 0, p: 0, total: 0 });
        }
        for (const p of aktif) {
          const row = map.get(p.agama_id);
          if (!row) continue;
          if (p.jenis_kelamin === "L") row.l += 1;
          else row.p += 1;
          row.total += 1;
        }
        rows = Array.from(map.values());
        break;
      }

      case "pendidikan": {
        const masters = await db.select().from(refPendidikan);
        rows = PENDIDIKAN_LABELS.map((label, idx) => ({
          key: `pend-${idx + 1}`,
          label,
          l: 0,
          p: 0,
          total: 0,
        }));
        const pendMap = new Map(
          masters.map((m) => [m.id, m.nama.toLowerCase()])
        );
        let usia7sd45TidakSekolah = 0;

        for (const p of aktif) {
          const usia = hitungUsia(p.tgl_lahir, refDate);
          const nama = pendMap.get(p.pendidikan_id) ?? "";
          const isSedang = p.status_sekolah === "SEDANG";
          const isTidakBelum =
            p.status_sekolah === "TIDAK_BELUM" || nama.includes("tidak/belum");

          let bucketIdx = 0;
          if (usia >= 7 && usia <= 45 && isTidakBelum) {
            bucketIdx = 1;
            usia7sd45TidakSekolah += 1;
          } else if (isTidakBelum) {
            bucketIdx = 0;
          } else if (nama.includes("tidak tamat")) {
            bucketIdx = 2;
          } else if (nama.includes("tk")) {
            bucketIdx = 3;
          } else if (nama.includes("sd")) {
            bucketIdx = isSedang ? 4 : 5;
          } else if (nama.includes("sltp") || nama.includes("smp")) {
            bucketIdx = isSedang ? 6 : 7;
          } else if (
            nama.includes("slta") ||
            nama.includes("sma") ||
            nama.includes("smk")
          ) {
            bucketIdx = isSedang ? 8 : 9;
          } else if (nama.includes("d-1") || nama.includes("d1")) {
            bucketIdx = isSedang ? 10 : 11;
          } else if (nama.includes("d-2") || nama.includes("d2")) {
            bucketIdx = isSedang ? 12 : 13;
          } else if (nama.includes("d-3") || nama.includes("d3")) {
            bucketIdx = isSedang ? 14 : 15;
          } else if (nama.includes("d-4") || nama.includes("d4")) {
            bucketIdx = isSedang ? 16 : 17;
          } else if (nama.includes("s-1") || nama.includes("s1")) {
            bucketIdx = isSedang ? 18 : 19;
          } else if (nama.includes("s-2") || nama.includes("s2")) {
            bucketIdx = isSedang ? 20 : 21;
          } else if (nama.includes("s-3") || nama.includes("s3")) {
            bucketIdx = isSedang ? 22 : 23;
          }

          const row = rows[bucketIdx];
          if (row) {
            if (p.jenis_kelamin === "L") row.l += 1;
            else row.p += 1;
            row.total += 1;
          }
        }
        extraNote = `Usia 7–45 tahun tidak/belum pernah sekolah: ${usia7sd45TidakSekolah} jiwa`;
        break;
      }

      case "mata-pencaharian": {
        const [peks, mps] = await Promise.all([
          db.select().from(refPekerjaan),
          db.select().from(refMataPencaharian),
        ]);
        const pekMap = new Map(peks.map((pk) => [pk.id, pk]));
        const mpMap = new Map<string, AgregatRow>();

        for (const mp of [...mps].sort(
          (a, b) => (a.urutan ?? 999) - (b.urutan ?? 999)
        )) {
          const label = mp.nama === "PNS" ? "Pegawai Negeri Sipil" : mp.nama;
          mpMap.set(mp.id, { key: mp.id, label, l: 0, p: 0, total: 0 });
        }

        for (const p of aktif) {
          const pek = pekMap.get(p.pekerjaan_id);
          const mpId = pek?.mata_pencaharian_id;
          if (!mpId) continue;
          const row = mpMap.get(mpId);
          if (!row) continue;
          if (p.jenis_kelamin === "L") row.l += 1;
          else row.p += 1;
          row.total += 1;
        }

        rows = Array.from(mpMap.values()).filter(
          (r) => r.label !== "Lainnya" || r.total > 0
        );
        break;
      }

      case "tenaga-kerja": {
        const peks = await db.select().from(refPekerjaan);
        const pekMap = new Map(peks.map((pk) => [pk.id, pk.nama]));
        const usiaKerja: AgregatRow = {
          key: "usia-15-60",
          label: "Penduduk Usia 15 - 60 tahun",
          l: 0,
          p: 0,
          total: 0,
        };
        const irt: AgregatRow = {
          key: "irt",
          label: "Ibu Rumah Tangga",
          l: 0,
          p: 0,
          total: 0,
        };
        const sedangSekolah: AgregatRow = {
          key: "sedang-sekolah",
          label: "Penduduk Masih Sekolah",
          l: 0,
          p: 0,
          total: 0,
        };

        for (const p of aktif) {
          const usia = hitungUsia(p.tgl_lahir, refDate);
          const inc = (row: AgregatRow) => {
            if (p.jenis_kelamin === "L") row.l += 1;
            else row.p += 1;
            row.total += 1;
          };
          if (usia >= 15 && usia <= 60) inc(usiaKerja);
          const pekNama = (pekMap.get(p.pekerjaan_id) ?? "").toLowerCase();
          if (
            pekNama.includes("ibu rumah tangga") ||
            pekNama.includes("mengurus rumah tangga")
          ) {
            inc(irt);
          }
          if (p.status_sekolah === "SEDANG") inc(sedangSekolah);
        }

        rows = [usiaKerja, irt, sedangSekolah];
        break;
      }

      case "disabilitas": {
        const masters = await db.select().from(refDisabilitas);
        const map = new Map<string, AgregatRow>();
        for (const m of masters) {
          map.set(m.id, { key: m.id, label: m.nama, l: 0, p: 0, total: 0 });
        }
        for (const p of aktif) {
          if (!p.disabilitas_id) continue;
          const row = map.get(p.disabilitas_id);
          if (!row) continue;
          if (p.jenis_kelamin === "L") row.l += 1;
          else row.p += 1;
          row.total += 1;
        }
        rows = Array.from(map.values());

        const buildGroup = (kelompok: "FISIK" | "MENTAL") => {
          const items = masters
            .filter((d) => d.aktif && d.kelompok === kelompok)
            .map(
              (d) =>
                map.get(d.id) ?? {
                  key: d.id,
                  label: d.nama,
                  l: 0,
                  p: 0,
                  total: 0,
                }
            );
          const sub = items.reduce(
            (acc, r) => ({
              l: acc.l + r.l,
              p: acc.p + r.p,
              total: acc.total + r.total,
            }),
            { l: 0, p: 0, total: 0 }
          );
          return { items, sub };
        };

        disabilitasGroups = {
          fisik: buildGroup("FISIK"),
          mental: buildGroup("MENTAL"),
        };
        break;
      }
    }

    const totals = rows.reduce(
      (acc, r) => ({
        l: acc.l + r.l,
        p: acc.p + r.p,
        total: acc.total + r.total,
      }),
      { l: 0, p: 0, total: 0 }
    );

    return {
      dimensi,
      rows,
      extra_note: extraNote,
      disabilitas_groups: disabilitasGroups,
      totals,
    };
  }

  static async getLaporanBulanan(
    params: { bulan?: string; rwId?: string; rtId?: string },
    roleKode: RoleCode
  ): Promise<LaporanBulananResponse> {
    const bulan =
      params.bulan && /^\d{4}-\d{2}$/.test(params.bulan)
        ? params.bulan
        : new Date().toISOString().slice(0, 7);

    const [yr, mo] = bulan.split("-").map(Number);
    const refDate =
      yr && mo ? new Date(yr, mo, 0) : new Date();

    const [
      rwList,
      rtList,
      keluargaList,
      pendudukList,
      sementaraList,
      mutasiList,
      agamaList,
      pendidikanList,
      pekerjaanList,
      mpList,
      pengurusList,
      linmasList,
      jabatanList,
      skList,
      statusKawinList,
      hubunganList,
      etnisList,
      golDarahList,
    ] = await Promise.all([
      db.select().from(rw),
      db.select().from(rt),
      db.select().from(keluarga),
      db.select().from(penduduk),
      db.select().from(pendudukSementara),
      db.select().from(mutasiPenduduk),
      db.select().from(refAgama),
      db.select().from(refPendidikan),
      db.select().from(refPekerjaan),
      db.select().from(refMataPencaharian),
      db.select().from(pengurus),
      db.select().from(linmas),
      db.select().from(refJabatanPengurus),
      db.select().from(skKepengurusan),
      db.select().from(refStatusKawin),
      db.select().from(refHubunganKeluarga),
      db.select().from(refEtnis),
      db.select().from(refGolDarah),
    ]);

    const sortedRw = rwList
      .filter((r) => r.aktif && (!params.rwId || r.id === params.rwId))
      .sort((a, b) => a.no.localeCompare(b.no, undefined, { numeric: true }));

    const kkMap = new Map(keluargaList.map((k) => [k.id, k]));
    const rtMap = new Map(rtList.map((r) => [r.id, r]));
    const rwMap = new Map(rwList.map((r) => [r.id, r]));

    const aktifPenduduk = pendudukList.filter((p) => {
      if (p.status_penduduk !== "AKTIF") return false;
      const kk = kkMap.get(p.keluarga_id);
      if (!kk) return false;
      if (params.rtId && kk.rt_id !== params.rtId) return false;
      if (params.rwId) {
        const rtRow = rtMap.get(kk.rt_id);
        if (!rtRow || rtRow.rw_id !== params.rwId) return false;
      }
      return true;
    });

    // 1. LAMPID
    const lampid = sortedRw.map((rwRow, idx) => {
      const rtsInRw = rtList.filter((r) => r.aktif && r.rw_id === rwRow.id);
      const rtIdSet = new Set(rtsInRw.map((r) => r.id));
      const kksInRw = keluargaList.filter((k) => rtIdSet.has(k.rt_id));
      const kkIdSet = new Set(kksInRw.map((k) => k.id));
      const wargaInRw = pendudukList.filter(
        (p) => p.status_penduduk === "AKTIF" && kkIdSet.has(p.keluarga_id)
      );

      const akhirL = wargaInRw.filter((p) => p.jenis_kelamin === "L").length;
      const akhirP = wargaInRw.filter((p) => p.jenis_kelamin === "P").length;

      const mutInRw = mutasiList.filter((m) => {
        if (!m.tgl_perubahan.startsWith(bulan)) return false;
        const rtRow = rtMap.get(m.rt_id);
        return rtRow?.rw_id === rwRow.id;
      });
      const pendMap = new Map(pendudukList.map((x) => [x.id, x]));
      const countMut = (jenis: "LAHIR" | "MATI" | "PINDAH" | "DATANG") => {
        let l = 0;
        let p = 0;
        for (const m of mutInRw) {
          if (m.jenis !== jenis) continue;
          const pObj = pendMap.get(m.penduduk_id);
          if (pObj?.jenis_kelamin === "P") p += 1;
          else l += 1;
        }
        return { l, p, t: l + p };
      };

      const lahir = countMut("LAHIR");
      const mati = countMut("MATI");
      const pindah = countMut("PINDAH");
      const datang = countMut("DATANG");

      const awalL = Math.max(0, akhirL - lahir.l - datang.l + mati.l + pindah.l);
      const awalP = Math.max(0, akhirP - lahir.p - datang.p + mati.p + pindah.p);

      return {
        no: idx + 1,
        rw: { id: rwRow.id, no: rwRow.no, nama: rwRow.nama },
        jmlRt: rtsInRw.length,
        jmlUmpi: kksInRw.length,
        awal: { l: awalL, p: awalP, t: awalL + awalP },
        lahir,
        mati,
        pindah,
        datang,
        akhir: { l: akhirL, p: akhirP, t: akhirL + akhirP },
      };
    });

    // 2. AGAMA per RW
    const agamaNameMap = new Map(
      agamaList.map((a) => [a.id, a.nama.trim().toLowerCase()])
    );
    const agama = sortedRw.map((rwRow, idx) => {
      const rtsInRw = rtList.filter((r) => r.aktif && r.rw_id === rwRow.id);
      const rtIdSet = new Set(rtsInRw.map((r) => r.id));
      const kksInRw = keluargaList.filter((k) => rtIdSet.has(k.rt_id));
      const kkIdSet = new Set(kksInRw.map((k) => k.id));
      const wargaInRw = pendudukList.filter(
        (p) => p.status_penduduk === "AKTIF" && kkIdSet.has(p.keluarga_id)
      );

      let kkWni = 0;
      let kkKet = 0;
      let kkWna = 0;
      for (const kk of kksInRw) {
        const kepala = wargaInRw.find(
          (w) => w.keluarga_id === kk.id && w.is_kepala
        );
        if (kepala?.kewarganegaraan === "WNI_KET") kkKet += 1;
        else if (kepala?.kewarganegaraan === "WNA") kkWna += 1;
        else kkWni += 1;
      }

      const lk = wargaInRw.filter((p) => p.jenis_kelamin === "L").length;
      const pr = wargaInRw.filter((p) => p.jenis_kelamin === "P").length;

      let islam = 0;
      let kristen = 0;
      let katholik = 0;
      let hindu = 0;
      let budha = 0;
      let lain = 0;
      for (const w of wargaInRw) {
        const nm = agamaNameMap.get(w.agama_id) ?? "";
        if (nm.includes("islam")) islam += 1;
        else if (nm.includes("kristen") || nm.includes("protestan")) kristen += 1;
        else if (nm.includes("katolik") || nm.includes("katholik")) katholik += 1;
        else if (nm.includes("hindu")) hindu += 1;
        else if (nm.includes("buddha") || nm.includes("budha")) budha += 1;
        else lain += 1;
      }

      return {
        no: idx + 1,
        rw: { id: rwRow.id, no: rwRow.no, nama: rwRow.nama },
        jmlRt: rtsInRw.length,
        umpi: { wni: kkWni, ket: kkKet, wna: kkWna, jml: kksInRw.length },
        penduduk: { l: lk, p: pr, t: lk + pr },
        agama: {
          islam,
          kristen,
          katholik,
          hindu,
          budha,
          lain,
          jml: islam + kristen + katholik + hindu + budha + lain,
        },
      };
    });

    // 3. PDMP
    const pendBucketMap = new Map<string, QuadKwn>();
    for (const p of pendidikanList.filter((x) => x.aktif)) {
      pendBucketMap.set(p.id, emptyQuad());
    }
    const pekToMp = new Map(
      pekerjaanList.map((pk) => [pk.id, pk.mata_pencaharian_id])
    );
    const mpBucketMap = new Map<string, QuadKwn>();
    for (const mp of mpList.filter((x) => x.aktif)) {
      mpBucketMap.set(mp.id, emptyQuad());
    }

    for (const w of aktifPenduduk) {
      const pBucket = pendBucketMap.get(w.pendidikan_id);
      if (pBucket) addToQuad(pBucket, w.kewarganegaraan, w.jenis_kelamin);

      const mpId = pekToMp.get(w.pekerjaan_id);
      const mpBucket = mpId ? mpBucketMap.get(mpId) : undefined;
      if (mpBucket) addToQuad(mpBucket, w.kewarganegaraan, w.jenis_kelamin);
    }

    const pdmp = {
      pendRows: pendidikanList
        .filter((x) => x.aktif)
        .sort((a, b) => (a.urutan ?? 999) - (b.urutan ?? 999))
        .map((p, i) => ({
          no: i + 1,
          label: p.nama,
          quad: pendBucketMap.get(p.id) ?? emptyQuad(),
        })),
      mpRows: mpList
        .filter((x) => x.aktif)
        .sort((a, b) => (a.urutan ?? 999) - (b.urutan ?? 999))
        .map((mp, i) => ({
          no: i + 1,
          label: mp.nama,
          quad: mpBucketMap.get(mp.id) ?? emptyQuad(),
        })),
    };

    // 4. UMUR
    const umur = UMUR_GROUPS.map((g, i) => ({
      no: i + 1,
      label: g.label,
      min: g.min,
      max: g.max,
      quad: emptyQuad(),
    }));
    for (const w of aktifPenduduk) {
      const age = hitungUsia(w.tgl_lahir, refDate);
      const target = umur.find((r) => age >= r.min && age <= r.max);
      if (target) addToQuad(target.quad, w.kewarganegaraan, w.jenis_kelamin);
    }

    // 5. PERKEMBANGAN
    const perkembangan = sortedRw.map((rwRow, idx) => {
      const rtsInRw = rtList.filter(
        (r) =>
          r.aktif && r.rw_id === rwRow.id && (!params.rtId || r.id === params.rtId)
      );
      const rtIdSet = new Set(rtsInRw.map((r) => r.id));
      const kkIds = new Set(
        keluargaList.filter((k) => rtIdSet.has(k.rt_id)).map((k) => k.id)
      );
      const tetap = pendudukList.filter(
        (p) => p.status_penduduk === "AKTIF" && kkIds.has(p.keluarga_id)
      );
      const sem = sementaraList.filter((s) => rtIdSet.has(s.rt_id));

      const tetapL = tetap.filter((p) => p.jenis_kelamin === "L").length;
      const tetapP = tetap.filter((p) => p.jenis_kelamin === "P").length;

      const countSem = (
        kat: "DALAM_KOTA" | "LUAR_KOTA_JABAR" | "LUAR_JABAR"
      ) => {
        const list = sem.filter(
          (s) => (s.kategori_asal ?? "DALAM_KOTA") === kat
        );
        return {
          l: list.filter((s) => s.jenis_kelamin === "L").length,
          p: list.filter((s) => s.jenis_kelamin === "P").length,
        };
      };
      const kota = countSem("DALAM_KOTA");
      const jabar = countSem("LUAR_KOTA_JABAR");
      const luarJabar = countSem("LUAR_JABAR");
      const semJml = sem.length;
      const totalL = tetapL + kota.l + jabar.l + luarJabar.l;
      const totalP = tetapP + kota.p + jabar.p + luarJabar.p;

      return {
        no: idx + 1,
        rw: { id: rwRow.id, no: rwRow.no, nama: rwRow.nama },
        tetap: { l: tetapL, p: tetapP, t: tetapL + tetapP },
        kota,
        jabar,
        luarJabar,
        semJml,
        total: { l: totalL, p: totalP, t: totalL + totalP },
      };
    });

    // 6. A.1 & A.2
    const kawinLabelMap = new Map(statusKawinList.map((i) => [i.id, i.nama]));
    const agamaLabelMap = new Map(agamaList.map((i) => [i.id, i.nama]));
    const pendLabelMap = new Map(pendidikanList.map((i) => [i.id, i.nama]));
    const pekLabelMap = new Map(pekerjaanList.map((i) => [i.id, i.nama]));
    const hubLabelMap = new Map(hubunganList.map((i) => [i.id, i.nama]));
    const etnisLabelMap = new Map(etnisList.map((i) => [i.id, i.nama]));
    const goldarLabelMap = new Map(golDarahList.map((i) => [i.id, i.nama]));

    const kepalaMap = new Map<string, (typeof pendudukList)[number]>();
    for (const p of pendudukList) {
      if (p.is_kepala || (!kepalaMap.has(p.keluarga_id) && p.no_urut === 1)) {
        kepalaMap.set(p.keluarga_id, p);
      }
    }

    const a1 = aktifPenduduk.map((p, i) => {
      const kk = kkMap.get(p.keluarga_id);
      const rtRow = kk ? rtMap.get(kk.rt_id) : undefined;
      const rwRow = rtRow ? rwMap.get(rtRow.rw_id) : undefined;
      const kepala = kepalaMap.get(p.keluarga_id);
      const usia = hitungUsia(p.tgl_lahir, refDate);
      return {
        no: i + 1,
        tglUpdate: p.tgl_update ? formatTanggalId(p.tgl_update) : "—",
        rt: rtRow ? `RT ${rtRow.no}` : "—",
        rw: rwRow ? `RW ${rwRow.no}` : "—",
        alamat: kk?.alamat ?? "—",
        kodeKeluarga: kk?.no_kk ?? "—",
        noUrutKeluarga: p.no_urut,
        namaKepala: kepala?.nama ?? "—",
        namaAnggota: p.nama,
        nik: maskNikForRole(p.nik, roleKode),
        hubungan: hubLabelMap.get(p.hubungan_id) ?? "—",
        status: kawinLabelMap.get(p.status_kawin_id) ?? "—",
        tglKawin: p.tgl_kawin ? formatTanggalId(p.tgl_kawin) : "—",
        jk: p.jenis_kelamin,
        tempatLahir: p.tempat_lahir,
        tglLahir: formatTanggalId(p.tgl_lahir),
        ttl: `${p.tempat_lahir}, ${formatTanggalId(p.tgl_lahir)}`,
        usia,
        agama: agamaLabelMap.get(p.agama_id) ?? "—",
        etnis: p.etnis_id ? etnisLabelMap.get(p.etnis_id) ?? "—" : "—",
        pendidikan: pendLabelMap.get(p.pendidikan_id) ?? "—",
        standarUsiaSekolah: hitungStandarUsiaSekolah(usia),
        pekerjaan: pekLabelMap.get(p.pekerjaan_id) ?? "—",
        golDarah: p.gol_darah_id
          ? goldarLabelMap.get(p.gol_darah_id) ?? "—"
          : "—",
        nmAyah: p.nama_ayah || "—",
        nmIbu: p.nama_ibu || "—",
        tglKk: kk?.tgl_kk ? formatTanggalId(kk.tgl_kk) : "—",
      };
    });

    const a2 = sementaraList
      .filter((s) => {
        const rtRow = rtMap.get(s.rt_id);
        if (params.rwId && rtRow?.rw_id !== params.rwId) return false;
        if (params.rtId && s.rt_id !== params.rtId) return false;
        return true;
      })
      .map((s, i) => {
        const kat = s.kategori_asal ?? "DALAM_KOTA";
        return {
          no: i + 1,
          nama: s.nama,
          jk: s.jenis_kelamin,
          ttl: `${s.tempat_lahir}, ${formatTanggalId(s.tgl_lahir)}`,
          status: kawinLabelMap.get(s.status_kawin_id) ?? "—",
          agama: agamaLabelMap.get(s.agama_id) ?? "—",
          pendidikan: pendLabelMap.get(s.pendidikan_id) ?? "—",
          pekerjaan: pekLabelMap.get(s.pekerjaan_id) ?? "—",
          kedudukan: s.kedudukan,
          asal: s.asal_daerah,
          dalamKota: kat === "DALAM_KOTA" ? "Yes" : "No",
          luarKotaJabar: kat === "LUAR_KOTA_JABAR" ? "Yes" : "No",
          luarJabar: kat === "LUAR_JABAR" ? "Yes" : "No",
          tglMulai: formatTanggalId(s.mulai_tinggal),
          dokumentasi: s.dokumentasi_url ?? "—",
          maksud: s.maksud_tujuan,
        };
      });

    // 7. Pengurus & Linmas
    const jabMap = new Map(jabatanList.map((i) => [i.id, i.nama]));
    const skMap = new Map(skList.map((s) => [s.id, s]));

    const pengurusEntries = pengurusList
      .filter((p) => {
        if (!p.aktif) return false;
        if (params.rwId && p.rw_id !== params.rwId) return false;
        if (params.rtId && p.rt_id !== params.rtId) return false;
        return true;
      })
      .map((p) => {
        const rwRow = rwMap.get(p.rw_id);
        const rtRow = p.rt_id ? rtMap.get(p.rt_id) : undefined;
        const skRow = p.sk_id ? skMap.get(p.sk_id) : undefined;
        return {
          nama: p.nama,
          jk: p.jenis_kelamin,
          ttl: "—",
          status: "—",
          agama: "—",
          pendidikan: "—",
          pekerjaan: "—",
          alamatRtRw: `${p.alamat} (${rtRow ? `RT ${rtRow.no} / ` : ""}RW ${rwRow?.no ?? "—"})`,
          jabatan: `${jabMap.get(p.jabatan_id) ?? "Pengurus"} ${rtRow ? "RT" : "RW"}`,
          masaBakti: skRow ? formatTanggalId(skRow.masa_bakti_akhir) : "—",
          foto: "—",
        };
      });

    const linmasEntries = linmasList
      .filter((l) => {
        if (!l.aktif) return false;
        if (params.rwId && l.rw_id !== params.rwId) return false;
        if (params.rtId && l.rt_id !== params.rtId) return false;
        return true;
      })
      .map((l) => {
        const rwRow = rwMap.get(l.rw_id);
        const rtRow = l.rt_id ? rtMap.get(l.rt_id) : undefined;
        return {
          nama: l.nama,
          jk: l.jenis_kelamin,
          ttl: `${l.tempat_lahir}, ${formatTanggalId(l.tgl_lahir)}`,
          status: kawinLabelMap.get(l.status_kawin_id) ?? "—",
          agama: agamaLabelMap.get(l.agama_id) ?? "—",
          pendidikan: pendLabelMap.get(l.pendidikan_id) ?? "—",
          pekerjaan: pekLabelMap.get(l.pekerjaan_id) ?? "—",
          alamatRtRw: `${l.alamat} (${rtRow ? `RT ${rtRow.no} / ` : ""}RW ${rwRow?.no ?? "—"})`,
          jabatan: l.jabatan,
          masaBakti: formatTanggalId(l.masa_bakti_akhir),
          foto: l.foto_url ?? "—",
        };
      });

    const pengurus_linmas = [...pengurusEntries, ...linmasEntries].map(
      (item, idx) => ({
        no: idx + 1,
        ...item,
      })
    );

    // 8. Profil RW
    const profil_rw = sortedRw.map((rwRow) => {
      const rtsInRw = rtList.filter((r) => r.aktif && r.rw_id === rwRow.id);
      const rtIdSet = new Set(rtsInRw.map((r) => r.id));
      const kksInRw = keluargaList.filter((k) => rtIdSet.has(k.rt_id));
      const kkIds = new Set(kksInRw.map((k) => k.id));
      const wargaInRw = pendudukList.filter(
        (p) => p.status_penduduk === "AKTIF" && kkIds.has(p.keluarga_id)
      );
      const semInRw = sementaraList.filter((s) => rtIdSet.has(s.rt_id));
      const pengInRw = pengurusList.filter(
        (p) => p.aktif && p.rw_id === rwRow.id
      );

      return {
        rw: { id: rwRow.id, no: rwRow.no, nama: rwRow.nama },
        jmlRt: rtsInRw.length,
        jmlKk: kksInRw.length,
        pendudukTetap: wargaInRw.length,
        pendudukSementara: semInRw.length,
        pengurusRw: pengInRw.length,
      };
    });

    return {
      bulan,
      a1,
      a2,
      pengurus_linmas,
      lampid,
      agama,
      pdmp,
      umur,
      perkembangan,
      profil_rw,
    };
  }
}
