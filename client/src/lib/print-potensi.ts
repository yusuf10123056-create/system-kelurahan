import type {
  AnalisisSdmDto,
  LaporanBulananDto,
} from "@/lib/api/agregat-api";
import type {
  PengurusDto,
  SkKepengurusanDto,
} from "@/lib/api/pengurus-api";
import type {
  IndikatorKatalogDto,
  PotensiNilaiBundleDto,
  PotensiPeriodeDto,
} from "@/lib/api/potensi-api";
import type {
  WilayahRtDto as RtDto,
  WilayahRwDto as RwDto,
} from "@/lib/api/wilayah-api";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import {
  escPrint,
  fmtPrintNum,
  printOfficialSectionsDocument,
} from "./print-official";

export interface PrintPotensiAllInput {
  periode?: PotensiPeriodeDto;
  rw?: RwDto;
  rt?: RtDto;
  rws: RwDto[];
  rts: RtDto[];
  indikators: IndikatorKatalogDto[];
  nilaiBundle?: PotensiNilaiBundleDto;
  skList: SkKepengurusanDto[];
  pengurusList: PengurusDto[];
  sdm: {
    umur?: AnalisisSdmDto;
    pendidikan?: AnalisisSdmDto;
    disabilitas?: AnalisisSdmDto;
    tenagaKerja?: AnalisisSdmDto;
    mataPencaharian?: AnalisisSdmDto;
    agama?: AnalisisSdmDto;
  };
  laporanBulanan?: LaporanBulananDto;
}

function buildValueLookup(
  nilaiBundle?: PotensiNilaiBundleDto,
  periodeId?: string
): Map<string, { num?: number; text?: string }> {
  const map = new Map<string, { num?: number; text?: string }>();
  if (!nilaiBundle || !periodeId) return map;
  for (const v of nilaiBundle.nilai) {
    if (v.periode_id !== periodeId) continue;
    map.set(`${v.rt_id}::${v.indikator_id}::${v.komponen}`, {
      num: v.nilai_num,
      text: v.nilai_text,
    });
  }
  return map;
}

function sumIndikatorKomponen(
  ind: IndikatorKatalogDto,
  rtIds: string[],
  komp: string,
  valueMap: Map<string, { num?: number; text?: string }>
): number {
  return rtIds.reduce(
    (acc, rtId) => acc + (valueMap.get(`${rtId}::${ind.id}::${komp}`)?.num ?? 0),
    0
  );
}

function renderIndicatorRows(
  list: IndikatorKatalogDto[],
  targetRts: RtDto[],
  valueMap: Map<string, { num?: number; text?: string }>,
  nilaiBundle?: PotensiNilaiBundleDto,
  rwIdScope?: string
): string {
  if (list.length === 0) {
    return `<tr><td class="c" colspan="4">Belum ada indikator pada bagian ini.</td></tr>`;
  }

  const rtIds = targetRts.map((r) => r.id);

  return list
    .map((ind, idx) => {
      let nilaiHtml = "-";

      if (ind.sumber === "TURUNAN" && nilaiBundle?.turunan) {
        const t = nilaiBundle.turunan;
        let count = 0;
        if (ind.kode === "I.A.01") {
          count = t.sk_rw.filter((s) => !rwIdScope || s.rw_id === rwIdScope).length;
        } else if (ind.kode === "I.B.01") {
          count = t.pengurus_rw.filter((p) => !rwIdScope || p.rw_id === rwIdScope).length;
        } else if (ind.kode === "I.C.01") {
          count = t.pengurus_rt.filter(
            (p) =>
              (!rwIdScope || p.rw_id === rwIdScope) &&
              (rtIds.length === 0 || !p.rt_id || rtIds.includes(p.rt_id))
          ).length;
        } else if (ind.kode === "I.H.02") {
          count = t.linmas.filter(
            (l) =>
              (!rwIdScope || l.rw_id === rwIdScope) &&
              (rtIds.length === 0 || !l.rt_id || rtIds.includes(l.rt_id))
          ).length;
        }
        nilaiHtml = fmtPrintNum(count);
      } else if (ind.tipe_input === "TEXT") {
        const parts: string[] = [];
        for (const rt of targetRts) {
          const vals = ind.komponen
            .map((k) => valueMap.get(`${rt.id}::${ind.id}::${k}`)?.text?.trim())
            .filter(Boolean);
          if (vals.length > 0) {
            parts.push(
              targetRts.length > 1
                ? `RT ${rt.no}: ${vals.join(" — ")}`
                : vals.join(" — ")
            );
          }
        }
        nilaiHtml = parts.length > 0 ? escPrint(parts.join("; ")) : "NIHIL";
      } else if (ind.tipe_input === "ENUM") {
        const counts = new Map<string, number>();
        for (const rt of targetRts) {
          const raw = valueMap
            .get(`${rt.id}::${ind.id}::${ind.komponen[0] ?? "nilai"}`)
            ?.text?.trim();
          if (!raw) continue;
          counts.set(raw, (counts.get(raw) ?? 0) + 1);
        }
        nilaiHtml =
          counts.size > 0
            ? Array.from(counts.entries())
                .map(([k, v]) => (targetRts.length > 1 ? `${escPrint(k)}: ${v} RT` : escPrint(k)))
                .join(", ")
            : "-";
      } else {
        if (ind.komponen.length <= 1) {
          const total = sumIndikatorKomponen(
            ind,
            rtIds,
            ind.komponen[0] ?? "jumlah",
            valueMap
          );
          nilaiHtml = fmtPrintNum(total);
        } else {
          const parts = ind.komponen.map((k) => {
            const total = sumIndikatorKomponen(ind, rtIds, k, valueMap);
            return `${escPrint(k)}: <strong>${fmtPrintNum(total)}</strong>`;
          });
          nilaiHtml = parts.join(" &bull; ");
        }
      }

      return `
        <tr>
          <td class="no">${idx + 1}.</td>
          <td>${escPrint(ind.label)}</td>
          <td class="c" style="width:24mm;">${escPrint(ind.satuan || "-")}</td>
          <td class="${ind.tipe_input === "NUMBER" && ind.komponen.length <= 1 ? "c" : ""}" style="width:48mm;">${nilaiHtml}</td>
        </tr>`;
    })
    .join("");
}

function renderSimpleIndikatorSection(
  heading: string,
  list: IndikatorKatalogDto[],
  targetRts: RtDto[],
  valueMap: Map<string, { num?: number; text?: string }>,
  nilaiBundle?: PotensiNilaiBundleDto,
  rwIdScope?: string
): string {
  return `
    <div class="avoid-break">
      <div class="subbab">${escPrint(heading)}</div>
      <table class="tbl">
        <thead>
          <tr>
            <th class="no">No.</th>
            <th>Uraian / Indikator</th>
            <th style="width:24mm;">Satuan</th>
            <th style="width:48mm;">Nilai / Keterangan</th>
          </tr>
        </thead>
        <tbody>
          ${renderIndicatorRows(list, targetRts, valueMap, nilaiBundle, rwIdScope)}
        </tbody>
      </table>
    </div>`;
}

function renderSdmTable(heading: string, dto?: AnalisisSdmDto): string {
  if (!dto) {
    return `
      <div class="avoid-break">
        <div class="subbab">${escPrint(heading)}</div>
        <table class="tbl">
          <tbody><tr><td class="c">Data belum tersedia.</td></tr></tbody>
        </table>
      </div>`;
  }

  if (dto.disabilitas_groups) {
    const { fisik, mental } = dto.disabilitas_groups;
    const renderGroup = (
      title: string,
      items: typeof fisik.items,
      sub: typeof fisik.sub
    ) => `
      <tr class="subhead"><td colspan="5">${escPrint(title)}</td></tr>
      ${items
        .map(
          (r, i) => `
        <tr>
          <td class="no">${i + 1}.</td>
          <td>${escPrint(r.label)}</td>
          <td class="c" style="width:20mm;">${fmtPrintNum(r.l)}</td>
          <td class="c" style="width:20mm;">${fmtPrintNum(r.p)}</td>
          <td class="c" style="width:22mm;">${fmtPrintNum(r.total)}</td>
        </tr>`
        )
        .join("")}
      <tr class="jumlah">
        <td colspan="2" class="c">Subtotal ${escPrint(title)}</td>
        <td class="c">${fmtPrintNum(sub.l)}</td>
        <td class="c">${fmtPrintNum(sub.p)}</td>
        <td class="c">${fmtPrintNum(sub.total)}</td>
      </tr>`;

    return `
      <div class="avoid-break">
        <div class="subbab">${escPrint(heading)}</div>
        <table class="tbl">
          <thead>
            <tr>
              <th class="no">No.</th>
              <th>Kategori Disabilitas</th>
              <th style="width:20mm;">LK</th>
              <th style="width:20mm;">PR</th>
              <th style="width:22mm;">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            ${renderGroup("Cacat Fisik", fisik.items, fisik.sub)}
            ${renderGroup("Cacat Mental", mental.items, mental.sub)}
            <tr class="jumlah">
              <td colspan="2" class="c">JUMLAH TOTAL</td>
              <td class="c">${fmtPrintNum(dto.totals.l)}</td>
              <td class="c">${fmtPrintNum(dto.totals.p)}</td>
              <td class="c">${fmtPrintNum(dto.totals.total)}</td>
            </tr>
          </tbody>
        </table>
      </div>`;
  }

  const rowsHtml =
    dto.rows.length === 0
      ? `<tr><td class="c" colspan="5">Belum ada data.</td></tr>`
      : dto.rows
          .map(
            (r, i) => `
        <tr>
          <td class="no">${i + 1}.</td>
          <td>${escPrint(r.label)}</td>
          <td class="c" style="width:20mm;">${fmtPrintNum(r.l)}</td>
          <td class="c" style="width:20mm;">${fmtPrintNum(r.p)}</td>
          <td class="c" style="width:22mm;">${fmtPrintNum(r.total)}</td>
        </tr>`
          )
          .join("");

  return `
    <div class="avoid-break">
      <div class="subbab">${escPrint(heading)}</div>
      <table class="tbl">
        <thead>
          <tr>
            <th class="no">No.</th>
            <th>Uraian</th>
            <th style="width:20mm;">LK</th>
            <th style="width:20mm;">PR</th>
            <th style="width:22mm;">Jumlah</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
          <tr class="jumlah">
            <td colspan="2" class="c">JUMLAH</td>
            <td class="c">${fmtPrintNum(dto.totals.l)}</td>
            <td class="c">${fmtPrintNum(dto.totals.p)}</td>
            <td class="c">${fmtPrintNum(dto.totals.total)}</td>
          </tr>
        </tbody>
      </table>
      ${dto.extra_note ? `<div class="catatan">${escPrint(dto.extra_note)}</div>` : ""}
    </div>`;
}

export function printPotensiAllDocument(input: PrintPotensiAllInput) {
  const activeRws = input.rws
    .filter((r) => r.aktif)
    .sort((a, b) => Number(a.no) - Number(b.no));
  const targetRts = input.rts
    .filter((r) => {
      if (!r.aktif) return false;
      if (input.rt) return r.id === input.rt.id;
      if (input.rw) return r.rw_id === input.rw.id;
      return true;
    })
    .sort((a, b) => Number(a.no) - Number(b.no));

  const valueMap = buildValueLookup(input.nilaiBundle, input.periode?.id);
  const activeIndikators = input.indikators
    .filter((i) => i.aktif)
    .sort((a, b) => a.urutan - b.urutan || a.kode.localeCompare(b.kode));

  const byPrefix = (pref: string) =>
    activeIndikators.filter((i) => i.kode.startsWith(pref));

  // Filter SK & Pengurus sesuai scope RW/RT
  const scopedSks = input.skList.filter(
    (s) => !input.rw || s.rw_id === input.rw.id
  );
  const scopedPengurus = input.pengurusList.filter(
    (p) =>
      p.aktif &&
      (!input.rw || p.rw_id === input.rw.id) &&
      (!input.rt || p.rt_id === input.rt.id)
  );
  const pengurusRw = scopedPengurus.filter((p) => !p.rt_id);
  const pengurusRt = scopedPengurus.filter((p) => Boolean(p.rt_id));

  // Kelompokkan Pengurus RW: Harian vs Seksi
  const countBy = (list: PengurusDto[], pred: (p: PengurusDto) => boolean) =>
    list.filter(pred).length;

  const skRowsHtml =
    scopedSks.length === 0
      ? `<tr><td class="c" colspan="5">Belum ada data SK Kepengurusan RW.</td></tr>`
      : scopedSks
          .map(
            (sk, idx) => `
          <tr>
            <td class="no">${idx + 1}.</td>
            <td class="c">RW ${escPrint(sk.rw_no)}</td>
            <td>${escPrint(sk.penerbit)}</td>
            <td>${escPrint(sk.nomor)}</td>
            <td class="c">${escPrint(sk.tanggal)}</td>
          </tr>`
          )
          .join("");

  const rwPengurusHtml = `
    <div class="avoid-break">
      <div class="subbab">B. Jumlah Personal Kepengurusan RW</div>
      <table class="tbl">
        <thead>
          <tr>
            <th class="no">No.</th>
            <th>Unsur Kepengurusan RW</th>
            <th style="width:32mm;">Jumlah (Orang)</th>
          </tr>
        </thead>
        <tbody>
          <tr class="subhead"><td colspan="3">Pengurus Harian</td></tr>
          <tr><td class="no">1.</td><td>Ketua</td><td class="c">${fmtPrintNum(countBy(pengurusRw, (p) => p.jabatan_nama.toLowerCase().includes("ketua") && !p.jabatan_nama.toLowerCase().includes("seksi")))}</td></tr>
          <tr><td class="no">2.</td><td>Sekretaris</td><td class="c">${fmtPrintNum(countBy(pengurusRw, (p) => p.jabatan_nama.toLowerCase().includes("sekretaris")))}</td></tr>
          <tr><td class="no">3.</td><td>Bendahara</td><td class="c">${fmtPrintNum(countBy(pengurusRw, (p) => p.jabatan_nama.toLowerCase().includes("bendahara")))}</td></tr>
          <tr class="subhead"><td colspan="3">Jumlah Seksi-Seksi Lingkup RW</td></tr>
          ${
            Array.from(
              pengurusRw
                .filter((p) => p.seksi_nama)
                .reduce((m, p) => {
                  const key = p.seksi_nama!;
                  m.set(key, (m.get(key) ?? 0) + 1);
                  return m;
                }, new Map<string, number>())
                .entries()
            )
              .map(
                ([seksi, jml], idx) =>
                  `<tr><td class="no">${idx + 1}.</td><td>Seksi ${escPrint(seksi)}</td><td class="c">${fmtPrintNum(jml)}</td></tr>`
              )
              .join("") ||
            `<tr><td class="c" colspan="3">Belum ada anggota seksi RW tercatat.</td></tr>`
          }
          <tr class="jumlah">
            <td colspan="2" class="c">TOTAL PERSONAL PENGURUS RW</td>
            <td class="c">${fmtPrintNum(pengurusRw.length)}</td>
          </tr>
        </tbody>
      </table>
    </div>`;

  // Ringkasan Pengurus RT per RT
  const targetRtRows = targetRts.map((rt) => {
    const list = pengurusRt.filter((p) => p.rt_id === rt.id);
    const ketua = countBy(
      list,
      (p) =>
        p.jabatan_nama.toLowerCase().includes("ketua") &&
        !p.jabatan_nama.toLowerCase().includes("seksi")
    );
    const sek = countBy(list, (p) =>
      p.jabatan_nama.toLowerCase().includes("sekretaris")
    );
    const bend = countBy(list, (p) =>
      p.jabatan_nama.toLowerCase().includes("bendahara")
    );
    const seksi = countBy(list, (p) => Boolean(p.seksi_nama));
    return {
      rwNo: activeRws.find((w) => w.id === rt.rw_id)?.no ?? "-",
      rtNo: rt.no,
      ketua,
      sek,
      bend,
      seksi,
      total: list.length,
    };
  });

  const rtPengurusHtml = `
    <div class="avoid-break">
      <div class="subbab">C. Jumlah Personal Kepengurusan RT</div>
      <table class="tbl">
        <thead>
          <tr>
            <th class="no">No.</th>
            <th>Wilayah</th>
            <th style="width:18mm;">Ketua</th>
            <th style="width:22mm;">Sekretaris</th>
            <th style="width:22mm;">Bendahara</th>
            <th style="width:22mm;">Seksi-Seksi</th>
            <th style="width:22mm;">Jumlah</th>
          </tr>
        </thead>
        <tbody>
          ${
            targetRtRows.length === 0
              ? `<tr><td class="c" colspan="7">Belum ada data RT aktif.</td></tr>`
              : targetRtRows
                  .map(
                    (r, i) => `
                  <tr>
                    <td class="no">${i + 1}.</td>
                    <td>RW ${escPrint(r.rwNo)} / RT ${escPrint(r.rtNo)}</td>
                    <td class="c">${fmtPrintNum(r.ketua)}</td>
                    <td class="c">${fmtPrintNum(r.sek)}</td>
                    <td class="c">${fmtPrintNum(r.bend)}</td>
                    <td class="c">${fmtPrintNum(r.seksi)}</td>
                    <td class="c"><strong>${fmtPrintNum(r.total)}</strong></td>
                  </tr>`
                  )
                  .join("")
          }
          <tr class="jumlah">
            <td colspan="6" class="c">TOTAL PERSONAL PENGURUS RT</td>
            <td class="c">${fmtPrintNum(pengurusRt.length)}</td>
          </tr>
        </tbody>
      </table>
    </div>`;

  const bab1Html = `
    <div class="bab"><span>I.</span><span>POTENSI KELEMBAGAAN</span></div>
    <div class="avoid-break">
      <div class="subbab">A. Legalitas Kepengurusan RW</div>
      <table class="tbl">
        <thead>
          <tr>
            <th class="no">No.</th>
            <th style="width:18mm;">RW</th>
            <th>Surat Keputusan Pengesahan Dari</th>
            <th>Nomor Surat Keputusan</th>
            <th style="width:28mm;">Tanggal SK</th>
          </tr>
        </thead>
        <tbody>${skRowsHtml}</tbody>
      </table>
    </div>
    ${rwPengurusHtml}
    ${rtPengurusHtml}
    ${renderSimpleIndikatorSection("D. Organisasi Masyarakat / Kelompok", byPrefix("I.D."), targetRts, valueMap, input.nilaiBundle, input.rw?.id)}
    ${renderSimpleIndikatorSection("E. Kelembagaan Politik", byPrefix("I.E."), targetRts, valueMap, input.nilaiBundle, input.rw?.id)}
    ${renderSimpleIndikatorSection("F. Kelembagaan Ekonomi", byPrefix("I.F."), targetRts, valueMap, input.nilaiBundle, input.rw?.id)}
    ${renderSimpleIndikatorSection("G. Lembaga Pendidikan", byPrefix("I.G."), targetRts, valueMap, input.nilaiBundle, input.rw?.id)}
    ${renderSimpleIndikatorSection("H. Kelembagaan Keamanan", byPrefix("I.H."), targetRts, valueMap, input.nilaiBundle, input.rw?.id)}
  `;

  const bab2Html = `
    <div class="bab page-break"><span>II.</span><span>SUMBER DAYA ALAM / WILAYAH &amp; LINGKUNGAN</span></div>
    ${renderSimpleIndikatorSection("A. Luas Daerah", byPrefix("II.A."), targetRts, valueMap, input.nilaiBundle, input.rw?.id)}
    ${renderSimpleIndikatorSection("B. Orbitas (Sungai &amp; Kondisi Banjir)", byPrefix("II.B."), targetRts, valueMap, input.nilaiBundle, input.rw?.id)}
    ${renderSimpleIndikatorSection("C. Sumber Daya Air, Udara &amp; Taman", byPrefix("II.C."), targetRts, valueMap, input.nilaiBundle, input.rw?.id)}
  `;

  const bab3Html = `
    <div class="bab page-break"><span>III.</span><span>POTENSI SUMBER DAYA MANUSIA</span></div>
    ${renderSdmTable("A. Umur", input.sdm.umur)}
    ${renderSdmTable("B. Pendidikan", input.sdm.pendidikan)}
    ${renderSdmTable("C. Cacat Mental dan Fisik", input.sdm.disabilitas)}
    ${renderSdmTable("D. Tenaga Kerja", input.sdm.tenagaKerja)}
    ${renderSdmTable("E. Mata Pencaharian Pokok", input.sdm.mataPencaharian)}
    ${renderSdmTable("F. Agama", input.sdm.agama)}
  `;

  const bab4Sections: Array<[string, string]> = [
    ["A. Prasarana dan Sarana Transportasi", "IV.A."],
    ["B. Prasarana Komunikasi", "IV.B."],
    ["C. Prasarana Air Bersih", "IV.C."],
    ["D. Prasarana Drainase", "IV.D."],
    ["E. Prasarana Pemerintahan", "IV.E."],
    ["F. Prasarana Peribadatan", "IV.F."],
    ["G. Prasarana Olah Raga", "IV.G."],
    ["H. Prasarana Kesehatan", "IV.H."],
    ["I. Prasarana Pendidikan", "IV.I."],
    ["J. Prasarana Penerangan", "IV.J."],
    ["K. Prasarana Hiburan / Pariwisata", "IV.K."],
    ["L. Prasarana TPS Umum / Persampahan", "IV.L."],
  ];

  const bab4Html = `
    <div class="bab page-break"><span>IV.</span><span>POTENSI PRASARANA DAN SARANA</span></div>
    ${bab4Sections
      .map(([title, pref]) =>
        renderSimpleIndikatorSection(
          title,
          byPrefix(pref),
          targetRts,
          valueMap,
          input.nilaiBundle,
          input.rw?.id
        )
      )
      .join("")}
  `;

  const lb = input.laporanBulanan;
  const bab5Html = lb
    ? `
    <div class="bab page-break"><span>V.</span><span>LAPORAN KEPENDUDUKAN (MODEL A.1 &ndash; UMUR)</span></div>
    <div class="avoid-break">
      <div class="subbab">A. Rekapitulasi Mutasi Penduduk (LAMPID) — Bulan ${escPrint(lb.bulan)}</div>
      <table class="tbl compact">
        <thead>
          <tr>
            <th class="no" rowspan="2">No.</th>
            <th rowspan="2">RW</th>
            <th rowspan="2">RT</th>
            <th rowspan="2">KK</th>
            <th colspan="3">Awal</th>
            <th colspan="3">Lahir</th>
            <th colspan="3">Mati</th>
            <th colspan="3">Pindah</th>
            <th colspan="3">Datang</th>
            <th colspan="3">Akhir</th>
          </tr>
          <tr>
            <th>L</th><th>P</th><th>Jml</th>
            <th>L</th><th>P</th><th>Jml</th>
            <th>L</th><th>P</th><th>Jml</th>
            <th>L</th><th>P</th><th>Jml</th>
            <th>L</th><th>P</th><th>Jml</th>
            <th>L</th><th>P</th><th>Jml</th>
          </tr>
        </thead>
        <tbody>
          ${
            lb.lampid.length === 0
              ? `<tr><td class="c" colspan="22">Belum ada data LAMPID.</td></tr>`
              : lb.lampid
                  .map(
                    (r) => `
                  <tr>
                    <td class="no">${r.no}.</td>
                    <td class="c">RW ${escPrint(r.rw.no)}</td>
                    <td class="c">${fmtPrintNum(r.jmlRt)}</td>
                    <td class="c">${fmtPrintNum(r.jmlUmpi)}</td>
                    <td class="c">${fmtPrintNum(r.awal.l)}</td><td class="c">${fmtPrintNum(r.awal.p)}</td><td class="c">${fmtPrintNum(r.awal.t)}</td>
                    <td class="c">${fmtPrintNum(r.lahir.l)}</td><td class="c">${fmtPrintNum(r.lahir.p)}</td><td class="c">${fmtPrintNum(r.lahir.t)}</td>
                    <td class="c">${fmtPrintNum(r.mati.l)}</td><td class="c">${fmtPrintNum(r.mati.p)}</td><td class="c">${fmtPrintNum(r.mati.t)}</td>
                    <td class="c">${fmtPrintNum(r.pindah.l)}</td><td class="c">${fmtPrintNum(r.pindah.p)}</td><td class="c">${fmtPrintNum(r.pindah.t)}</td>
                    <td class="c">${fmtPrintNum(r.datang.l)}</td><td class="c">${fmtPrintNum(r.datang.p)}</td><td class="c">${fmtPrintNum(r.datang.t)}</td>
                    <td class="c"><strong>${fmtPrintNum(r.akhir.l)}</strong></td><td class="c"><strong>${fmtPrintNum(r.akhir.p)}</strong></td><td class="c"><strong>${fmtPrintNum(r.akhir.t)}</strong></td>
                  </tr>`
                  )
                  .join("")
          }
        </tbody>
      </table>
    </div>
    <div class="avoid-break">
      <div class="subbab">B. Golongan Agama per RW</div>
      <table class="tbl compact">
        <thead>
          <tr>
            <th class="no">No.</th>
            <th>RW</th>
            <th>Jml RT</th>
            <th>Penduduk (L/P/Jml)</th>
            <th>Islam</th>
            <th>Kristen</th>
            <th>Katolik</th>
            <th>Hindu</th>
            <th>Buddha</th>
            <th>Lainnya</th>
            <th>Jumlah</th>
          </tr>
        </thead>
        <tbody>
          ${
            lb.agama.length === 0
              ? `<tr><td class="c" colspan="11">Belum ada data golongan agama.</td></tr>`
              : lb.agama
                  .map(
                    (r) => `
                  <tr>
                    <td class="no">${r.no}.</td>
                    <td class="c">RW ${escPrint(r.rw.no)}</td>
                    <td class="c">${fmtPrintNum(r.jmlRt)}</td>
                    <td class="c">${fmtPrintNum(r.penduduk.l)} / ${fmtPrintNum(r.penduduk.p)} / <strong>${fmtPrintNum(r.penduduk.t)}</strong></td>
                    <td class="c">${fmtPrintNum(r.agama.islam)}</td>
                    <td class="c">${fmtPrintNum(r.agama.kristen)}</td>
                    <td class="c">${fmtPrintNum(r.agama.katholik)}</td>
                    <td class="c">${fmtPrintNum(r.agama.hindu)}</td>
                    <td class="c">${fmtPrintNum(r.agama.budha)}</td>
                    <td class="c">${fmtPrintNum(r.agama.lain)}</td>
                    <td class="c"><strong>${fmtPrintNum(r.agama.jml)}</strong></td>
                  </tr>`
                  )
                  .join("")
          }
        </tbody>
      </table>
    </div>
    <div class="avoid-break">
      <div class="subbab">C. Kelompok Umur (Model UMUR)</div>
      <table class="tbl compact">
        <thead>
          <tr>
            <th class="no" rowspan="2">No.</th>
            <th rowspan="2">Kelompok Umur</th>
            <th colspan="3">WNI</th>
            <th colspan="3">WNI Keturunan</th>
            <th colspan="3">WNA</th>
            <th colspan="3">Jumlah Total</th>
          </tr>
          <tr>
            <th>L</th><th>P</th><th>Jml</th>
            <th>L</th><th>P</th><th>Jml</th>
            <th>L</th><th>P</th><th>Jml</th>
            <th>L</th><th>P</th><th>Jml</th>
          </tr>
        </thead>
        <tbody>
          ${
            lb.umur.length === 0
              ? `<tr><td class="c" colspan="14">Belum ada data kelompok umur.</td></tr>`
              : lb.umur
                  .map(
                    (r) => `
                  <tr>
                    <td class="no">${r.no}.</td>
                    <td>${escPrint(r.label)}</td>
                    <td class="c">${fmtPrintNum(r.quad.wni.l)}</td><td class="c">${fmtPrintNum(r.quad.wni.p)}</td><td class="c">${fmtPrintNum(r.quad.wni.t)}</td>
                    <td class="c">${fmtPrintNum(r.quad.ket.l)}</td><td class="c">${fmtPrintNum(r.quad.ket.p)}</td><td class="c">${fmtPrintNum(r.quad.ket.t)}</td>
                    <td class="c">${fmtPrintNum(r.quad.wna.l)}</td><td class="c">${fmtPrintNum(r.quad.wna.p)}</td><td class="c">${fmtPrintNum(r.quad.wna.t)}</td>
                    <td class="c"><strong>${fmtPrintNum(r.quad.total.l)}</strong></td><td class="c"><strong>${fmtPrintNum(r.quad.total.p)}</strong></td><td class="c"><strong>${fmtPrintNum(r.quad.total.t)}</strong></td>
                  </tr>`
                  )
                  .join("")
          }
        </tbody>
      </table>
    </div>
    <div class="avoid-break">
      <div class="subbab">D. Ringkasan Buku Induk Penduduk (Model A.1 &amp; A.2)</div>
      <table class="tbl">
        <thead>
          <tr>
            <th class="no">No.</th>
            <th>Jenis Buku Kependudukan</th>
            <th style="width:36mm;">Jumlah Tercatat</th>
          </tr>
        </thead>
        <tbody>
          <tr><td class="no">1.</td><td>Penduduk Tetap (Model A.1)</td><td class="c"><strong>${fmtPrintNum(lb.a1.length)}</strong></td></tr>
          <tr><td class="no">2.</td><td>Penduduk Sementara / Musiman (Model A.2)</td><td class="c"><strong>${fmtPrintNum(lb.a2.length)}</strong></td></tr>
          <tr><td class="no">3.</td><td>Pengurus RW/RT &amp; Anggota Linmas</td><td class="c"><strong>${fmtPrintNum(lb.pengurus_linmas.length)}</strong></td></tr>
        </tbody>
      </table>
    </div>`
    : "";

  const wilayahLabel = input.rt
    ? `RW ${input.rw?.no ?? "-"} / RT ${input.rt.no}`
    : input.rw
      ? `RW ${input.rw.no}`
      : INSTANSI_CONFIG.namaKelurahan;
  const periodeLabel = input.periode
    ? `Tahun ${input.periode.tahun} Semester ${input.periode.semester}`
    : "Periode Aktif";

  const docTitle = `Daftar Potensi ${wilayahLabel} (${periodeLabel})`;

  printOfficialSectionsDocument({
    docTitle,
    title: input.rw
      ? `DAFTAR POTENSI RW ${input.rw.no}`
      : `DAFTAR POTENSI ${INSTANSI_CONFIG.namaKelurahan.toUpperCase()}`,
    subtitle: `Wilayah: ${wilayahLabel} \u2022 ${periodeLabel}`,
    bodyHtml: bab1Html + bab2Html + bab3Html + bab4Html + bab5Html,
    orientation: "portrait",
    signatoryRole: `Lurah ${INSTANSI_CONFIG.kodeWilayahSingkat},`,
  });
}

export interface PrintPotensiTableInput {
  title: string;
  subtitle?: string;
  periode?: PotensiPeriodeDto;
  rw?: RwDto;
  rt?: RtDto;
  columns: string[];
  rows: Array<{ label: string; satuan: string; cells: string[] }>;
}

export function printPotensiSegmentDocument(input: PrintPotensiTableInput) {
  const wilayahLabel = input.rt
    ? `RW ${input.rw?.no ?? "-"} / RT ${input.rt.no}`
    : input.rw
      ? `RW ${input.rw.no}`
      : INSTANSI_CONFIG.namaKelurahan;
  const periodeLabel = input.periode
    ? `Tahun ${input.periode.tahun} Semester ${input.periode.semester}`
    : "Periode Aktif";

  const rowsHtml =
    input.rows.length === 0
      ? `<tr><td class="c" colspan="${input.columns.length + 3}">Belum ada data.</td></tr>`
      : input.rows
          .map(
            (r, i) => `
          <tr>
            <td class="no">${i + 1}.</td>
            <td>${escPrint(r.label)}</td>
            <td class="c">${escPrint(r.satuan || "-")}</td>
            ${r.cells.map((c) => `<td class="c">${escPrint(c || "-")}</td>`).join("")}
          </tr>`
          )
          .join("");

  const bodyHtml = `
    <table class="tbl ${input.columns.length >= 6 ? "compact" : ""}">
      <thead>
        <tr>
          <th class="no">No.</th>
          <th>Indikator</th>
          <th>Satuan</th>
          ${input.columns.map((c) => `<th>${escPrint(c)}</th>`).join("")}
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="catatan">Jumlah indikator ditampilkan: ${input.rows.length.toLocaleString("id-ID")} baris.</div>
  `;

  printOfficialSectionsDocument({
    docTitle: input.title,
    title: input.title,
    subtitle: `${input.subtitle ? `${input.subtitle} \u2022 ` : ""}Wilayah: ${wilayahLabel} \u2022 ${periodeLabel}`,
    bodyHtml,
    orientation: input.columns.length >= 5 ? "landscape" : "portrait",
    signatoryRole: `Lurah ${INSTANSI_CONFIG.kodeWilayahSingkat},`,
  });
}
