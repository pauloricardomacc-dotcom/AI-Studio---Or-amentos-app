import { useMemo, useState } from "react";
import type { CatalogoItem, Categoria } from "@/lib/storage";
import { formatBRL } from "@/lib/storage";
import { Search } from "lucide-react";

type Props = {
  catalogo: CatalogoItem[];
  categorias: Categoria[];
  onSelect: (item: CatalogoItem) => void;
};

export function CatalogoAutocomplete({ catalogo, categorias, onSelect }: Props) {
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<string>("todos");
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalogo
      .filter((i) => (catFilter === "todos" ? true : i.categoriaId === catFilter))
      .filter((i) => (q ? i.nome.toLowerCase().includes(q) : true))
      .slice(0, 20);
  }, [catalogo, catFilter, query]);

  const catById = (id: string) => categorias.find((c) => c.id === id);

  return (
    <div>
      {/* Filtros de categoria */}
      <div className="scrollbar-hide -mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
        <CatChip active={catFilter === "todos"} onClick={() => setCatFilter("todos")}>
          Todos
        </CatChip>
        {categorias.map((c) => (
          <CatChip
            key={c.id}
            active={catFilter === c.id}
            color={c.cor}
            onClick={() => setCatFilter(c.id)}
          >
            {c.nome}
          </CatChip>
        ))}
      </div>

      {/* Campo busca */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Buscar item no catálogo..."
          className="w-full rounded-xl border border-input bg-input-bg py-3 pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />

        {open && filtered.length > 0 && (
          <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-xl border border-border bg-popover shadow-glow">
            {filtered.map((item) => {
              const cat = catById(item.categoriaId);
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onSelect(item);
                    setQuery("");
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between gap-3 border-b border-border/50 px-3 py-2.5 text-left transition-smooth last:border-0 hover:bg-secondary"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {cat && (
                      <span
                        className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                        style={{ backgroundColor: cat.cor }}
                      >
                        {cat.nome}
                      </span>
                    )}
                    <span className="truncate text-sm">{item.nome}</span>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-primary">
                    {formatBRL(item.preco)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        {open && query && filtered.length === 0 && (
          <div className="absolute left-0 right-0 top-full z-20 mt-1 rounded-xl border border-border bg-popover px-3 py-3 text-sm text-muted-foreground">
            Nenhum item encontrado.
          </div>
        )}
      </div>
    </div>
  );
}

function CatChip({
  active,
  color,
  onClick,
  children,
}: {
  active: boolean;
  color?: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-smooth ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-surface text-muted-foreground"
      }`}
      style={active && color ? { backgroundColor: color, borderColor: color, color: "#fff" } : undefined}
    >
      {children}
    </button>
  );
}
