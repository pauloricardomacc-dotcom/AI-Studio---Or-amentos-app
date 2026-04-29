import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Plus, Trash2, Users, Pencil, Save, Bike, Phone, ChevronDown, ChevronUp, FileText } from "lucide-react";
import { toast } from "sonner";
import {
  loadClientes,
  saveClientes,
  softDeleteCliente,
  formatTelefone,
  formatBRL,
  getOrcamentosDoCliente,
  uid,
  type Cliente,
  type Moto,
  type OrcamentoStatus,
} from "@/lib/storage";
import { confirmarAcao } from "@/hooks/usePreferencias";

const STATUS_CFG: Record<OrcamentoStatus, { label: string; cls: string }> = {
  salvo: { label: "Salvo", cls: "bg-blue-500/20 text-blue-300 border border-blue-500/40" },
  enviado: { label: "Enviado", cls: "bg-yellow-500/20 text-yellow-300 border border-yellow-500/40" },
  aprovado: { label: "Aprovado", cls: "bg-green-500/20 text-green-300 border border-green-500/40" },
  reprovado: { label: "Reprovado", cls: "bg-red-500/20 text-red-300 border border-red-500/40" },
  cancelado: { label: "Cancelado", cls: "bg-red-500/20 text-red-300 border border-red-500/40" },
};

function formatDateBR(iso: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export const Route = createFileRoute("/meu-negocio/clientes")({
  component: ClientesPage,
});

function ClientesPage() {
  const navigate = useNavigate();
  const [lista, setLista] = useState<Cliente[]>(() => loadClientes());
  const [editando, setEditando] = useState<Cliente | null>(null);
  const [nova, setNova] = useState(false);
  const [busca, setBusca] = useState("");
  const [expandido, setExpandido] = useState<Set<string>>(new Set());

  const refresh = () => setLista(loadClientes());

  const toggleExpand = (id: string) =>
    setExpandido((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const filtrados = lista.filter((c) => {
    const q = busca.trim().toLowerCase();
    if (!q) return true;
    return (
      c.nome.toLowerCase().includes(q) ||
      c.telefone.toLowerCase().includes(q) ||
      c.motos.some(
        (m) =>
          m.placa.toLowerCase().includes(q) || m.modelo.toLowerCase().includes(q),
      )
    );
  });

  const excluir = (c: Cliente) => {
    if (!confirmarAcao("excluirCliente", `Excluir cliente "${c.nome}"?`)) return;
    softDeleteCliente(c);
    refresh();
    toast.success("Cliente movido para a lixeira");
  };

  return (
    <div className="px-4 pb-24 pt-4">
      <div className="mb-4 flex items-center gap-3">
        <button
          onClick={() => navigate({ to: "/home" })}
          aria-label="Voltar"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface active:scale-95"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground">Meu Negócio</p>
          <h1 className="truncate text-2xl font-bold">Clientes</h1>
        </div>
        <button
          onClick={() => setNova(true)}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-glow active:scale-95"
        >
          <Plus className="h-4 w-4" /> Novo
        </button>
      </div>

      <input
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar por nome, telefone ou placa..."
        className="mb-3 w-full rounded-xl border border-input bg-input-bg px-3 py-2.5 text-sm focus:border-primary focus:outline-none"
      />

      {filtrados.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
          <Users className="mx-auto mb-2 h-10 w-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {lista.length === 0 ? "Nenhum cliente cadastrado." : "Nenhum cliente encontrado."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtrados.map((c) => {
            const orcs = getOrcamentosDoCliente(c);
            const isOpen = expandido.has(c.id);
            const totalCli = orcs.reduce((s, o) => s + o.total, 0);
            return (
              <div key={c.id} className="rounded-2xl border border-border bg-card p-3 shadow-card">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{c.nome}</p>
                    <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                      <Phone className="h-3 w-3" />
                      {c.telefone || "Sem telefone"}
                    </p>
                    {c.motos.length > 0 && (
                      <p className="mt-1 flex items-center gap-1 truncate text-xs text-muted-foreground">
                        <Bike className="h-3 w-3" />
                        {c.motos.map((m) => `${m.modelo} (${m.placa || "s/ placa"})`).join(", ")}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <button
                      onClick={() => setEditando(c)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-border"
                      aria-label="Editar"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => excluir(c)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-destructive/40 bg-destructive/10 text-destructive"
                      aria-label="Excluir"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => toggleExpand(c.id)}
                  className="mt-2 flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-1.5 font-semibold">
                    <FileText className="h-3.5 w-3.5 text-primary" />
                    Orçamentos
                    <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                      {orcs.length}
                    </span>
                  </span>
                  <span className="flex items-center gap-2 text-muted-foreground">
                    {orcs.length > 0 && <span className="font-semibold">{formatBRL(totalCli)}</span>}
                    {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </span>
                </button>

                {isOpen && (
                  <div className="mt-2 space-y-1.5">
                    {orcs.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-border py-3 text-center text-[11px] text-muted-foreground">
                        Nenhum orçamento atribuído a este cliente.
                      </p>
                    ) : (
                      orcs.map((o) => {
                        const st = STATUS_CFG[o.status] ?? STATUS_CFG.salvo;
                        return (
                          <button
                            key={o.id}
                            onClick={() => navigate({ to: "/historico" })}
                            className="flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-left active:scale-[0.99]"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-bold text-primary">
                                Nº {String(o.numero).padStart(4, "0")}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {formatDateBR(o.dataOrcamento)} • {o.moto.modelo || "—"}
                              </p>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <span className="text-xs font-bold">{formatBRL(o.total)}</span>
                              <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${st.cls}`}>
                                {st.label}
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {(nova || editando) && (
        <ClienteModal
          cliente={editando}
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
    </div>
  );
}

function ClienteModal({
  cliente,
  onClose,
  onSaved,
}: {
  cliente: Cliente | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [nome, setNome] = useState(cliente?.nome ?? "");
  const [telefone, setTelefone] = useState(cliente?.telefone ?? "");
  const [observacoes, setObservacoes] = useState(cliente?.observacoes ?? "");
  const [motos, setMotos] = useState<Moto[]>(cliente?.motos ?? []);

  const addMoto = () => setMotos((p) => [...p, { modelo: "", cor: "", placa: "" }]);
  const updMoto = (idx: number, patch: Partial<Moto>) =>
    setMotos((p) => p.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  const delMoto = (idx: number) => setMotos((p) => p.filter((_, i) => i !== idx));

  const salvar = () => {
    if (!nome.trim()) {
      toast.error("Informe o nome");
      return;
    }
    const lista = loadClientes();
    if (cliente) {
      const next = lista.map((c) =>
        c.id === cliente.id ? { ...c, nome, telefone, observacoes, motos } : c,
      );
      saveClientes(next);
      toast.success("Cliente atualizado");
    } else {
      const novo: Cliente = { id: uid(), nome, telefone, observacoes, motos };
      saveClientes([...lista, novo]);
      toast.success("Cliente cadastrado");
    }
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-border bg-card p-4 pb-8 safe-bottom sm:rounded-2xl"
      >
        <h2 className="mb-3 text-base font-bold">{cliente ? "Editar cliente" : "Novo cliente"}</h2>

        <div className="space-y-3">
          <Field label="Nome">
            <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="João Silva" />
          </Field>
          <Field label="Telefone">
            <Input
              value={telefone}
              onChange={(e) => setTelefone(formatTelefone(e.target.value))}
              placeholder="(11) 99999-9999"
              inputMode="tel"
            />
          </Field>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-muted-foreground">Motos</span>
              <button
                onClick={addMoto}
                className="flex items-center gap-1 rounded-lg bg-primary/15 px-2 py-1 text-xs font-semibold text-primary"
              >
                <Plus className="h-3 w-3" /> Adicionar
              </button>
            </div>
            <div className="space-y-2">
              {motos.length === 0 && (
                <p className="rounded-lg border border-dashed border-border py-3 text-center text-xs text-muted-foreground">
                  Nenhuma moto cadastrada
                </p>
              )}
              {motos.map((m, i) => (
                <div key={i} className="rounded-xl border border-border bg-surface-elevated p-2">
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      value={m.modelo}
                      onChange={(e) => updMoto(i, { modelo: e.target.value })}
                      placeholder="Modelo"
                    />
                    <Input
                      value={m.cor}
                      onChange={(e) => updMoto(i, { cor: e.target.value })}
                      placeholder="Cor"
                    />
                  </div>
                  <div className="mt-2 flex gap-2">
                    <Input
                      value={m.placa}
                      onChange={(e) => updMoto(i, { placa: e.target.value.toUpperCase() })}
                      placeholder="Placa"
                    />
                    <button
                      onClick={() => delMoto(i)}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-destructive/40 bg-destructive/10 text-destructive"
                      aria-label="Remover moto"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Field label="Observações">
            <textarea
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              rows={2}
              className="w-full resize-none rounded-xl border border-input bg-input-bg px-3 py-2.5 text-sm focus:border-primary focus:outline-none"
            />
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
