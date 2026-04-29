import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ChevronRight,
  ClipboardList,
  FolderClock,
  Settings,
  AlertTriangle,
  X,
  Briefcase,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { LOGO_ARTS_MOTOS } from "@/lib/oficina-fixa";
import { precisaLembrarBackup, lerPreferencias } from "@/hooks/usePreferencias";

export const Route = createFileRoute("/home")({
  component: HomePage,
});

function HomePage() {
  const navigate = useNavigate();
  const [showBackupAlert, setShowBackupAlert] = useState(false);

  useEffect(() => {
    if (precisaLembrarBackup()) setShowBackupAlert(true);
  }, []);

  const intervalo = lerPreferencias().intervaloBackupDias;

  return (
    <div className="px-4 pb-24 pt-4">
      <div className="mb-6 flex flex-col items-center text-center">
        <img
          src={LOGO_ARTS_MOTOS}
          alt="Art's Motos"
          className="h-40 w-auto object-contain drop-shadow-[0_6px_18px_rgba(220,38,38,0.25)]"
        />
        <p className="mt-3 text-sm font-semibold tracking-wide text-muted-foreground">
          Sistema de Orçamentos
        </p>
      </div>

      {showBackupAlert && (
        <div className="mb-3 flex items-start gap-2 rounded-2xl border border-accent/40 bg-accent/10 p-3 shadow-card">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">Hora de fazer backup</p>
            <p className="text-xs text-muted-foreground">
              Faça um backup dos seus dados a cada {intervalo} dias para evitar perdas.
            </p>
            <button
              onClick={() => navigate({ to: "/configuracoes" })}
              className="mt-2 rounded-lg bg-gradient-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-glow"
            >
              Ir para Backup
            </button>
          </div>
          <button
            onClick={() => setShowBackupAlert(false)}
            aria-label="Fechar"
            className="rounded-full p-1 text-muted-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <button
        onClick={() => navigate({ to: "/orcamento" })}
        className="mb-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-primary text-base font-bold text-primary-foreground shadow-glow transition-smooth active:scale-[0.98]"
      >
        <ClipboardList className="h-5 w-5" />
        Ir para Orçamento
      </button>

      <div className="space-y-2">
        <HomeCard
          label="Meu Negócio"
          desc="Empresas, catálogo, categorias e clientes"
          icon={Briefcase}
          onClick={() => navigate({ to: "/meu-negocio" })}
        />
        <HomeCard
          label="Histórico"
          desc="Orçamentos salvos"
          icon={FolderClock}
          onClick={() => navigate({ to: "/historico" })}
        />
        <HomeCard
          label="Lixeira"
          desc="Itens excluídos (30 dias)"
          icon={Trash2}
          onClick={() => navigate({ to: "/lixeira" })}
        />
        <HomeCard
          label="Configurações"
          desc="Tema, fonte, backup e mais"
          icon={Settings}
          onClick={() => navigate({ to: "/configuracoes" })}
        />
      </div>
    </div>
  );
}

function HomeCard({
  label,
  desc,
  icon: Icon,
  onClick,
}: {
  label: string;
  desc: string;
  icon: React.ElementType;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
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
  );
}
