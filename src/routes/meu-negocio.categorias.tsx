import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Plus, Trash2, Pencil, Save, Tag, FolderInput } from "lucide-react";
import { toast } from "sonner";
import {
  loadCategorias,
  saveCategorias,
  loadCatalogo,
  saveCatalogo,
  garantirCategoriaNeutra,
  CATEGORIA_NEUTRA_ID,
  uid,
  type Categoria,
} from "@/lib/storage";

export const Route = createFileRoute("/meu-negocio/categorias")({
  component: CategoriasPage,
});

const PALETA = [
  "#3b82f6", "#22c55e", "#f97316", "#eab308", "#ef4444", "#a855f7",
  "#06b6d4", "#ec4899", "#14b8a6", "#6b7280",
];

type ConfirmExclusao = { categoria: Categoria; qtdItens: number };

function CategoriasPage() {
  const navigate = useNavigate();
  const [lista, setLista] = useState<Categoria[]>(() => loadCategorias());
  const [editando, setEditando] = useState<Categoria | null>(null);
  const [nova, setNova] = useState(false);
  const [confirmando, setConfirmando] = useState<ConfirmExclusao | null>(null);

  const refresh = () => setLista(loadCategorias());

  const pedirExclusao = (c: Categoria) => {
    if (c.id === CATEGORIA_NEUTRA_ID) {
      toast.error('A categoria neutra "Outros" não pode ser excluída.');
      return;
    }
    const usadaPor = loadCatalogo().filter((i) => i.categoriaId === c.id).length;
    if (usadaPor === 0) {
      if (!confirm(`Excluir categoria "${c.nome}"?`)) return;
      saveCategorias(loadCategorias().filter((x) => x.id !== c.id));
      refresh();
      toast.success("Categoria excluída");
      return;
    }
    setConfirmando({ categoria: c, qtdItens: usadaPor });
  };

  const moverParaNeutra = () => {
    if (!confirmando) return;
    const { categoria, qtdItens } = confirmando;
    const neutra = garantirCategoriaNeutra();
    const catalogo = loadCatalogo().map((i) =>
      i.categoriaId === categoria.id ? { ...i, categoriaId: neutra.id } : i,
    );
    saveCatalogo(catalogo);
    saveCategorias(loadCategorias().filter((x) => x.id !== categoria.id));
    refresh();
    setConfirmando(null);
    toast.success(`${qtdItens} item(ns) movidos para "${neutra.nome}".`);
  };

  const excluirComItens = () => {
    if (!confirmando) return;
    const { categoria, qtdItens } = confirmando;
    const catalogo = loadCatalogo().filter((i) => i.categoriaId !== categoria.id);
    saveCatalogo(catalogo);
    saveCategorias(loadCategorias().filter((x) => x.id !== categoria.id));
    refresh();
    setConfirmando(null);
    toast.success(`Categoria e ${qtdItens} item(ns) excluídos.`);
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
          <p className="text-xs font-medium text-muted-foreground">Meu Negócio</p>
          <h1 className="truncate text-2xl font-bold">Categorias</h1>
        </div>
        <button
          onClick={() => setNova(true)}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-glow active:scale-95"
        >
          <Plus className="h-4 w-4" /> Nova
        </button>
      </div>

      {lista.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
          <Tag className="mx-auto mb-2 h-10 w-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Nenhuma categoria.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {lista.map((c) => (
            <div key={c.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-card">
              <span className="h-8 w-8 shrink-0 rounded-full" style={{ background: c.cor }} />
              <p className="min-w-0 flex-1 truncate text-sm font-semibold">{c.nome}</p>
              <button
                onClick={() => setEditando(c)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border"
                aria-label="Editar"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => pedirExclusao(c)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-destructive/40 bg-destructive/10 text-destructive disabled:opacity-40"
                aria-label="Excluir"
                disabled={c.id === CATEGORIA_NEUTRA_ID}
                title={c.id === CATEGORIA_NEUTRA_ID ? "Categoria neutra não pode ser excluída" : "Excluir"}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {(nova || editando) && (
        <CategoriaModal
          categoria={editando}
          onClose={() => {
            setNova(false);
            setEditando(null);
          }}
          onSaved={() => {
            refresh();
            setNova(false);
            setEditando(null);
          }}
        />
      )}

      {confirmando && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center"
          onClick={() => setConfirmando(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-2xl border border-border bg-card p-4 pb-8 safe-bottom sm:rounded-2xl"
          >
            <h2 className="mb-2 text-base font-bold">
              Excluir "{confirmando.categoria.nome}"
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Esta categoria possui{" "}
              <span className="font-semibold text-foreground">
                {confirmando.qtdItens} item(ns)
              </span>{" "}
              no catálogo. O que deseja fazer com eles?
            </p>
            <div className="space-y-2">
              <button
                onClick={moverParaNeutra}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary text-sm font-semibold text-primary-foreground shadow-glow"
              >
                <FolderInput className="h-4 w-4" />
                Mover itens para "📦 Outros"
              </button>
              <button
                onClick={excluirComItens}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 text-sm font-semibold text-destructive"
              >
                <Trash2 className="h-4 w-4" />
                Excluir categoria e os itens
              </button>
              <button
                onClick={() => setConfirmando(null)}
                className="w-full rounded-xl py-2 text-sm text-muted-foreground"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CategoriaModal({
  categoria,
  onClose,
  onSaved,
}: {
  categoria: Categoria | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [nome, setNome] = useState(categoria?.nome ?? "");
  const [cor, setCor] = useState(categoria?.cor ?? PALETA[0]);

  const salvar = () => {
    if (!nome.trim()) {
      toast.error("Informe o nome");
      return;
    }
    const lista = loadCategorias();
    if (categoria) {
      saveCategorias(lista.map((x) => (x.id === categoria.id ? { ...x, nome, cor } : x)));
      toast.success("Categoria atualizada");
    } else {
      saveCategorias([...lista, { id: uid(), nome, cor }]);
      toast.success("Categoria criada");
    }
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-2xl border border-border bg-card p-4 pb-8 safe-bottom sm:rounded-2xl"
      >
        <h2 className="mb-3 text-base font-bold">{categoria ? "Editar categoria" : "Nova categoria"}</h2>
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Nome</span>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="🔧 Manutenção"
              className="w-full rounded-xl border border-input bg-input-bg px-3 py-2.5 text-sm focus:border-primary focus:outline-none"
            />
          </label>
          <div>
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Cor</span>
            <div className="flex flex-wrap gap-2">
              {PALETA.map((c) => (
                <button
                  key={c}
                  onClick={() => setCor(c)}
                  aria-label={c}
                  className={`h-8 w-8 rounded-full border-2 ${cor === c ? "border-foreground" : "border-transparent"}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button onClick={onClose} className="rounded-xl border border-border bg-surface py-2.5 text-sm font-semibold text-muted-foreground">
              Cancelar
            </button>
            <button
              onClick={salvar}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-glow"
            >
              <Save className="h-4 w-4" /> Salvar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
