import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Eye, Pencil, Trash2, Search, FolderOpen, EyeOff } from "lucide-react";
import {
  loadHistorico,
  saveHistorico,
  updateOrcamentoHistorico,
  softDeleteOrcamento,
  formatBRL,
  type OrcamentoSalvo,
  type OrcamentoStatus,
} from "@/lib/storage";
import { OrcamentoModal } from "@/components/OrcamentoModal";
import type { OrcamentoData } from "@/components/orcamento-types";
import { usePreferencias, confirmarAcao } from "@/hooks/usePreferencias";

export const Route = createFileRoute("/historico")({
  component: HistoricoPage,
});

const STATUSES: { value: OrcamentoStatus; label: string; cls: string }[] = [
  { value: "salvo", label: "Salvo", cls: "bg-blue-500/20 text-blue-300 border border-blue-500/40" },
  { value: "enviado", label: "Enviado", cls: "bg-yellow-500/20 text-yellow-300 border border-yellow-500/40" },
  { value: "aprovado", label: "Aprovado", cls: "bg-green-500/20 text-green-300 border border-green-500/40" },
  { value: "reprovado", label: "Reprovado", cls: "bg-red-500/20 text-red-300 border border-red-500/40" },
];

function HistoricoPage() {
  const navigate = useNavigate();
  const { prefs } = usePreferencias();
  const [historico, setHistorico] = useState<OrcamentoSalvo[]>(() => loadHistorico());
  const [busca, setBusca] = useState("");
  const [acaoOrc, setAcaoOrc] = useState<OrcamentoSalvo | null>(null);
  const [visualOrc, setVisualOrc] = useState<OrcamentoSalvo | null>(null);
  const [statusEditId, setStatusEditId] = useState<string | null>(null);
  const [revelados, setRevelados] = useState<Set<string>>(new Set());

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return historico;
    return historico.filter(
      (o) =>
        o.cliente.nome.toLowerCase().includes(q) ||
        o.moto.placa.toLowerCase().includes(q) ||
        String(o.numero).includes(q),
    );
  }, [historico, busca]);

  const refresh = () => setHistorico(loadHistorico());

  const trocarStatus = (id: string, status: OrcamentoStatus) => {
    updateOrcamentoHistorico(id, { status });
    refresh();
    setStatusEditId(null);
  };

  const excluir = (o: OrcamentoSalvo) => {
    const ok = confirmarAcao(
      "excluirItem",
      `Mover orçamento nº ${String(o.numero).padStart(4, "0")} para a lixeira?`,
    );
    if (!ok) return;
    softDeleteOrcamento(o);
    refresh();
    setAcaoOrc(null);
    toast.success("Item movido para a lixeira. Você tem 30 dias para restaurá-lo.");
  };

  const revelarValor = (id: string) => {
    setRevelados((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    window.setTimeout(() => {
      setRevelados((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 4000);
  };

  const editar = (o: OrcamentoSalvo) => {
    setAcaoOrc(null);
    navigate({ to: "/orcamento", search: { editar: o.id } });
  };

  const toOrcamentoData = (o: OrcamentoSalvo): OrcamentoData => ({
    numero: o.numero,
    data: o.dataOrcamento,
    cliente: o.cliente.nome,
    telefoneCliente: o.cliente.telefone,
    modelo: o.moto.modelo,
    cor: o.moto.cor,
    placa: o.moto.placa,
    observacoes: o.observacoes,
    itens: o.itens.map((i, idx) => ({
      id: `${idx}`,
      nome: i.nome,
      qtd: i.quantidade,
      preco: i.precoUnitario,
      categoriaId: i.categoriaId ?? null,
    })),
    subtotal: o.itens.reduce((s, i) => s + i.subtotal, 0),
    descontosPorCategoria: (o.descontosCategoria ?? []).map((d) => ({
      categoriaId: d.categoriaId,
      categoriaNome: d.categoriaNome,
      subtotal: d.subtotal,
      pct: d.pct,
      valor: d.valor,
    })),
    descontoPct: o.desconto,
    descontoValor: o.valorDesconto,
    total: o.total,
  });

  const formatDate = (iso: string) => {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  };

  return (
    <div className="px-4 pb-6 pt-4">
      <div className="mb-4">
        <p className="text-xs font-medium text-muted-foreground">Salvos</p>
        <h1 className="text-2xl font-bold">Histórico</h1>
      </div>

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por cliente, placa ou número..."
          className="w-full rounded-xl border border-input bg-input-bg py-2.5 pl-10 pr-3 text-sm focus:border-primary focus:outline-none"
        />
      </div>

      {lista.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
          <FolderOpen className="mx-auto mb-2 h-10 w-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {historico.length === 0
              ? "Nenhum orçamento salvo ainda."
              : "Nenhum orçamento encontrado."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {lista.map((o) => {
            const st = STATUSES.find((s) => s.value === o.status) ?? STATUSES[0];
            return (
              <button
                key={o.id}
                onClick={() => setAcaoOrc(o)}
                className="w-full rounded-2xl border border-border bg-card p-3 text-left shadow-card transition-smooth active:scale-[0.99]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-primary">
                      Nº {String(o.numero).padStart(4, "0")}
                    </p>
                    <p className="truncate text-sm font-semibold">
                      {o.cliente.nome || "Sem cliente"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {o.moto.modelo || "—"} • {formatDate(o.dataOrcamento)}
                    </p>
                  </div>
                  <div className="text-right">
                    {prefs.ocultarValores && !revelados.has(o.id) ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          revelarValor(o.id);
                        }}
                        className="flex items-center justify-end gap-1 text-lg font-extrabold text-muted-foreground"
                        aria-label="Revelar valor"
                      >
                        <EyeOff className="h-4 w-4" /> R$ ••••
                      </button>
                    ) : (
                      <p className="text-lg font-extrabold text-primary">
                        {formatBRL(o.total)}
                      </p>
                    )}
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        setStatusEditId(statusEditId === o.id ? null : o.id);
                      }}
                      className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${st.cls}`}
                    >
                      {st.label}
                    </span>
                  </div>
                </div>
                {statusEditId === o.id && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mt-2 flex flex-wrap gap-1.5 border-t border-border pt-2"
                  >
                    {STATUSES.map((s) => (
                      <button
                        key={s.value}
                        onClick={() => trocarStatus(o.id, s.value)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${s.cls} ${
                          s.value === o.status ? "ring-2 ring-primary" : ""
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Modal de ações */}
      {acaoOrc && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 sm:items-center"
          onClick={() => setAcaoOrc(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-2xl border border-border bg-card p-4 pb-8 mb-4 sm:mb-0 safe-bottom sm:rounded-2xl"
          >
            <p className="mb-3 text-center text-sm font-semibold">
              Orçamento Nº {String(acaoOrc.numero).padStart(4, "0")}
            </p>
            <div className="space-y-2">
              <button
                onClick={() => {
                  setVisualOrc(acaoOrc);
                  setAcaoOrc(null);
                }}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary font-semibold text-primary-foreground shadow-glow"
              >
                <Eye className="h-4 w-4" /> Visualizar
              </button>
              <button
                onClick={() => editar(acaoOrc)}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface font-semibold"
              >
                <Pencil className="h-4 w-4" /> Editar
              </button>
              <button
                onClick={() => excluir(acaoOrc)}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 font-semibold text-destructive"
              >
                <Trash2 className="h-4 w-4" /> Excluir
              </button>
              <button
                onClick={() => setAcaoOrc(null)}
                className="w-full rounded-xl py-2 text-sm text-muted-foreground"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {visualOrc && (
        <OrcamentoModal
          open={!!visualOrc}
          onClose={() => setVisualOrc(null)}
          data={toOrcamentoData(visualOrc)}
          hideEditar
        />
      )}

      {/* truque para evitar warning de import não usado caso futuro */}
      <span className="hidden">{saveHistorico.length}</span>
    </div>
  );
}
