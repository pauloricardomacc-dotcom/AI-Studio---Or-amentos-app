import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ChevronRight, Building2, Package, Tag, Users, BarChart3 } from "lucide-react";
import { loadCatalogo, loadClientes, loadHistorico } from "@/lib/storage";

export const Route = createFileRoute("/meu-negocio/")({
  component: MeuNegocioHub,
});

const ITEMS = [
  { to: "/meu-negocio/empresas" as const, label: "Empresas", desc: "Cadastros que aparecem no PDF", icon: Building2 },
  { to: "/meu-negocio/catalogo" as const, label: "Catálogo", desc: "Itens e serviços com preço", icon: Package },
  { to: "/meu-negocio/categorias" as const, label: "Categorias", desc: "Organize o catálogo", icon: Tag },
  { to: "/meu-negocio/clientes" as const, label: "Clientes", desc: "Cadastro com motos e telefone", icon: Users },
  { to: "/meu-negocio/relatorio" as const, label: "Relatório", desc: "Orçamentos por status, total e período", icon: BarChart3 },
];

function MeuNegocioHub() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ clientes: 0, orcamentos: 0, itens: 0 });

  useEffect(() => {
    setStats({
      clientes: loadClientes().length,
      orcamentos: loadHistorico().length,
      itens: loadCatalogo().length,
    });
  }, []);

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
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">Cadastros</p>
          <h1 className="truncate text-2xl font-bold">Meu Negócio</h1>
        </div>
      </div>

      <div className="mb-3 grid grid-cols-3 gap-2">
        <Stat label="Clientes" valor={stats.clientes} />
        <Stat label="Orçamentos" valor={stats.orcamentos} />
        <Stat label="Itens" valor={stats.itens} />
      </div>

      <div className="space-y-2">
        {ITEMS.map(({ to, label, desc, icon: Icon }) => (
          <button
            key={to}
            onClick={() => navigate({ to })}
            className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3.5 text-left shadow-card transition-smooth active:scale-[0.99]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{label}</p>
              <p className="truncate text-xs text-muted-foreground">{desc}</p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
          </button>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, valor }: { label: string; valor: number }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card p-3 shadow-card">
      <span className="text-2xl font-extrabold text-primary">{valor}</span>
      <span className="text-[11px] text-muted-foreground">{label}</span>
    </div>
  );
}
