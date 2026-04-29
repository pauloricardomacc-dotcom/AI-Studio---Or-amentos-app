import { useEffect, useRef } from "react";
import { X, Download, MessageCircle, Pencil } from "lucide-react";
import type { OrcamentoData } from "@/components/orcamento-types";
import {
  baixarOrcamento,
  compartilharNoWhatsapp,
  OrcamentoTemplate,
} from "@/components/orcamento-pdf";

type Props = {
  open: boolean;
  onClose: () => void;
  data: OrcamentoData;
  /** Esconde botão "Editar" (útil em modo somente-leitura do histórico) */
  hideEditar?: boolean;
};

export function OrcamentoModal({ open, onClose, data, hideEditar }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  const baixarPdf = async (): Promise<boolean> => {
    return baixarOrcamento(data);
  };

  const enviarWhatsapp = async () => {
    await compartilharNoWhatsapp(data);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background/95 backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3">
        <h2 className="text-base font-semibold">Visualizar Orçamento</h2>
        <button
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-muted-foreground"
          aria-label="Fechar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <OrcamentoTemplate data={data} templateRef={ref} />
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-border bg-card p-3 safe-bottom sm:grid-cols-3">
        <ActionBtn icon={Download} label="Baixar PDF" onClick={baixarPdf} variant="primary" />
        <ActionBtn icon={MessageCircle} label="WhatsApp" onClick={enviarWhatsapp} />
        {!hideEditar && <ActionBtn icon={Pencil} label="Editar" onClick={onClose} />}
      </div>
    </div>
  );
}

function ActionBtn({
  icon: Icon,
  label,
  onClick,
  variant,
}: {
  icon: typeof Download;
  label: string;
  onClick: () => void | Promise<unknown>;
  variant?: "primary";
}) {
  const base =
    "flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold transition-smooth active:scale-95";
  const cls =
    variant === "primary"
      ? `${base} bg-gradient-primary text-primary-foreground shadow-glow`
      : `${base} border border-border bg-surface text-foreground`;
  return (
    <button onClick={() => void onClick()} className={cls}>
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}
