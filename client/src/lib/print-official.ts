import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { alertError } from "@/lib/alert";

export interface PrintTableColumn {
  key: string;
  label: string;
  type?: "text" | "date" | "currency" | "number";
  align?: "left" | "center" | "right";
}

export interface PrintOfficialTableOptions {
  title: string;
  subtitle?: string;
  wilayah?: string;
  columns: PrintTableColumn[];
  rows: Record<string, unknown>[];
  signatoryRole?: string;
  signatoryName?: string;
  orientation?: "portrait" | "landscape";
  note?: string;
}

export interface PrintOfficialSectionsOptions {
  docTitle: string;
  title: string;
  subtitle?: string;
  bodyHtml: string;
  orientation?: "portrait" | "landscape";
  signatoryRole?: string;
  signatoryName?: string;
  signatoryLocation?: string;
}

export function escPrint(val: unknown): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function fmtPrintNum(n: number | null | undefined, zeroAsDash = false): string {
  if (n === null || n === undefined) return "-";
  if (zeroAsDash && n === 0) return "-";
  return n.toLocaleString("id-ID");
}

export function logoPrintUrl(): string {
  if (typeof window === "undefined") return "/logo-lebakgede.jpg";
  return `${window.location.origin}/logo-lebakgede.jpg`;
}

export function tanggalIndonesia(date = new Date()): string {
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function openPrintDocumentWindow(html: string, docTitle: string) {
  if (typeof window === "undefined") return;
  const win = window.open("", "_blank");
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.document.title = docTitle;
    win.focus();
    return;
  }

  // Cadangan bila pop-up diblokir: cetak melalui iframe tersembunyi
  const iframe = document.createElement("iframe");
  Object.assign(iframe.style, {
    position: "fixed",
    right: "0",
    bottom: "0",
    width: "0",
    height: "0",
    border: "0",
  });
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) {
    void alertError(
      "Gagal membuka jendela cetak. Izinkan pop-up pada peramban Anda untuk mencetak atau menyimpan PDF."
    );
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => {
    if (document.body.contains(iframe)) document.body.removeChild(iframe);
  }, 60000);
}

export function docStylesA4(
  orientation: "portrait" | "landscape" = "portrait"
): string {
  const isLandscape = orientation === "landscape";
  return `
  @page {
    size: A4 ${orientation};
    margin: ${isLandscape ? "12mm 12mm 14mm 12mm" : "18mm 18mm 20mm 22mm"};
    @bottom-right {
      content: "Hal. " counter(page) " dari " counter(pages);
      font-family: "Times New Roman", serif;
      font-size: 9pt;
      color: #000;
    }
  }
  @page :first { @bottom-right { content: none; } }

  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    color: #000;
    background: #9CA3AF;
    font-family: "Bookman Old Style", "Times New Roman", Times, serif;
    font-size: 10.5pt;
    line-height: 1.4;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .toolbar {
    position: sticky; top: 0; z-index: 10;
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 10px 24px;
    background: #111827; color: #F9FAFB;
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif; font-size: 13px;
  }
  .toolbar strong { font-weight: 600; }
  .toolbar .actions { display: flex; gap: 8px; }
  .toolbar button {
    font: inherit; font-weight: 600; cursor: pointer;
    border-radius: 4px; padding: 7px 16px;
  }
  .toolbar .btn-primary { background: #F9FAFB; color: #111827; border: 1px solid #F9FAFB; }
  .toolbar .btn-secondary { background: transparent; color: #F9FAFB; border: 1px solid #6B7280; }

  .sheet {
    width: ${isLandscape ? "297mm" : "210mm"};
    min-height: ${isLandscape ? "210mm" : "297mm"};
    margin: 20px auto;
    padding: ${isLandscape ? "12mm 12mm 14mm 12mm" : "18mm 18mm 20mm 22mm"};
    background: #FFF;
    box-shadow: 0 2px 12px rgba(0,0,0,0.35);
  }
  .avoid-break { break-inside: avoid; page-break-inside: avoid; }
  .page-break { break-before: page; page-break-before: always; }

  .kop {
    display: grid;
    grid-template-columns: 24mm 1fr 24mm;
    align-items: center;
    padding-bottom: 6px;
    border-bottom: 3px solid #000;
    position: relative;
    margin-bottom: 3px;
  }
  .kop::after {
    content: ""; position: absolute; left: 0; right: 0; bottom: -6px;
    border-bottom: 1px solid #000;
  }
  .kop img { width: 22mm; height: 22mm; object-fit: contain; }
  .kop .text { text-align: center; line-height: 1.25; }
  .kop .l1 { font-size: 13.5pt; font-weight: bold; letter-spacing: 0.5px; }
  .kop .l2 { font-size: 13.5pt; font-weight: bold; letter-spacing: 0.5px; }
  .kop .l3 { font-size: 16.5pt; font-weight: bold; letter-spacing: 2px; }
  .kop .addr { font-size: 9pt; margin-top: 3px; }
  .kop-gap { height: 12px; }

  .judul { text-align: center; margin: 4px 0 14px; }
  .judul .t1 {
    font-size: 12pt; font-weight: bold; text-transform: uppercase;
    text-decoration: underline; text-underline-offset: 3px;
  }
  .judul .nomor { font-size: 9.5pt; margin-top: 4px; }

  .bab {
    display: grid; grid-template-columns: 10mm 1fr;
    font-weight: bold; text-transform: uppercase;
    font-size: 10.5pt;
    margin: 14px 0 6px;
    break-after: avoid; page-break-after: avoid;
  }
  .subbab {
    font-weight: bold;
    font-size: 10pt;
    margin: 10px 0 4px;
    break-after: avoid; page-break-after: avoid;
  }

  table.tbl {
    width: 100%;
    border-collapse: collapse;
    font-size: ${isLandscape ? "8.5pt" : "9.2pt"};
    margin: 0 0 8px;
  }
  table.tbl.compact { font-size: 7.6pt; }
  table.tbl th, table.tbl td {
    border: 0.75pt solid #000;
    padding: 3px 5px;
    vertical-align: top;
  }
  table.tbl.compact th, table.tbl.compact td {
    padding: 2px 3px;
  }
  table.tbl thead th {
    font-weight: bold;
    text-align: center;
    vertical-align: middle;
    background: #F3F4F6;
  }
  table.tbl tr.jumlah td { font-weight: bold; background: #F9FAFB; }
  table.tbl tr.subhead td { font-weight: bold; background: #F3F4F6; }
  table.tbl thead { display: table-header-group; }
  table.tbl tr { break-inside: avoid; page-break-inside: avoid; }
  .c, .text-center, .text-right { text-align: center; }
  .r { text-align: right; }
  .font-bold, .font-semibold { font-weight: bold; }
  .no { width: 8mm; text-align: center; }

  .catatan { font-size: 9pt; font-style: italic; margin: 2px 0 8px; }

  .ttd-wrap { display: flex; justify-content: flex-end; margin-top: 22px; }
  .ttd {
    width: 75mm; text-align: center; font-size: 10pt; line-height: 1.4;
    break-inside: avoid; page-break-inside: avoid;
  }
  .ttd .jab { font-weight: bold; text-transform: uppercase; }
  .ttd .ruang { height: 22mm; }
  .ttd .nama { font-weight: bold; text-decoration: underline; text-transform: uppercase; }

  @media print {
    html, body { background: #FFF; }
    .toolbar { display: none !important; }
    .sheet { width: auto; min-height: 0; margin: 0; padding: 0; box-shadow: none; }
  }
  `;
}

export function kopSuratHtml(): string {
  return `
    <div class="kop">
      <img src="${logoPrintUrl()}" alt="Logo ${escPrint(INSTANSI_CONFIG.namaKelurahan)}" />
      <div class="text">
        <div class="l1">PEMERINTAH ${escPrint(INSTANSI_CONFIG.kota.toUpperCase())}</div>
        <div class="l2">${escPrint(INSTANSI_CONFIG.kecamatan.toUpperCase())}</div>
        <div class="l3">${escPrint(INSTANSI_CONFIG.namaKelurahan.toUpperCase())}</div>
        <div class="addr">Jl. Sekeloa Utara No. 12 Kota Bandung 40132 &nbsp;&bull;&nbsp; Jawa Barat</div>
      </div>
      <div></div>
    </div>
    <div class="kop-gap"></div>`;
}

export function ttdHtml(
  tanggal: string,
  jab = `${INSTANSI_CONFIG.namaKelurahan},`,
  nama = "",
  kota = "Bandung"
): string {
  const displayNama = nama
    ? escPrint(nama)
    : "(&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;)";
  return `
    <div class="ttd-wrap">
      <div class="ttd">
        <div>${escPrint(kota)}, ${escPrint(tanggal)}</div>
        <div>Mengetahui,</div>
        <div class="jab">${escPrint(jab)}</div>
        <div class="ruang"></div>
        <div class="nama">${displayNama}</div>
        <div>NIP. &hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;</div>
      </div>
    </div>`;
}

export function wrapPrintHtml(
  docTitle: string,
  sheetBody: string,
  orientation: "portrait" | "landscape" = "portrait"
): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${escPrint(docTitle)}</title>
  <style>${docStylesA4(orientation)}</style>
</head>
<body>
  <div class="toolbar">
    <div><strong>Pratinjau Cetak (A4)</strong> &mdash; ${escPrint(docTitle)}</div>
    <div class="actions">
      <button type="button" class="btn-primary" onclick="window.print()">Cetak / Simpan PDF</button>
      <button type="button" class="btn-secondary" onclick="window.close()">Tutup</button>
    </div>
  </div>
  <div class="sheet">
    ${sheetBody}
  </div>
  <script>
    window.addEventListener("load", function () {
      setTimeout(function () { try { window.print(); } catch (e) {} }, 400);
    });
  </script>
</body>
</html>`;
}

function formatCellValue(
  val: unknown,
  type?: PrintTableColumn["type"]
): { text: string; cls: string } {
  if (val === undefined || val === null || String(val).trim() === "") {
    return { text: "-", cls: "c" };
  }
  if (type === "currency") {
    const n = Number(val);
    if (!Number.isNaN(n)) {
      return {
        text: new Intl.NumberFormat("id-ID", {
          style: "currency",
          currency: "IDR",
          maximumFractionDigits: 0,
        }).format(n),
        cls: "r",
      };
    }
  }
  if (type === "number" || typeof val === "number") {
    const n = Number(val);
    if (!Number.isNaN(n)) {
      return { text: n.toLocaleString("id-ID"), cls: "c" };
    }
  }
  if (type === "date") {
    const s = String(val);
    const d = new Date(s);
    if (!Number.isNaN(d.getTime()) && /^\d{4}-\d{2}-\d{2}/.test(s)) {
      return {
        text: d.toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        cls: "c",
      };
    }
    return { text: s, cls: "c" };
  }
  return { text: String(val), cls: "" };
}

export function printOfficialTableDocument(opts: PrintOfficialTableOptions) {
  if (!opts.rows || opts.rows.length === 0) {
    void alertError("Tidak ada data untuk dicetak.");
    return;
  }

  const tanggal = tanggalIndonesia();
  const orientation =
    opts.orientation ?? (opts.columns.length >= 6 ? "landscape" : "portrait");
  const cleanTitle = opts.title
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const wilayahText = opts.wilayah ? `Wilayah: ${opts.wilayah} \u2022 ` : "";
  const subtitleText =
    opts.subtitle || `${wilayahText}Keadaan per tanggal ${tanggal}`;

  const rowsHtml = opts.rows
    .map((row, idx) => {
      const cells = opts.columns
        .map((col) => {
          const { text, cls } = formatCellValue(row[col.key], col.type);
          const alignCls =
            col.align === "center"
              ? "c"
              : col.align === "right"
                ? "r"
                : col.align === "left"
                  ? ""
                  : cls;
          return `<td class="${alignCls}">${escPrint(text)}</td>`;
        })
        .join("");
      return `<tr><td class="no">${idx + 1}.</td>${cells}</tr>`;
    })
    .join("");

  const sheetBody = `
    ${kopSuratHtml()}
    <div class="judul">
      <div class="t1">${escPrint(cleanTitle)}</div>
      <div class="nomor">${escPrint(subtitleText)}</div>
    </div>

    <table class="tbl ${opts.columns.length >= 8 ? "compact" : ""}">
      <thead>
        <tr>
          <th class="no">No.</th>
          ${opts.columns.map((c) => `<th>${escPrint(c.label)}</th>`).join("")}
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="catatan">${escPrint(
      opts.note ?? `Jumlah data: ${opts.rows.length.toLocaleString("id-ID")} baris.`
    )}</div>
    ${ttdHtml(
      tanggal,
      opts.signatoryRole ?? `Lurah ${INSTANSI_CONFIG.kodeWilayahSingkat},`,
      opts.signatoryName ?? ""
    )}
  `;

  openPrintDocumentWindow(
    wrapPrintHtml(cleanTitle, sheetBody, orientation),
    cleanTitle
  );
}

export function printOfficialSectionsDocument(
  opts: PrintOfficialSectionsOptions
) {
  const tanggal = tanggalIndonesia();
  const orientation = opts.orientation ?? "portrait";
  const subtitleText = opts.subtitle || `Keadaan per tanggal ${tanggal}`;

  const sheetBody = `
    ${kopSuratHtml()}
    <div class="judul">
      <div class="t1">${escPrint(opts.title)}</div>
      <div class="nomor">${escPrint(subtitleText)}</div>
    </div>
    ${opts.bodyHtml}
    ${ttdHtml(
      tanggal,
      opts.signatoryRole ?? `Lurah ${INSTANSI_CONFIG.kodeWilayahSingkat},`,
      opts.signatoryName ?? "",
      opts.signatoryLocation ?? "Bandung"
    )}
  `;

  openPrintDocumentWindow(
    wrapPrintHtml(opts.docTitle, sheetBody, orientation),
    opts.docTitle
  );
}
