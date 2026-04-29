import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, BarChart3, Users, X, Phone } from "lucide-react";
import {
  loadHistorico,
  formatBRL,
  getClientesPorStatus,
  type OrcamentoStatus,
} from "@/lib/storage";

export const Route = createFileRoute("/meu-negocio/relatorio")({
  component: RelatorioPage,
});

const STATUS_CFG: { value: OrcamentoStatus; label: string; cls: string }[] = [
  { value: "salvo", label: "Salvo", cls: "bg-blue-500/20 text-blue-300 border border-blue-500/40" },
  { value: "enviado", label: "Enviado", cls: "bg-yellow-500/20 text-yellow-300 border border-yellow-500/40" },
  { value: "aprovado", label: "Aprovado", cls: "bg-green-500/20 text-green-300 border border-green-500/40" },
  { value: "reprovado", label: "Reprovado", cls: "bg-red-500/20 text-red-300 border border-red-500/40" },
];

function RelatorioPage() {
  const navigate = useNavigate();
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [statusAberto, setStatusAberto] = useState<OrcamentoStatus | null>(null);

  const dados = useMemo(() => {
    const h = loadHistorico();
    const dDe = de ? new Date(de + "T00:00:00").getTime() : -Infinity;
    const dAte = ate ? new Date(ate + "T23:59:59").getTime() : Infinity;
    const filtrados = h.filter((o) => {
      const t = new Date(o.dataOrcamento + "T00:00:00").getTime();
      return t >= dDe && t <= dAte;
    });
    const totalGeral = filtrados.reduce((s, o) => s + o.total, 0);
    const porStatus = STATUS_CFG.map((s) => {
      const lista = filtrados.filter((o) => o.status === s.value);
      return {
        ...s,
        qtd: lista.length,
        total: lista.reduce((sum, o) => sum + o.total, 0),
      };
    });
    return { qtd: filtrados.length, totalGeral, porStatus };
  }, [de, ate]);

  return (
    <div className="px-4 pb-24 pt-4">
      <div className="mb-4 flex items-center gap-3">
        <button onClick={() => navigate({ to: "/meu-negocio" })} aria-label="Voltar"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface active:scale-95">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">Meu Negócio</p>
          <h1 className="truncate text-2xl font-bold">Relatório</h1>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2 rounded-2xl border border-border bg-card p-3 shadow-card">
        <label className="block">
          <span className="mb-1 block text-[11px] font-medium text-muted-foreground">De</span>
          <input type="date" value={de} onChange={(e) => setDe(e.target.value)}
            className="w-full rounded-xl border border-input bg-input-bg px-2 py-2 text-sm focus:border-primary focus:outline-none" />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Até</span>
          <input type="date" value={ate} onChange={(e) => setAte(e.target.value)}
            className="w-full rounded-xl border border-input bg-input-bg px-2 py-2 text-sm focus:border-primary focus:outline-none" />
        </label>
        {(de || ate) && (
          <button onClick={() => { setDe(""); setAte(""); }}
            className="col-span-2 rounded-lg border border-border py-1.5 text-xs text-muted-foreground">
            Limpar filtro
          </button>
        )}
      </div>

      <div className="mb-3 rounded-2xl border border-border bg-card p-4 shadow-card">
        <div className="mb-2 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-bold uppercase tracking-wide">Resumo</h2>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-border bg-surface-elevated p-3 text-center">
            <p className="text-2xl font-extrabold text-primary">{dados.qtd}</p>
            <p className="text-[11px] text-muted-foreground">Orçamentos</p>
          </div>
          <div className="rounded-xl border border-border bg-surface-elevated p-3 text-center">
            <p className="text-xl font-extrabold text-primary">{formatBRL(dados.totalGeral)}</p>
            <p className="text-[11px] text-muted-foreground">Total no período</p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <p className="px-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Toque para ver os clientes
        </p>
        {dados.porStatus.map((s) => (
          <button
            key={s.value}
            onClick={() => setStatusAberto(s.value)}
            className="flex w-full items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3 text-left shadow-card transition-smooth active:scale-[0.99]"
          >
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${s.cls}`}>{s.label}</span>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-bold text-foreground">{s.qtd} orçamento{s.qtd === 1 ? "" : "s"}</p>
                <p className="text-xs text-muted-foreground">{formatBRL(s.total)}</p>
              </div>
              <Users className="h-4 w-4 text-primary" />
            </div>
          </button>
        ))}
      </div>

      {statusAberto && (
        <ClientesPorStatusModal
          status={statusAberto}
          onClose={() => setStatusAberto(null)}
          onAbrirHistorico={() => {
            setStatusAberto(null);
            navigate({ to: "/historico" });
          }}
        />
      )}
    </div>
  );
}

function ClientesPorStatusModal({
  status,
  onClose,
  onAbrirHistorico,
}: {
  status: OrcamentoStatus;
  onClose: () => void;
  onAbrirHistorico: () => void;
}) {
  const cfg = STATUS_CFG.find((s) => s.value === status)!;
  const clientes = useMemo(() => getClientesPorStatus(status), [status]);
  const totalGeral = clientes.reduce((s, c) => s + c.total, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-border bg-card p-4 pb-8 safe-bottom sm:rounded-2xl"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-muted-foreground">Clientes com orçamentos</p>
            <div className="mt-0.5 flex items-center gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${cfg.cls}`}>
                {cfg.label}
              </span>
              <span className="text-xs text-muted-foreground">
                {clientes.length} cliente{clientes.length === 1 ? "" : "s"} • {formatBRL(totalGeral)}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {clientes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-6 text-center">
            <Users className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">
              Nenhum cliente com orçamento "{cfg.label}".
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {clientes.map((c) => (
              <div
                key={c.chave}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-elevated p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{c.nome}</p>
                  <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                    <Phone className="h-3 w-3" />
                    {c.telefone || "Sem telefone"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-primary">{formatBRL(c.total)}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {c.qtd} orçamento{c.qtd === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={onAbrirHistorico}
          className="mt-3 w-full rounded-xl border border-border bg-surface py-2.5 text-xs font-semibold"
        >
          Abrir histórico completo
        </button>
      </div>
    </div>
  );
}
