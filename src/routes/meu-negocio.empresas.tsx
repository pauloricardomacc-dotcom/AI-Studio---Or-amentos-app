import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Building2,
  Pencil,
  CheckCircle2,
  Image as ImageIcon,
  Wand2,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import {
  loadEmpresas,
  addEmpresa,
  updateEmpresa,
  deleteEmpresa,
  getEmpresaAtivaId,
  setEmpresaAtivaId,
  type Empresa,
} from "@/lib/empresa";
import { extrairCoresDaLogo, fileToDataUrl } from "@/lib/cores-logo";

export const Route = createFileRoute("/meu-negocio/empresas")({
  component: EmpresasPage,
});

function EmpresasPage() {
  const navigate = useNavigate();
  const [lista, setLista] = useState<Empresa[]>(() => loadEmpresas());
  const [ativaId, setAtivaIdState] = useState<string | null>(() => getEmpresaAtivaId());
  const [editando, setEditando] = useState<Empresa | null>(null);
  const [novaOpen, setNovaOpen] = useState(false);

  const refresh = () => {
    setLista(loadEmpresas());
    setAtivaIdState(getEmpresaAtivaId());
  };

  const ativar = (id: string) => {
    setEmpresaAtivaId(id);
    setAtivaIdState(id);
    toast.success("Empresa selecionada para os próximos orçamentos");
  };

  const excluir = (e: Empresa) => {
    if (!confirm(`Excluir empresa "${e.nome}"?`)) return;
    deleteEmpresa(e.id);
    refresh();
    toast.success("Empresa excluída");
  };

  return (
    <div className="px-4 pb-24 pt-4">
      <div className="mb-4 flex items-center gap-3">
        <button
          onClick={() => navigate({ to: "/home" })}
          aria-label="Voltar"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-foreground active:scale-95"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground">Meu Negócio</p>
          <h1 className="truncate text-2xl font-bold">Empresas</h1>
        </div>
        <button
          onClick={() => setNovaOpen(true)}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-glow active:scale-95"
        >
          <Plus className="h-4 w-4" /> Nova
        </button>
      </div>

      <p className="mb-3 text-xs text-muted-foreground">
        Empresas cadastradas aparecem como opção ao gerar o PDF do orçamento. As cores
        são detectadas automaticamente a partir da logo enviada.
      </p>

      {lista.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
          <Building2 className="mx-auto mb-2 h-10 w-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Nenhuma empresa cadastrada ainda.
          </p>
          <button
            onClick={() => setNovaOpen(true)}
            className="mt-3 rounded-xl bg-gradient-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow"
          >
            Cadastrar primeira empresa
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {lista.map((e) => {
            const ativa = e.id === ativaId;
            return (
              <div
                key={e.id}
                className={`rounded-2xl border bg-card p-3 shadow-card ${
                  ativa ? "border-primary" : "border-border"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0a0a0a]">
                    {e.logo ? (
                      <img src={e.logo} alt={e.nome} className="h-full w-full object-contain p-1" />
                    ) : (
                      <ImageIcon className="h-6 w-6 text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{e.nome}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {e.cnpj || "Sem CNPJ"} • {e.telefone || "Sem telefone"}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span
                        className="h-3 w-3 rounded-full border border-border"
                        style={{ background: e.corPrimaria }}
                        aria-label="Cor primária"
                      />
                      <span
                        className="h-3 w-3 rounded-full border border-border"
                        style={{ background: e.corAccent }}
                        aria-label="Cor de destaque"
                      />
                      {e.coresAuto && (
                        <span className="ml-1 text-[10px] text-muted-foreground">auto</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <button
                    onClick={() => ativar(e.id)}
                    disabled={ativa}
                    className={`flex min-h-10 items-center justify-center gap-1 rounded-lg text-xs font-semibold ${
                      ativa
                        ? "bg-primary/15 text-primary"
                        : "border border-border bg-surface text-foreground"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {ativa ? "Ativa" : "Usar"}
                  </button>
                  <button
                    onClick={() => setEditando(e)}
                    className="flex min-h-10 items-center justify-center gap-1 rounded-lg border border-border bg-surface text-xs font-semibold"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Editar
                  </button>
                  <button
                    onClick={() => excluir(e)}
                    className="flex min-h-10 items-center justify-center gap-1 rounded-lg border border-destructive/40 bg-destructive/10 text-xs font-semibold text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Excluir
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(novaOpen || editando) && (
        <EmpresaModal
          empresa={editando}
          onClose={() => {
            setNovaOpen(false);
            setEditando(null);
          }}
          onSaved={() => {
            refresh();
            setNovaOpen(false);
            setEditando(null);
          }}
        />
      )}

      <p className="mt-6 text-center text-[11px] text-muted-foreground">
        Voltar para <Link to="/home" className="text-primary">início</Link>
      </p>
    </div>
  );
}

function EmpresaModal({
  empresa,
  onClose,
  onSaved,
}: {
  empresa: Empresa | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [nome, setNome] = useState(empresa?.nome ?? "");
  const [cnpj, setCnpj] = useState(empresa?.cnpj ?? "");
  const [telefone, setTelefone] = useState(empresa?.telefone ?? "");
  const [endereco, setEndereco] = useState(empresa?.endereco ?? "");
  const [logo, setLogo] = useState(empresa?.logo ?? "");
  const [corPrimaria, setCorPrimaria] = useState(empresa?.corPrimaria ?? "#dc2626");
  const [corAccent, setCorAccent] = useState(empresa?.corAccent ?? "#facc15");
  const [coresAuto, setCoresAuto] = useState(empresa?.coresAuto ?? true);
  const [extraindo, setExtraindo] = useState(false);

  const onPickLogo = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Selecione um arquivo de imagem");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Logo deve ter até 2 MB");
      return;
    }
    const dataUrl = await fileToDataUrl(file);
    setLogo(dataUrl);
    if (coresAuto) {
      await detectarCores(dataUrl);
    }
  };

  const detectarCores = async (src = logo) => {
    if (!src) {
      toast.error("Anexe uma logo primeiro");
      return;
    }
    setExtraindo(true);
    try {
      const cores = await extrairCoresDaLogo(src);
      setCorPrimaria(cores.primaria);
      setCorAccent(cores.accent);
      toast.success("Cores extraídas da logo");
    } finally {
      setExtraindo(false);
    }
  };

  const salvar = () => {
    if (!nome.trim()) {
      toast.error("Informe o nome da empresa");
      return;
    }
    const dados = {
      nome: nome.trim(),
      cnpj: cnpj.trim(),
      telefone: telefone.trim(),
      endereco: endereco.trim(),
      logo,
      corPrimaria,
      corAccent,
      coresAuto,
    };
    if (empresa) {
      updateEmpresa(empresa.id, dados);
      toast.success("Empresa atualizada");
    } else {
      addEmpresa(dados);
      toast.success("Empresa cadastrada");
    }
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-border bg-card p-4 pb-8 safe-bottom sm:rounded-2xl"
      >
        <h2 className="mb-3 text-base font-bold">
          {empresa ? "Editar empresa" : "Nova empresa"}
        </h2>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Logo</label>
            <div className="flex items-center gap-3">
              <button
                onClick={() => fileRef.current?.click()}
                className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-[#0a0a0a]"
              >
                {logo ? (
                  <img src={logo} alt="Logo" className="h-full w-full object-contain p-1" />
                ) : (
                  <ImageIcon className="h-6 w-6 text-muted-foreground" />
                )}
              </button>
              <div className="flex-1 space-y-1.5">
                <button
                  onClick={() => fileRef.current?.click()}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold"
                >
                  {logo ? "Trocar logo" : "Anexar logo (PNG/JPG)"}
                </button>
                {logo && (
                  <button
                    onClick={() => detectarCores()}
                    disabled={extraindo}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-glow disabled:opacity-60"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    {extraindo ? "Detectando..." : "Detectar cores da logo"}
                  </button>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void onPickLogo(f);
                  e.target.value = "";
                }}
              />
            </div>
          </div>

          <Field label="Nome da empresa">
            <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Art's Motos" />
          </Field>
          <Field label="CNPJ">
            <Input value={cnpj} onChange={(e) => setCnpj(e.target.value)} placeholder="00.000.000/0000-00" />
          </Field>
          <Field label="Telefone">
            <Input value={telefone} onChange={(e) => setTelefone(e.target.value)} placeholder="(00) 00000-0000" />
          </Field>
          <Field label="Endereço">
            <Input value={endereco} onChange={(e) => setEndereco(e.target.value)} placeholder="Rua, número, bairro, cidade" />
          </Field>

          <div className="rounded-xl border border-border bg-surface-elevated p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-muted-foreground">
                Cores do PDF
              </span>
              <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <input
                  type="checkbox"
                  checked={coresAuto}
                  onChange={(e) => setCoresAuto(e.target.checked)}
                />
                Auto a partir da logo
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Primária" value={corPrimaria} onChange={setCorPrimaria} />
              <ColorField label="Destaque" value={corAccent} onChange={setCorAccent} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              onClick={onClose}
              className="rounded-xl border border-border bg-surface py-2.5 text-sm font-semibold text-muted-foreground"
            >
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

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex items-center gap-2 rounded-lg border border-border bg-card p-2">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-9 cursor-pointer rounded border-0 bg-transparent"
      />
      <div className="min-w-0 flex-1">
        <p className="text-[10px] uppercase text-muted-foreground">{label}</p>
        <p className="truncate text-xs font-mono">{value}</p>
      </div>
    </label>
  );
}
