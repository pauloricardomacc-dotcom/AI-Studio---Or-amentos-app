import { X } from "lucide-react";
import type { Moto } from "@/lib/storage";

type Props = {
  open: boolean;
  motos: Moto[];
  onClose: () => void;
  onSelect: (m: Moto) => void;
};

export function EscolherMotoModal({ open, motos, onClose, onSelect }: Props) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center">
      <div className="w-full max-w-md rounded-t-2xl border border-border bg-card p-4 sm:rounded-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold">Escolha a moto</h3>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-2">
          {motos.map((m, idx) => (
            <button
              key={`${m.placa}-${idx}`}
              onClick={() => onSelect(m)}
              className="w-full rounded-xl border border-border bg-surface-elevated p-3 text-left transition-smooth active:scale-[0.98]"
            >
              <p className="text-sm font-semibold">{m.modelo || "Sem modelo"}</p>
              <p className="text-xs text-muted-foreground">
                {m.cor || "—"} • Placa: {m.placa || "—"}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
