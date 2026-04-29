import { useMemo, useState } from "react";
import { Search, User, Phone, Bike } from "lucide-react";
import type { Cliente } from "@/lib/storage";

type Props = {
  clientes: Cliente[];
  value: string;
  onChange: (v: string) => void;
  onSelect: (c: Cliente) => void;
  placeholder?: string;
  /** Modo de busca: por nome, telefone ou placa. Padrão: nome. */
  campo?: "nome" | "telefone" | "placa";
};

function digits(s: string): string {
  return s.replace(/\D/g, "");
}

export function ClienteAutocomplete({
  clientes,
  value,
  onChange,
  onSelect,
  placeholder,
  campo = "nome",
}: Props) {
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return [];

    if (campo === "telefone") {
      const dq = digits(q);
      if (!dq) return [];
      return clientes
        .filter((c) => digits(c.telefone).includes(dq))
        .slice(0, 8);
    }

    if (campo === "placa") {
      const pq = q.replace(/[^a-z0-9]/gi, "");
      if (!pq) return [];
      return clientes
        .filter((c) =>
          c.motos.some((m) => m.placa.toLowerCase().replace(/[^a-z0-9]/gi, "").includes(pq)),
        )
        .slice(0, 8);
    }

    // nome (padrão) — também aceita placa para compatibilidade
    return clientes
      .filter(
        (c) =>
          c.nome.toLowerCase().includes(q) ||
          c.motos.some((m) => m.placa.toLowerCase().includes(q)),
      )
      .slice(0, 8);
  }, [clientes, value, campo]);

  const Icon = campo === "telefone" ? Phone : campo === "placa" ? Bike : Search;

  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={
          placeholder ??
          (campo === "telefone"
            ? "Digite o telefone para buscar..."
            : campo === "placa"
              ? "Digite a placa para buscar..."
              : "Nome do cliente ou placa...")
        }
        className="w-full rounded-xl border border-input bg-input-bg py-2.5 pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
      />
      {open && filtered.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border border-border bg-popover shadow-glow">
          {filtered.map((c) => (
            <button
              key={c.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onSelect(c);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 border-b border-border/50 px-3 py-2.5 text-left transition-smooth last:border-0 hover:bg-secondary"
            >
              <User className="h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{c.nome}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {c.telefone}
                  {c.motos[0] ? ` • ${c.motos[0].modelo} (${c.motos[0].placa || "s/ placa"})` : ""}
                  {c.motos.length > 1 ? ` (+${c.motos.length - 1})` : ""}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
