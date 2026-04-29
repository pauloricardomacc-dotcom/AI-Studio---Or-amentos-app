import React from "react";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";
import { toast } from "sonner";
import { formatBRL, loadConfig, type Config } from "@/lib/storage";
import type { OrcamentoData } from "@/components/orcamento-types";
import { OFICINA_FIXA, RODAPE_FIXO, LOGO_ARTS_MOTOS } from "@/lib/oficina-fixa";

const A4_WIDTH_PX = 794;
const PDF_MARGIN_MM = 8;

const PDF_COLOR_DARK = "#111111";
const DEFAULT_PRIMARY = "#dc2626";
const DEFAULT_ACCENT = "#facc15";

type EmpresaPdf = {
  nome: string;
  cnpj: string;
  telefone: string;
  endereco: string;
  logo: string;
  corPrimaria: string;
  corAccent: string;
};

function resolveEmpresa(data: OrcamentoData): EmpresaPdf {
  const e = data.empresa;
  if (e && (e.nome || e.logo)) {
    return {
      nome: e.nome || OFICINA_FIXA.nome,
      cnpj: e.cnpj || "",
      telefone: e.telefone || "",
      endereco: e.endereco || "",
      logo: e.logo || LOGO_ARTS_MOTOS,
      corPrimaria: e.corPrimaria || DEFAULT_PRIMARY,
      corAccent: e.corAccent || DEFAULT_ACCENT,
    };
  }
  return {
    nome: OFICINA_FIXA.nome,
    cnpj: OFICINA_FIXA.cnpj,
    telefone: OFICINA_FIXA.telefone,
    endereco: OFICINA_FIXA.endereco,
    logo: LOGO_ARTS_MOTOS,
    corPrimaria: DEFAULT_PRIMARY,
    corAccent: DEFAULT_ACCENT,
  };
}

function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

function formatDate(iso: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function getOrcamentoFileName(data: OrcamentoData) {
  const num = String(data.numero).padStart(4, "0");
  const cli = data.cliente ? `-${slugify(data.cliente)}` : "";
  return `orcamento-${num}${cli}.pdf`;
}

function wait(ms = 0) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForAssets(root: HTMLElement) {
  if ("fonts" in document) await document.fonts.ready;
  const images = Array.from(root.querySelectorAll("img"));
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          const done = () => resolve();
          if (img.complete && img.naturalWidth > 0) {
            done();
            return;
          }
          img.onload = done;
          img.onerror = done;
        }),
    ),
  );
  await wait(80);
  await new Promise((r) => requestAnimationFrame(() => r(null)));
  await new Promise((r) => requestAnimationFrame(() => r(null)));
}

function applyInlineExportStyles(root: HTMLElement, primaria: string) {
  root.style.width = `${A4_WIDTH_PX}px`;
  root.style.maxWidth = `${A4_WIDTH_PX}px`;
  root.style.minWidth = `${A4_WIDTH_PX}px`;
  root.style.boxSizing = "border-box";
  root.style.margin = "0";
  root.style.padding = "24px";
  root.style.borderRadius = "0";
  root.style.boxShadow = "none";
  root.style.background = "#ffffff";
  root.style.color = PDF_COLOR_DARK;
  root.style.fontFamily = "Inter, system-ui, sans-serif";
  root.style.lineHeight = "1.4";
  root.style.overflow = "hidden";

  const setStyle = (selector: string, styles: Partial<CSSStyleDeclaration>) => {
    root.querySelectorAll<HTMLElement>(selector).forEach((el) => {
      Object.assign(el.style, styles);
    });
  };
  setStyle("img", { display: "block", maxWidth: "100%" });
  setStyle("table", { width: "100%", borderCollapse: "collapse", tableLayout: "fixed" });
  setStyle("thead tr", { backgroundColor: primaria, color: "#ffffff" });
  setStyle("th", { padding: "8px", fontSize: "14px", fontWeight: "700" });
  setStyle("td", { padding: "8px", fontSize: "14px", verticalAlign: "top" });
  setStyle("tbody tr", { borderBottom: "1px solid #eeeeee" });
}

function createExportNode(data: OrcamentoData) {
  const empresa = resolveEmpresa(data);
  const { corPrimaria: P, corAccent: A } = empresa;
  const root = document.createElement("div");
  root.id = "orcamento-export-template";
  root.innerHTML = `
    <div style="display:flex;align-items:center;gap:18px;border-bottom:3px solid ${P};padding-bottom:14px;">
      <div style="width:160px;height:160px;min-width:160px;display:flex;align-items:center;justify-content:center;flex:none;background:#ffffff;border-radius:8px;padding:6px;box-sizing:border-box;">
        <img src="${empresa.logo}" alt="${empresa.nome}" style="max-width:100%;max-height:100%;object-fit:contain;display:block;background:#ffffff;" />
      </div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:24px;font-weight:800;letter-spacing:0.5px;line-height:1.15;color:${PDF_COLOR_DARK};">
          ${empresa.nome.toUpperCase()}
        </div>
        <div style="margin-top:6px;font-size:12px;color:#444;">
          ${empresa.cnpj ? `CNPJ: ${empresa.cnpj}` : ""}${empresa.cnpj && empresa.telefone ? " &nbsp;•&nbsp; " : ""}${empresa.telefone ? `Tel: ${empresa.telefone}` : ""}
        </div>
        ${empresa.endereco ? `<div style="margin-top:2px;font-size:12px;color:#444;">${empresa.endereco}</div>` : ""}
      </div>
    </div>

    <div style="margin-top:16px;display:flex;align-items:center;justify-content:space-between;border-radius:6px;background:#f7f7f7;border-left:4px solid ${A};padding:10px 12px;font-size:14px;gap:16px;">
      <span style="font-weight:800;color:${P};">ORÇAMENTO Nº ${String(data.numero).padStart(4, "0")}</span>
      <span style="font-weight:600;color:${PDF_COLOR_DARK};">Data: ${formatDate(data.data)}</span>
    </div>

    <div style="margin-top:16px;display:grid;grid-template-columns:1fr 1fr;gap:16px;font-size:14px;">
      <div>
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:${P};">Cliente</div>
        <div style="margin-top:4px;font-size:16px;font-weight:600;">${data.cliente || "-"}</div>
        <div style="margin-top:4px;font-size:12px;">Tel: ${data.telefoneCliente || "-"}</div>
      </div>
      <div>
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:${P};">Moto</div>
        <div style="margin-top:4px;font-size:16px;font-weight:600;">${data.modelo || "-"}</div>
        <div style="margin-top:4px;font-size:12px;">Cor: ${data.cor || "-"} • Placa: ${data.placa || "-"}</div>
      </div>
    </div>

    <table style="margin-top:16px;width:100%;border-collapse:collapse;table-layout:fixed;">
      <colgroup>
        <col style="width:60px;" />
        <col style="width:396px;" />
        <col style="width:130px;" />
        <col style="width:160px;" />
      </colgroup>
      <thead>
        <tr style="background:${P};color:#ffffff;">
          <th style="padding:8px;text-align:left;">Qtd</th>
          <th style="padding:8px;text-align:left;">Descrição</th>
          <th style="padding:8px;text-align:right;">Unit.</th>
          <th style="padding:8px;text-align:right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${
          data.itens.length === 0
            ? `<tr><td colspan="4" style="padding:12px;text-align:center;color:#888;border-bottom:1px solid #eee;">Nenhum item adicionado</td></tr>`
            : data.itens
                .map(
                  (it) => `
                    <tr style="border-bottom:1px solid #eee;">
                      <td style="padding:8px;vertical-align:top;">${it.qtd}</td>
                      <td style="padding:8px;vertical-align:top;word-break:break-word;">${it.nome}</td>
                      <td style="padding:8px;text-align:right;vertical-align:top;">${formatBRL(it.preco)}</td>
                      <td style="padding:8px;text-align:right;vertical-align:top;">${formatBRL(it.preco * it.qtd)}</td>
                    </tr>`,
                )
                .join("")
        }
      </tbody>
    </table>

    <div style="margin-top:16px;margin-left:auto;width:100%;max-width:340px;font-size:14px;">
      <div style="display:flex;justify-content:space-between;gap:12px;">
        <span>Subtotal:</span>
        <span>${formatBRL(data.subtotal)}</span>
      </div>
      ${
        (data.descontosPorCategoria ?? [])
          .map(
            (d) => `<div style="display:flex;justify-content:space-between;gap:12px;color:#16a34a;margin-top:4px;font-size:12px;"><span>↳ ${d.categoriaNome} (${d.pct}%):</span><span>- ${formatBRL(d.valor)}</span></div>`,
          )
          .join("")
      }
      ${
        data.descontoPct > 0
          ? `<div style="display:flex;justify-content:space-between;gap:12px;color:#16a34a;margin-top:4px;"><span>Desconto geral (${data.descontoPct}%):</span><span>- ${formatBRL(data.descontoValor)}</span></div>`
          : ""
      }
      <div style="display:flex;justify-content:space-between;gap:12px;margin-top:8px;padding-top:8px;border-top:3px solid ${P};color:${P};font-size:22px;font-weight:800;">
        <span>TOTAL:</span>
        <span>${formatBRL(data.total)}</span>
      </div>
    </div>

    ${
      data.observacoes
        ? `<div style="margin-top:16px;border:1px solid #eee;border-left:4px solid ${A};border-radius:6px;background:#fafafa;padding:12px;font-size:14px;"><div style="font-size:10px;font-weight:700;text-transform:uppercase;color:${P};">Observações</div><div style="margin-top:6px;white-space:pre-wrap;word-break:break-word;">${data.observacoes}</div></div>`
        : ""
    }

    <div style="margin-top:24px;border-top:2px solid ${A};padding-top:12px;font-size:12px;color:#444;text-align:center;font-weight:600;">
      ${RODAPE_FIXO}
    </div>
  `;

  applyInlineExportStyles(root, P);
  return root;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function canvasToBlob(canvas: HTMLCanvasElement, type = "image/png") {
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Falha ao gerar imagem"));
    }, type);
  });
}

async function renderCanvas(data: OrcamentoData) {
  const wrapper = document.createElement("div");
  const node = createExportNode(data);

  wrapper.style.cssText = [
    "position:fixed",
    "left:-10000px",
    "top:0",
    `width:${A4_WIDTH_PX}px`,
    `min-width:${A4_WIDTH_PX}px`,
    `max-width:${A4_WIDTH_PX}px`,
    "padding:0",
    "margin:0",
    "background:#ffffff",
    "pointer-events:none",
    "z-index:-1",
    "overflow:hidden",
    "transform:none",
    "contain:layout style",
  ].join(";");

  wrapper.appendChild(node);
  document.body.appendChild(wrapper);

  try {
    await waitForAssets(node);
    return await html2canvas(node, {
      backgroundColor: "#ffffff",
      scale: 2,
      useCORS: true,
      allowTaint: false,
      logging: false,
      width: A4_WIDTH_PX,
      height: node.offsetHeight,
      windowWidth: A4_WIDTH_PX,
      windowHeight: node.offsetHeight,
      scrollX: 0,
      scrollY: 0,
      x: 0,
      y: 0,
    });
  } finally {
    wrapper.remove();
  }
}

export async function gerarPdfBlob(data: OrcamentoData) {
  try {
    toast.loading("Gerando PDF...", { id: "pdf" });
    const canvas = await renderCanvas(data);
    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const contentWidth = pageWidth - PDF_MARGIN_MM * 2;
    const contentHeight = pageHeight - PDF_MARGIN_MM * 2;
    const pageCanvasHeight = Math.floor((canvas.width * contentHeight) / contentWidth);

    let offsetY = 0;
    let pageIndex = 0;

    while (offsetY < canvas.height) {
      const sliceHeight = Math.min(pageCanvasHeight, canvas.height - offsetY);
      const pageCanvas = document.createElement("canvas");
      pageCanvas.width = canvas.width;
      pageCanvas.height = sliceHeight;
      const ctx = pageCanvas.getContext("2d");
      if (!ctx) throw new Error("Não foi possível preparar a página do PDF");
      ctx.drawImage(canvas, 0, offsetY, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);

      if (pageIndex > 0) pdf.addPage();
      const img = pageCanvas.toDataURL("image/png");
      const sliceHeightMm = (sliceHeight * contentWidth) / canvas.width;
      pdf.addImage(img, "PNG", PDF_MARGIN_MM, PDF_MARGIN_MM, contentWidth, sliceHeightMm, undefined, "FAST");

      offsetY += sliceHeight;
      pageIndex += 1;
    }

    toast.dismiss("pdf");
    return pdf.output("blob");
  } catch (error) {
    console.error("Erro PDF", error);
    toast.error("Gerando como imagem para manter o layout.", { id: "pdf" });
    return null;
  }
}

export async function baixarOrcamento(data: OrcamentoData) {
  const filename = getOrcamentoFileName(data);
  const pdfBlob = await gerarPdfBlob(data);

  if (pdfBlob) {
    downloadBlob(pdfBlob, filename);
    toast.success("PDF gerado!");
    return true;
  }

  const canvas = await renderCanvas(data);
  const imageBlob = await canvasToBlob(canvas);
  downloadBlob(imageBlob, filename.replace(/\.pdf$/i, ".png"));
  toast.success("Imagem gerada com o mesmo layout da visualização.");
  return true;
}

export async function compartilharNoWhatsapp(data: OrcamentoData) {
  const config: Config = loadConfig();
  const empresa = resolveEmpresa(data);
  const msg = config.mensagemWhatsapp
    .replaceAll("{cliente}", data.cliente || "")
    .replaceAll("{numero}", String(data.numero).padStart(4, "0"))
    .replaceAll("{oficina}", empresa.nome)
    .replaceAll("{total}", formatBRL(data.total).replace("R$", "").trim());

  const pdfBlob = await gerarPdfBlob(data);
  const filename = getOrcamentoFileName(data);

  if (pdfBlob) {
    const file = new File([pdfBlob], filename, { type: "application/pdf" });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    try {
      if (nav.canShare && nav.canShare({ files: [file] })) {
        await nav.share({
          title: `Orçamento nº ${String(data.numero).padStart(4, "0")} — ${empresa.nome}`,
          text: msg,
          files: [file],
        });
        return;
      }
    } catch (err) {
      console.warn("share cancelado", err);
      return;
    }
    downloadBlob(pdfBlob, filename);
  } else {
    const canvas = await renderCanvas(data);
    const imageBlob = await canvasToBlob(canvas);
    downloadBlob(imageBlob, filename.replace(/\.pdf$/i, ".png"));
  }

  toast.message("Arquivo baixado!", {
    description: "Anexe o arquivo manualmente no WhatsApp.",
    duration: 5000,
  });

  const tel = data.telefoneCliente.replace(/\D/g, "");
  const waUrl = tel
    ? `https://wa.me/55${tel}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  setTimeout(() => window.open(waUrl, "_blank"), 1500);
}

/* ============== Pré-visualização React ============== */
export function OrcamentoTemplate({
  data,
  templateRef,
}: {
  data: OrcamentoData;
  templateRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const empresa = resolveEmpresa(data);
  const P = empresa.corPrimaria;
  const A = empresa.corAccent;
  return (
    <div
      id="orcamento-template"
      ref={templateRef}
      className="mx-auto max-w-[720px] rounded-lg bg-white p-6 text-[#111] shadow-card"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <div className="flex items-center gap-4 border-b-[3px] pb-4" style={{ borderColor: P }}>
        <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-md bg-white p-1">
          <img src={empresa.logo} alt={empresa.nome} className="h-full w-full object-contain" />
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-extrabold tracking-wide uppercase">{empresa.nome}</h1>
          <p className="text-xs text-[#444]">
            {empresa.cnpj && <>CNPJ: {empresa.cnpj}</>}
            {empresa.cnpj && empresa.telefone && " • "}
            {empresa.telefone && <>Tel: {empresa.telefone}</>}
          </p>
          {empresa.endereco && <p className="text-xs text-[#444]">{empresa.endereco}</p>}
        </div>
      </div>

      <div
        className="mt-4 flex items-center justify-between rounded-md bg-[#f7f7f7] px-3 py-2 text-sm"
        style={{ borderLeft: `4px solid ${A}` }}
      >
        <span className="font-extrabold" style={{ color: P }}>
          ORÇAMENTO Nº {String(data.numero).padStart(4, "0")}
        </span>
        <span className="font-semibold">Data: {formatDate(data.data)}</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-[10px] font-bold uppercase" style={{ color: P }}>Cliente</p>
          <p className="font-semibold">{data.cliente || "-"}</p>
          <p className="text-xs">Tel: {data.telefoneCliente || "-"}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase" style={{ color: P }}>Moto</p>
          <p className="font-semibold">{data.modelo || "-"}</p>
          <p className="text-xs">Cor: {data.cor || "-"} • Placa: {data.placa || "-"}</p>
        </div>
      </div>

      <table className="mt-4 w-full border-collapse text-sm">
        <colgroup>
          <col style={{ width: "72px" }} />
          <col style={{ width: "auto" }} />
          <col style={{ width: "110px" }} />
          <col style={{ width: "118px" }} />
        </colgroup>
        <thead>
          <tr style={{ backgroundColor: P, color: "#fff" }}>
            <th className="px-2 py-2 text-left">Qtd</th>
            <th className="px-2 py-2 text-left">Descrição</th>
            <th className="px-2 py-2 text-right">Unit.</th>
            <th className="px-2 py-2 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {data.itens.length === 0 ? (
            <tr>
              <td colSpan={4} className="px-2 py-3 text-center text-[#888]">
                Nenhum item adicionado
              </td>
            </tr>
          ) : (
            data.itens.map((it) => (
              <tr key={it.id} className="border-b border-[#eee]">
                <td className="px-2 py-2">{it.qtd}</td>
                <td className="px-2 py-2 break-words">{it.nome}</td>
                <td className="px-2 py-2 text-right">{formatBRL(it.preco)}</td>
                <td className="px-2 py-2 text-right">{formatBRL(it.preco * it.qtd)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div className="mt-4 ml-auto w-full max-w-sm space-y-1 text-sm">
        <div className="flex justify-between">
          <span>Subtotal:</span>
          <span>{formatBRL(data.subtotal)}</span>
        </div>
        {(data.descontosPorCategoria ?? []).map((d) => (
          <div key={d.categoriaId} className="flex justify-between text-xs text-[#16a34a]">
            <span>↳ {d.categoriaNome} ({d.pct}%):</span>
            <span>- {formatBRL(d.valor)}</span>
          </div>
        ))}
        {data.descontoPct > 0 && (
          <div className="flex justify-between text-[#16a34a]">
            <span>Desconto geral ({data.descontoPct}%):</span>
            <span>- {formatBRL(data.descontoValor)}</span>
          </div>
        )}
        <div
          className="mt-2 flex justify-between border-t-[3px] pt-2 text-xl font-extrabold"
          style={{ borderColor: P, color: P }}
        >
          <span>TOTAL:</span>
          <span>{formatBRL(data.total)}</span>
        </div>
      </div>

      {data.observacoes && (
        <div
          className="mt-4 rounded border border-[#eee] bg-[#fafafa] p-3 text-sm"
          style={{ borderLeft: `4px solid ${A}` }}
        >
          <p className="text-[10px] font-bold uppercase" style={{ color: P }}>Observações</p>
          <p className="whitespace-pre-wrap">{data.observacoes}</p>
        </div>
      )}

      <div className="mt-6 border-t-2 pt-3 text-center text-xs font-semibold text-[#444]" style={{ borderColor: A }}>
        {RODAPE_FIXO}
      </div>
    </div>
  );
}
