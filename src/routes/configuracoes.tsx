import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  Sun,
  Moon,
  Type,
  LayoutGrid,
  ShieldCheck,
  Hash,
  HardDriveDownload,
  EyeOff,
  Info,
  RotateCcw,
  Save,
  Upload,
} from "lucide-react";
import {
  loadCatalogo,
  loadClientes,
  loadHistorico,
  exportarBackupCompleto,
  importarBackupCompleto,
  isBackupValido,
  downloadJson,
  todayStamp,
  peekProximoOrcamentoNumero,
  setProximoOrcamentoNumero,
  getMaiorNumeroUsado,
} from "@/lib/storage";
import {
  usePreferencias,
  marcarBackupFeito,
  type Tema,
  type TamanhoFonte,
  type Densidade,
  type IntervaloBackup,
} from "@/hooks/usePreferencias";

export const Route = createFileRoute("/configuracoes")({
  component: ConfiguracoesPage,
});

const APP_VERSION = "1.0.0";

function ConfiguracoesPage() {
  const navigate = useNavigate();
  const { prefs, update, reset } = usePreferencias();

  return (
    <div className="px-4 pb-6 pt-4">
      <div className="mb-4 flex items-center gap-3">
        <button
          onClick={() => navigate({ to: "/home" })}
          aria-label="Voltar"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-foreground active:scale-95"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">Preferências do app</p>
          <h1 className="truncate text-2xl font-bold">Configurações</h1>
        </div>
      </div>

      <div className="space-y-3">
        <TemaCard tema={prefs.tema} onChange={(tema) => update({ tema })} />
        <FonteCard fonte={prefs.fonte} onChange={(fonte) => update({ fonte })} />
        <DensidadeCard
          densidade={prefs.densidade}
          onChange={(densidade) => update({ densidade })}
        />
        <ConfirmacoesCard
          excluirItem={prefs.confirmarExcluirItem}
          limparOrcamento={prefs.confirmarLimparOrcamento}
          excluirCliente={prefs.confirmarExcluirCliente}
          onChange={(patch) => update(patch)}
        />
        <ProximoNumeroCard />
        <BackupCard
          intervalo={prefs.intervaloBackupDias}
          ultimoBackup={prefs.ultimoBackup}
          onIntervalo={(intervaloBackupDias) => update({ intervaloBackupDias })}
        />
        <OcultarValoresCard
          ativo={prefs.ocultarValores}
          onChange={(ocultarValores) => update({ ocultarValores })}
        />
        <VersaoCard />

        <button
          onClick={() => {
            if (confirm("Restaurar preferências para o padrão?")) {
              reset();
              toast.success("Preferências restauradas");
            }
          }}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-border bg-surface text-sm font-semibold text-muted-foreground active:scale-[0.98]"
        >
          <RotateCcw className="h-4 w-4" /> Restaurar padrões
        </button>
      </div>
    </div>
  );
}

/* ============== UI Helpers ============== */
function Card({
  title,
  icon: Icon,
  children,
  description,
}: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
  description?: string;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-card">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-bold uppercase tracking-wide text-foreground">
            {title}
          </h2>
          {description && (
            <p className="truncate text-[11px] text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function SegmentedOption<T extends string | number>({
  value,
  current,
  label,
  icon: Icon,
  onClick,
}: {
  value: T;
  current: T;
  label: string;
  icon?: React.ElementType;
  onClick: (v: T) => void;
}) {
  const active = value === current;
  return (
    <button
      onClick={() => onClick(value)}
      className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-semibold transition-smooth active:scale-[0.97] ${
        active
          ? "border-primary bg-primary/15 text-primary shadow-glow"
          : "border-border bg-surface text-muted-foreground"
      }`}
    >
      {Icon && <Icon className="h-4 w-4" />}
      {label}
    </button>
  );
}

function ToggleRow({
  label,
  description,
  value,
  onChange,
}: {
  label: string;
  description?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      onClick={() => onChange(!value)}
      className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated p-3 text-left active:scale-[0.99]"
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        {description && (
          <p className="text-[11px] text-muted-foreground">{description}</p>
        )}
      </div>
      <span
        aria-hidden
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          value ? "bg-primary" : "bg-muted"
        }`}
      >
        <span
          className={`absolute h-5 w-5 rounded-full bg-background shadow transition-transform ${
            value ? "translate-x-[22px]" : "translate-x-0.5"
          }`}
        />
      </span>
    </button>
  );
}

/* ============== 1. Tema ============== */
function TemaCard({ tema, onChange }: { tema: Tema; onChange: (t: Tema) => void }) {
  return (
    <Card title="Tema" icon={tema === "claro" ? Sun : Moon} description="Aparência do app">
      <div className="flex gap-2">
        <SegmentedOption value="claro" current={tema} label="Claro" icon={Sun} onClick={onChange} />
        <SegmentedOption value="escuro" current={tema} label="Escuro" icon={Moon} onClick={onChange} />
      </div>
    </Card>
  );
}

/* ============== 2. Tamanho da fonte ============== */
function FonteCard({
  fonte,
  onChange,
}: {
  fonte: TamanhoFonte;
  onChange: (f: TamanhoFonte) => void;
}) {
  return (
    <Card title="Tamanho da fonte" icon={Type} description="Aplicado em todo o app">
      <div className="flex gap-2">
        <SegmentedOption value="pequeno" current={fonte} label="Pequeno" onClick={onChange} />
        <SegmentedOption value="medio" current={fonte} label="Médio" onClick={onChange} />
        <SegmentedOption value="grande" current={fonte} label="Grande" onClick={onChange} />
      </div>
      <p className="rounded-xl border border-border bg-surface-elevated p-3 text-sm text-foreground">
        Exemplo de texto neste tamanho.
      </p>
    </Card>
  );
}

/* ============== 3. Densidade ============== */
function DensidadeCard({
  densidade,
  onChange,
}: {
  densidade: Densidade;
  onChange: (d: Densidade) => void;
}) {
  return (
    <Card
      title="Densidade de layout"
      icon={LayoutGrid}
      description="Espaçamento entre elementos"
    >
      <div className="flex gap-2">
        <SegmentedOption value="compacto" current={densidade} label="Compacto" onClick={onChange} />
        <SegmentedOption
          value="confortavel"
          current={densidade}
          label="Confortável"
          onClick={onChange}
        />
      </div>
    </Card>
  );
}

/* ============== 4. Confirmações ============== */
function ConfirmacoesCard({
  excluirItem,
  limparOrcamento,
  excluirCliente,
  onChange,
}: {
  excluirItem: boolean;
  limparOrcamento: boolean;
  excluirCliente: boolean;
  onChange: (patch: {
    confirmarExcluirItem?: boolean;
    confirmarLimparOrcamento?: boolean;
    confirmarExcluirCliente?: boolean;
  }) => void;
}) {
  return (
    <Card title="Confirmações" icon={ShieldCheck} description="Avisos em ações sensíveis">
      <ToggleRow
        label="Confirmar antes de excluir item"
        value={excluirItem}
        onChange={(v) => onChange({ confirmarExcluirItem: v })}
      />
      <ToggleRow
        label="Confirmar antes de limpar orçamento"
        value={limparOrcamento}
        onChange={(v) => onChange({ confirmarLimparOrcamento: v })}
      />
      <ToggleRow
        label="Confirmar antes de excluir cliente"
        value={excluirCliente}
        onChange={(v) => onChange({ confirmarExcluirCliente: v })}
      />
      <p className="text-[11px] text-muted-foreground">
        Recomendado manter ligado para evitar exclusões acidentais.
      </p>
    </Card>
  );
}

/* ============== 5. Próximo nº de orçamento ============== */
function ProximoNumeroCard() {
  const [proximo, setProximo] = useState<number>(() => peekProximoOrcamentoNumero());
  const [valor, setValor] = useState<string>(() => String(peekProximoOrcamentoNumero()));
  const [maiorUsado, setMaiorUsado] = useState<number>(() => getMaiorNumeroUsado());

  const refresh = () => {
    setProximo(peekProximoOrcamentoNumero());
    setMaiorUsado(getMaiorNumeroUsado());
  };

  useEffect(() => {
    refresh();
  }, []);

  const salvar = () => {
    const n = parseInt(valor, 10);
    if (Number.isNaN(n)) {
      toast.error("Informe um número válido");
      return;
    }
    const r = setProximoOrcamentoNumero(n);
    if (!r.ok) {
      toast.error(r.motivo ?? "Não foi possível atualizar");
      return;
    }
    refresh();
    toast.success(`Próximo orçamento será o nº ${String(n).padStart(4, "0")}`);
  };

  return (
    <Card
      title="Próximo nº de orçamento"
      icon={Hash}
      description={`Atual: nº ${String(proximo).padStart(4, "0")}`}
    >
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">
          Definir próximo número
        </span>
        <input
          type="number"
          min={maiorUsado + 1}
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          className="w-full rounded-xl border border-input bg-input-bg px-3 py-2.5 text-sm focus:border-primary focus:outline-none"
        />
      </label>
      <p className="text-[11px] text-muted-foreground">
        Maior número já usado: <strong>{maiorUsado}</strong>. O próximo precisa ser maior.
      </p>
      <button
        onClick={salvar}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary text-sm font-semibold text-primary-foreground shadow-glow active:scale-[0.98]"
      >
        <Save className="h-4 w-4" /> Salvar
      </button>
    </Card>
  );
}

/* ============== 6. Backup + lembrete ============== */
function BackupCard({
  intervalo,
  ultimoBackup,
  onIntervalo,
}: {
  intervalo: IntervaloBackup;
  ultimoBackup: string | null;
  onIntervalo: (i: IntervaloBackup) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  const ultimoFmt = useMemo(() => {
    if (!ultimoBackup) return "Nunca";
    const d = new Date(ultimoBackup);
    return d.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }, [ultimoBackup]);

  const exportar = () => {
    const data = exportarBackupCompleto();
    downloadJson(`backup-oficina-${todayStamp()}.json`, data);
    marcarBackupFeito();
    toast.success("Backup exportado");
  };

  const importar = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const obj = JSON.parse(String(reader.result));
        if (!isBackupValido(obj)) {
          toast.error("Arquivo de backup inválido");
          return;
        }
        if (
          !confirm(
            "Isso substituirá TODOS os dados atuais (orçamentos, clientes, catálogo). Tem certeza?",
          )
        )
          return;
        importarBackupCompleto(obj);
        toast.success("Backup restaurado! Recarregando...");
        setTimeout(() => window.location.reload(), 700);
      } catch {
        toast.error("Não foi possível ler o arquivo");
      }
    };
    reader.readAsText(file);
  };

  return (
    <Card
      title="Backup"
      icon={HardDriveDownload}
      description={`Último: ${ultimoFmt}`}
    >
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={exportar}
          className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-gradient-primary text-xs font-semibold text-primary-foreground shadow-glow"
        >
          <HardDriveDownload className="h-4 w-4" /> Exportar
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface text-xs font-semibold"
        >
          <Upload className="h-4 w-4" /> Importar
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) importar(f);
            e.target.value = "";
          }}
        />
      </div>

      <div>
        <p className="mb-1 text-xs font-medium text-muted-foreground">
          Lembrar de fazer backup
        </p>
        <div className="flex gap-2">
          <SegmentedOption
            value={0 as IntervaloBackup}
            current={intervalo}
            label="Desativado"
            onClick={(v) => onIntervalo(v)}
          />
          <SegmentedOption
            value={15 as IntervaloBackup}
            current={intervalo}
            label="15 dias"
            onClick={(v) => onIntervalo(v)}
          />
          <SegmentedOption
            value={30 as IntervaloBackup}
            current={intervalo}
            label="30 dias"
            onClick={(v) => onIntervalo(v)}
          />
        </div>
      </div>
    </Card>
  );
}

/* ============== 7. Ocultar valores ============== */
function OcultarValoresCard({
  ativo,
  onChange,
}: {
  ativo: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Card
      title="Ocultar valores sensíveis"
      icon={EyeOff}
      description="No histórico de orçamentos"
    >
      <ToggleRow
        label="Ocultar totais por padrão"
        description="Toque no valor para revelar."
        value={ativo}
        onChange={onChange}
      />
    </Card>
  );
}

/* ============== 8. Versão ============== */
function VersaoCard() {
  return (
    <Card title="Sobre o app" icon={Info} description={`Versão ${APP_VERSION}`}>
      <p className="text-center text-[11px] text-muted-foreground">
        Art's Motos — Sistema de Orçamentos
      </p>
    </Card>
  );
}
