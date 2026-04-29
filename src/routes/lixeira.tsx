import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Trash2, RotateCcw, Trash } from "lucide-react";
import { toast } from "sonner";
import {
  loadLixeira,
  restaurarDaLixeira,
  excluirPermanente,
  esvaziarLixeira,
  limparLixeiraExpirados,
  formatBRL,
  type LixeiraItem,
  type OrcamentoSalvo,
  type Cliente,
  type CatalogoItem,
} from "@/lib/storage";

export const Route = createFileRoute("/lixeira")({
  component: LixeiraPage,
});

const TIPO_LABEL: Record<LixeiraItem["tipo"], string> = {
  orcamento: "Orçamento",
  cliente: "Cliente",
  catalogo: "Item do catálogo",
};

function LixeiraPage() {
  const navigate = useNavigate();
  const [lista, setLista] = useState<LixeiraItem[]>(() => {
    limparLixeiraExpirados();
    return loadLixeira();
  });

  useEffect(() => {
    limparLixeiraExpirados();
    setLista(loadLixeira());
  }, []);

  const refresh = () => setLista(loadLixeira());

  const restaurar = (it: LixeiraItem) => {
    restaurarDaLixeira(it.id);
    refresh();
    toast.success("Item restaurado");
  };

  const excluir = (it: LixeiraItem) => {
    if (!confirm("Excluir este item PERMANENTEMENTE?")) return;
    excluirPermanente(it.id);
    refresh();
    toast.success("Excluído permanentemente");
  };

  const esvaziar = () => {
    if (!confirm("Esvaziar a lixeira? Todos os itens serão perdidos.")) return;
    esvaziarLixeira();
    refresh();
    toast.success("Lixeira esvaziada");
  };

  const titulo = (it: LixeiraItem): string => {
    if (it.tipo === "orcamento") {
      const o = it.dados as OrcamentoSalvo;
      return `Nº ${String(o.numero).padStart(4, "0")} • ${o.cliente.nome || "Sem cliente"}`;
    }
    if (it.tipo === "cliente") return (it.dados as Cliente).nome;
    return (it.dados as CatalogoItem).nome;
  };

  const subtitulo = (it: LixeiraItem): string => {
    if (it.tipo === "orcamento") {
      const o = it.dados as OrcamentoSalvo;
      return formatBRL(o.total);
    }
    if (it.tipo === "cliente") {
      const c = it.dados as Cliente;
      return c.telefone || `${c.motos.length} moto(s)`;
    }
    const i = it.dados as CatalogoItem;
    return formatBRL(i.preco);
  };

  const diasRestantes = (it: LixeiraItem) => {
    const dias = Math.max(0, Math.ceil((it.dataExpiracao - Date.now()) / (1000 * 60 * 60 * 24)));
    return `${dias} dia${dias === 1 ? "" : "s"} restantes`;
  };

  return (
    <div className="px-4 pb-24 pt-4">
      <div className="mb-4 flex items-center gap-3">
        <button
          onClick={() => navigate({ to: "/home" })}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface active:scale-95"
          aria-label="Voltar"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground">Itens excluídos</p>
          <h1 className="truncate text-2xl font-bold">Lixeira</h1>
        </div>
        {lista.length > 0 && (
          <button
            onClick={esvaziar}
            className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive"
          >
            <Trash className="h-4 w-4" /> Esvaziar
          </button>
        )}
      </div>

      <p className="mb-3 text-xs text-muted-foreground">
        Itens ficam disponíveis para restauração por 30 dias.
      </p>

      {lista.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
          <Trash className="mx-auto mb-2 h-10 w-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Lixeira vazia.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {lista.map((it) => (
            <div key={it.id} className="rounded-2xl border border-border bg-card p-3 shadow-card">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase text-muted-foreground">
                    {TIPO_LABEL[it.tipo]}
                  </p>
                  <p className="truncate text-sm font-semibold">{titulo(it)}</p>
                  <p className="truncate text-xs text-muted-foreground">{subtitulo(it)}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">{diasRestantes(it)}</p>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  onClick={() => restaurar(it)}
                  className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-gradient-primary text-xs font-semibold text-primary-foreground shadow-glow"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Restaurar
                </button>
                <button
                  onClick={() => excluir(it)}
                  className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-destructive/40 bg-destructive/10 text-xs font-semibold text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Excluir
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
