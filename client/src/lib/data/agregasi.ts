import { hitungUsia } from "./kependudukanHelpers";
import type {
  BaseMaster,
  DisabilitasItem,
  KeluargaItem,
  MutasiPendudukItem,
  PekerjaanItem,
  PendidikanItem,
  PendudukItem,
  RtItem,
} from "@/lib/types/models";

export interface AgregasiRow {
  key: string;
  label: string;
  l: number;
  p: number;
  total: number;
}

export interface KonsistensiResult {
  konsisten: boolean;
  totalAktif: number;
  sumUmur: number;
  sumAgama: number;
  sumPendidikan: number;
  sumMataPencaharian: number;
}

export function filterPendudukAktifWilayah(
  pendudukList: PendudukItem[],
  keluargaMap: Map<string, KeluargaItem>,
  rtMap: Map<string, RtItem>,
  filter: { rwId?: string; rtId?: string }
): PendudukItem[] {
  return pendudukList.filter((p) => {
    if (p.status_penduduk !== "AKTIF") return false;
    const kk = keluargaMap.get(p.keluarga_id);
    if (!kk) return false;
    if (filter.rtId && kk.rt_id !== filter.rtId) return false;
    if (filter.rwId) {
      const rt = rtMap.get(kk.rt_id);
      if (!rt || rt.rw_id !== filter.rwId) return false;
    }
    return true;
  });
}

const KELOMPOK_UMUR_5TH = [
  { key: "0-4", label: "0 – 4 tahun", min: 0, max: 4 },
  { key: "5-9", label: "5 – 9 tahun", min: 5, max: 9 },
  { key: "10-14", label: "10 – 14 tahun", min: 10, max: 14 },
  { key: "15-19", label: "15 – 19 tahun", min: 15, max: 19 },
  { key: "20-24", label: "20 – 24 tahun", min: 20, max: 24 },
  { key: "25-29", label: "25 – 29 tahun", min: 25, max: 29 },
  { key: "30-34", label: "30 – 34 tahun", min: 30, max: 34 },
  { key: "35-39", label: "35 – 39 tahun", min: 35, max: 39 },
  { key: "40-44", label: "40 – 44 tahun", min: 40, max: 44 },
  { key: "45-49", label: "45 – 49 tahun", min: 45, max: 49 },
  { key: "50-54", label: "50 – 54 tahun", min: 50, max: 54 },
  { key: "55-59", label: "55 – 59 tahun", min: 55, max: 59 },
  { key: "60+", label: "60 tahun ke atas", min: 60, max: 200 },
];

export function agregasiKelompokUmur(
  aktifList: PendudukItem[],
  refDate: Date = new Date()
): AgregasiRow[] {
  const buckets = KELOMPOK_UMUR_5TH.map((b) => ({
    key: b.key,
    label: b.label,
    l: 0,
    p: 0,
    total: 0,
  }));

  for (const p of aktifList) {
    const usia = hitungUsia(p.tgl_lahir, refDate);
    const idx = KELOMPOK_UMUR_5TH.findIndex(
      (b) => usia >= b.min && usia <= b.max
    );
    const target = buckets[idx >= 0 ? idx : buckets.length - 1];
    if (p.jenis_kelamin === "L") target.l += 1;
    else target.p += 1;
    target.total += 1;
  }

  return buckets;
}

export function agregasiByMaster(
  aktifList: PendudukItem[],
  masters: BaseMaster[],
  getId: (p: PendudukItem) => string | undefined,
  includeEmptyZero = true
): AgregasiRow[] {
  const map = new Map<string, AgregasiRow>();
  if (includeEmptyZero) {
    for (const m of masters) {
      map.set(m.id, { key: m.id, label: m.nama, l: 0, p: 0, total: 0 });
    }
  }

  for (const p of aktifList) {
    const id = getId(p);
    if (!id) continue;
    let row = map.get(id);
    if (!row) {
      const m = masters.find((x) => x.id === id);
      row = {
        key: id,
        label: m?.nama ?? "Tidak Diketahui",
        l: 0,
        p: 0,
        total: 0,
      };
      map.set(id, row);
    }
    if (p.jenis_kelamin === "L") row.l += 1;
    else row.p += 1;
    row.total += 1;
  }

  return Array.from(map.values());
}

export function agregasiPendidikan(
  aktifList: PendudukItem[],
  pendidikanMasters: PendidikanItem[]
): { rows: AgregasiRow[]; usia7sd45TidakSekolah: number } {
  const LABELS = [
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
  const rows: AgregasiRow[] = LABELS.map((label, idx) => ({
    key: `pend-${idx + 1}`,
    label,
    l: 0,
    p: 0,
    total: 0,
  }));
  const pendMap = new Map(pendidikanMasters.map((m) => [m.id, m.nama.toLowerCase()]));

  let usia7sd45TidakSekolah = 0;
  for (const p of aktifList) {
    const usia = hitungUsia(p.tgl_lahir);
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
    if (p.jenis_kelamin === "L") row.l += 1;
    else row.p += 1;
    row.total += 1;
  }

  return { rows, usia7sd45TidakSekolah };
}

export function agregasiMataPencaharian(
  aktifList: PendudukItem[],
  pekerjaanList: PekerjaanItem[],
  mataPencaharianList: BaseMaster[]
): AgregasiRow[] {
  const pekMap = new Map(pekerjaanList.map((pk) => [pk.id, pk]));
  const mpMap = new Map<string, AgregasiRow>();

  for (const mp of [...mataPencaharianList].sort(
    (a, b) => (a.urutan ?? 999) - (b.urutan ?? 999)
  )) {
    const label = mp.nama === "PNS" ? "Pegawai Negeri Sipil" : mp.nama;
    mpMap.set(mp.id, { key: mp.id, label, l: 0, p: 0, total: 0 });
  }

  for (const p of aktifList) {
    const pek = pekMap.get(p.pekerjaan_id);
    const mpId = pek?.mata_pencaharian_id;
    if (!mpId) continue;
    let row = mpMap.get(mpId);
    if (!row) {
      row = { key: mpId, label: "Tidak Terpetakan", l: 0, p: 0, total: 0 };
      mpMap.set(mpId, row);
    }
    if (p.jenis_kelamin === "L") row.l += 1;
    else row.p += 1;
    row.total += 1;
  }

  return Array.from(mpMap.values()).filter(
    (r) => r.label !== "Lainnya" || r.total > 0
  );
}

export function agregasiTenagaKerja(
  aktifList: PendudukItem[],
  pekerjaanList: PekerjaanItem[]
): AgregasiRow[] {
  const pekMap = new Map(pekerjaanList.map((pk) => [pk.id, pk.nama]));
  const buckets = {
    usiaKerja: {
      key: "usia-15-60",
      label: "Penduduk Usia 15 - 60 tahun",
      l: 0,
      p: 0,
      total: 0,
    },
    irt: {
      key: "irt",
      label: "Ibu Rumah Tangga",
      l: 0,
      p: 0,
      total: 0,
    },
    sedangSekolah: {
      key: "sedang-sekolah",
      label: "Penduduk Masih Sekolah",
      l: 0,
      p: 0,
      total: 0,
    },
  };

  for (const p of aktifList) {
    const usia = hitungUsia(p.tgl_lahir);
    const inc = (row: AgregasiRow) => {
      if (p.jenis_kelamin === "L") row.l += 1;
      else row.p += 1;
      row.total += 1;
    };
    if (usia >= 15 && usia <= 60) inc(buckets.usiaKerja);
    const pekNama = (pekMap.get(p.pekerjaan_id) ?? "").toLowerCase();
    if (
      pekNama.includes("ibu rumah tangga") ||
      pekNama.includes("mengurus rumah tangga")
    ) {
      inc(buckets.irt);
    }
    if (p.status_sekolah === "SEDANG") inc(buckets.sedangSekolah);
  }

  return [buckets.usiaKerja, buckets.irt, buckets.sedangSekolah];
}

export function agregasiDisabilitas(
  aktifList: PendudukItem[],
  disabilitasList: DisabilitasItem[]
): AgregasiRow[] {
  return agregasiByMaster(
    aktifList,
    disabilitasList,
    (p) => p.disabilitas_id,
    true
  );
}

export function cekKonsistensiData(params: {
  aktifList: PendudukItem[];
  agamaList: BaseMaster[];
  pendidikanList: PendidikanItem[];
  pekerjaanList: PekerjaanItem[];
  mataPencaharianList: BaseMaster[];
  refDate?: Date;
}): KonsistensiResult {
  const totalAktif = params.aktifList.length;
  const sumUmur = agregasiKelompokUmur(params.aktifList, params.refDate).reduce(
    (s, r) => s + r.total,
    0
  );
  const sumAgama = agregasiByMaster(
    params.aktifList,
    params.agamaList,
    (p) => p.agama_id
  ).reduce((s, r) => s + r.total, 0);
  const sumPendidikan = agregasiPendidikan(
    params.aktifList,
    params.pendidikanList
  ).rows.reduce((s, r) => s + r.total, 0);
  const sumMataPencaharian = agregasiMataPencaharian(
    params.aktifList,
    params.pekerjaanList,
    params.mataPencaharianList
  ).reduce((s, r) => s + r.total, 0);

  const konsisten =
    totalAktif === sumUmur &&
    totalAktif === sumAgama &&
    totalAktif === sumPendidikan &&
    totalAktif === sumMataPencaharian;

  return {
    konsisten,
    totalAktif,
    sumUmur,
    sumAgama,
    sumPendidikan,
    sumMataPencaharian,
  };
}

export function agregasiLampidBulanan(
  mutasiList: MutasiPendudukItem[],
  rtMap: Map<string, RtItem>,
  filter: { rwId?: string; rtId?: string; bulanPrefix: string }
): { lahir: number; mati: number; pindah: number; datang: number } {
  let lahir = 0;
  let mati = 0;
  let pindah = 0;
  let datang = 0;

  for (const m of mutasiList) {
    if (!m.tgl_perubahan.startsWith(filter.bulanPrefix)) continue;
    if (filter.rtId && m.rt_id !== filter.rtId) continue;
    if (filter.rwId) {
      const rt = rtMap.get(m.rt_id);
      if (!rt || rt.rw_id !== filter.rwId) continue;
    }
    if (m.jenis === "LAHIR") lahir += 1;
    else if (m.jenis === "MATI") mati += 1;
    else if (m.jenis === "PINDAH") pindah += 1;
    else if (m.jenis === "DATANG") datang += 1;
  }

  return { lahir, mati, pindah, datang };
}
