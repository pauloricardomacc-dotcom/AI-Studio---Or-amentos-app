import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, Plus, Trash2, Pencil, Save, Package, Search } from "lucide-react";
import { toast } from "sonner";
import {
  loadCatalogo,
  saveCatalogo,
  loadCategorias,
  softDeleteCatalogo,
  formatBRL,
  uid,
  type CatalogoItem,
  type Categoria,
} from "@/lib/storage";

export const Route = createFileRoute("/meu-negocio/catalogo")({
  component: CatalogoPage,
});

function CatalogoPage() {
  const navigate = useNavigate();
  const [lista, setLista] = useState<CatalogoItem[]>(() => loadCatalogo());
  const [categorias] = useState<Categoria[]>(() => loadCategorias());
  const [editando, setEditando] = useState<CatalogoItem | null>(null);
  const [novo, setNovo] = useState(false);
  const [busca, setBusca] = useState("");
  const [filtroCat, setFiltroCat] = useState<string>("");

  const refresh = () => setLista(loadCatalogo());

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return lista.filter((i) => {
      if (filtroCat && i.categoriaId !== filtroCat) return false;
      if (!q) return true;
      return i.nome.toLowerCase().includes(q);
    });
  }, [lista, busca, filtroCat]);

  const excluir = (i: CatalogoItem) => {
    if (!confirm(`Excluir "${i.nome}"?`)) return;
    softDeleteCatalogo(i);
    refresh();
    toast.success("Item movido para a lixeira");
  };

  const catNome = (id: string) => categorias.find((c) => c.id === id)?.nome ?? "—";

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
          <h1 className="truncate text-2xl font-bold">Catálogo</h1>
        </div>
        <button
          onClick={() => setNovo(true)}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-glow active:scale-95"
        >
          <Plus className="h-4 w-4" /> Novo
        </button>
      </div>

      <div className="mb-3 space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar item..."
            className="w-full rounded-xl border border-input bg-input-bg py-2.5 pl-10 pr-3 text-sm focus:border-primary focus:outline-none"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <CatChip ativo={!filtroCat} label="Todos" onClick={() => setFiltroCat("")} />
          {categorias.map((c) => (
            <CatChip
              key={c.id}
              ativo={filtroCat === c.id}
              label={c.nome}
              onClick={() => setFiltroCat(c.id)}
            />
          ))}
        </div>
      </div>

      {filtrados.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
          <Package className="mx-auto mb-2 h-10 w-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {lista.length === 0 ? "Nenhum item no catálogo." : "Nenhum item encontrado."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtrados.map((i) => (
            <div key={i.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-card">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{i.nome}</p>
                <p className="truncate text-xs text-muted-foreground">{catNome(i.categoriaId)}</p>
              </div>
              <p className="shrink-0 text-sm font-bold text-primary">{formatBRL(i.preco)}</p>
              <div className="flex flex-col gap-1">
                <button
                  onClick={() => setEditando(i)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-border"
                  aria-label="Editar"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => excluir(i)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-destructive/40 bg-destructive/10 text-destructive"
                  aria-label="Excluir"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {(novo || editando) && (
        <ItemModal
          item={editando}
          categorias={categorias}
          onClose={() => {
            setNovo(false);
            setEditando(null);
          }}
          onSaved={() => {
            refresh();
            setNovo(false);
            setEditando(null);
          }}
        />
      )}
    </div>
  );
}

function CatChip({ ativo, label, onClick }: { ativo: boolean; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
        ativo ? "bg-primary text-primary-foreground" : "border border-border bg-surface text-muted-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function ItemModal({
  item,
  categorias,
  onClose,
  onSaved,
}: {
  item: CatalogoItem | null;
  categorias: Categoria[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [nome, setNome] = useState(item?.nome ?? "");
  const [preco, setPreco] = useState(item ? String(item.preco) : "");
  const [categoriaId, setCategoriaId] = useState(item?.categoriaId ?? categorias[0]?.id ?? "");

  const salvar = () => {
    if (!nome.trim()) {
      toast.error("Informe o nome");
      return;
    }
    const p = parseFloat(preco.replace(",", ".")) || 0;
    if (p <= 0) {
      toast.error("Informe um preço válido");
      return;
    }
    if (!categoriaId) {
      toast.error("Selecione uma categoria");
      return;
    }
    const lista = loadCatalogo();
    if (item) {
      saveCatalogo(lista.map((x) => (x.id === item.id ? { ...x, nome, preco: p, categoriaId } : x)));
      toast.success("Item atualizado");
    } else {
      saveCatalogo([...lista, { id: uid(), nome, preco: p, categoriaId }]);
      toast.success("Item adicionado");
    }
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-2xl border border-border bg-card p-4 pb-8 safe-bottom sm:rounded-2xl"
      >
        <h2 className="mb-3 text-base font-bold">{item ? "Editar item" : "Novo item"}</h2>
        <div className="space-y-3">
          <Field label="Descrição">
            <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Troca de óleo" />
          </Field>
          <Field label="Preço (R$)">
            <Input
              type="number"
              step="0.01"
              min="0"
              value={preco}
              onChange={(e) => setPreco(e.target.value)}
              placeholder="0,00"
            />
          </Field>
          <Field label="Categoria">
            <select
              value={categoriaId}
              onChange={(e) => setCategoriaId(e.target.value)}
              className="w-full rounded-xl border border-input bg-input-bg px-3 py-2.5 text-sm focus:border-primary focus:outline-none"
            >
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </Field>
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className="w-full rounded-xl border border-input bg-input-bg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
    />
  );
}
