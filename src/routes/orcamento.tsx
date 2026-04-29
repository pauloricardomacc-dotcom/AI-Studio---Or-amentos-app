import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, Eye, FilePlus, RotateCcw, Save, UserPlus, BookmarkPlus, Percent, Pencil, X, DollarSign } from "lucide-react";
import { toast } from "sonner";
import {
  loadCatalogo,
  loadCategorias,
  loadClientes,
  loadHistorico,
  loadEmAndamento,
  saveEmAndamento,
  clearEmAndamento,
  saveClientes,
  saveCatalogo,
  addOrcamentoHistorico,
  formatBRL,
  formatTelefone,
  getNextOrcamentoNumero,
  commitOrcamentoNumero,
  limparLixeiraExpirados,
  uid,
  type CatalogoItem,
  type Categoria,
  type Cliente,
  type OrcamentoEmAndamento,
} from "@/lib/storage";
import { CatalogoAutocomplete } from "@/components/CatalogoAutocomplete";
import { ClienteAutocomplete } from "@/components/ClienteAutocomplete";
import { EscolherMotoModal } from "@/components/EscolherMotoModal";
import { OrcamentoModal } from "@/components/OrcamentoModal";
import type { OrcamentoData, DescontoCategoriaResumo } from "@/components/orcamento-types";
import { usePwaRegister } from "@/hooks/usePwaRegister";
import { confirmarAcao } from "@/hooks/usePreferencias";
import {
  loadEmpresas,
  getEmpresaAtivaId,
  setEmpresaAtivaId,
  type Empresa,
} from "@/lib/empresa";
import { Building2 } from "lucide-react";

type SearchParams = { editar?: string };

export const Route = createFileRoute("/orcamento")({
  component: NovoOrcamentoPage,
  validateSearch: (s: Record<string, unknown>): SearchParams => ({
    editar: typeof s.editar === "string" ? s.editar : undefined,
  }),
});

type ItemOrcamento = { id: string; nome: string; qtd: number; preco: number; categoriaId?: string | null };

const todayISO = () => {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
};

function NovoOrcamentoPage() {
  usePwaRegister();
  const navigate = useNavigate();
  const search = useSearch({ from: "/orcamento" });

  // Dados da oficina e config são travados — não mais lidos aqui
  const [categorias, setCategorias] = useState<Categoria[]>(() => loadCategorias());
  const [catalogo, setCatalogo] = useState<CatalogoItem[]>(() => loadCatalogo());
  const [clientes, setClientes] = useState<Cliente[]>(() => loadClientes());
  const [empresas, setEmpresas] = useState<Empresa[]>(() => loadEmpresas());
  const [empresaId, setEmpresaId] = useState<string | null>(() => getEmpresaAtivaId());

  const [numero, setNumero] = useState<number>(() => getNextOrcamentoNumero());
  const [data, setData] = useState(todayISO());
  const [cliente, setCliente] = useState("");
  const [telCliente, setTelCliente] = useState("");
  const [modelo, setModelo] = useState("");
  const [cor, setCor] = useState("");
  const [placa, setPlaca] = useState("");
  const [observacoes, setObservacoes] = useState("");

  const [novoNome, setNovoNome] = useState("");
  const [novoQtd, setNovoQtd] = useState("1");
  const [novoPreco, setNovoPreco] = useState("");
  /** Categoria do item que está sendo adicionado (vem do catálogo ou seleção manual). */
  const [novoCategoriaId, setNovoCategoriaId] = useState<string | null>(null);

  const [itens, setItens] = useState<ItemOrcamento[]>([]);
  /** Modo de desconto escolhido pelo usuário. */
  type DescontoModoUI = "nenhum" | "total" | "categoria";
  type DescontoUnidade = "percentual" | "valor";
  type DescontoEntrada = { unidade: DescontoUnidade; valor: string };
  const [descontoModo, setDescontoModo] = useState<DescontoModoUI>("nenhum");
  const [descontoTotal, setDescontoTotal] = useState<DescontoEntrada>({ unidade: "percentual", valor: "" });
  /** Categoria → entrada de desconto. Apenas categorias adicionadas pelo usuário aparecem. */
  const [descontosCategoria, setDescontosCategoria] = useState<Record<string, DescontoEntrada>>({});
  /** Picker para adicionar nova categoria de desconto. */
  const [showAddCatDesconto, setShowAddCatDesconto] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  /** Item da lista que está sendo editado inline. */
  const [editandoItemId, setEditandoItemId] = useState<string | null>(null);
  const [editandoItemNome, setEditandoItemNome] = useState("");
  const [editandoItemPreco, setEditandoItemPreco] = useState("");
  const [editandoItemQtd, setEditandoItemQtd] = useState("1");
  const [motoPicker, setMotoPicker] = useState<Cliente | null>(null);

  // Quick save no catálogo (mini modal)
  const [showSaveCatalogo, setShowSaveCatalogo] = useState(false);
  const [novoCatCategoriaId, setNovoCatCategoriaId] = useState("");

  // Limpa lixeira expirada ao montar
  useEffect(() => {
    limparLixeiraExpirados();
  }, []);

  const hidratado = useRef(false);

  // Hidratar (do query "editar" do histórico OU do em andamento)
  useEffect(() => {
    if (hidratado.current) return;
    hidratado.current = true;

    if (search.editar) {
      const h = loadHistorico().find((o) => o.id === search.editar);
      if (h) {
        const emAndamento = loadEmAndamento();
        if (emAndamento && emAndamento.numero !== h.numero) {
          if (
            !confirm(
              "Você tem um orçamento em andamento. Deseja descartá-lo e carregar este para edição?",
            )
          ) {
            navigate({ to: "/orcamento", search: {} });
            return;
          }
        }
        setEditandoId(h.id);
        setNumero(h.numero);
        setData(h.dataOrcamento);
        setCliente(h.cliente.nome);
        setTelCliente(h.cliente.telefone);
        setModelo(h.moto.modelo);
        setCor(h.moto.cor);
        setPlaca(h.moto.placa);
        setObservacoes(h.observacoes);
        setItens(
          h.itens.map((i) => ({
            id: uid(),
            nome: i.nome,
            qtd: i.quantidade,
            preco: i.precoUnitario,
            categoriaId: i.categoriaId ?? null,
          })),
        );
        // Hidrata desconto a partir do histórico
        if (h.descontosCategoria && h.descontosCategoria.length > 0) {
          setDescontoModo("categoria");
          const map: Record<string, DescontoEntrada> = {};
          for (const d of h.descontosCategoria) {
            map[d.categoriaId] = {
              unidade: (d.modo === "valor" ? "valor" : "percentual"),
              valor: d.modo === "valor" ? String(d.valor) : String(d.pct),
            };
          }
          setDescontosCategoria(map);
        } else if (h.desconto > 0 || (h.valorDesconto > 0)) {
          setDescontoModo("total");
          setDescontoTotal({
            unidade: h.descontoModo === "valor" ? "valor" : "percentual",
            valor: h.descontoModo === "valor" ? String(h.valorDesconto) : String(h.desconto),
          });
        }
        clearEmAndamento();
        navigate({ to: "/orcamento", search: {} });
        return;
      }
    }

    const ea = loadEmAndamento();
    if (ea) {
      setNumero(ea.numero);
      setData(ea.data || todayISO());
      setCliente(ea.cliente);
      setTelCliente(ea.telCliente);
      setModelo(ea.modelo);
      setCor(ea.cor);
      setPlaca(ea.placa);
      setObservacoes(ea.observacoes);
      setItens((ea.itens || []).map((i) => ({ ...i, categoriaId: i.categoriaId ?? null })));
      // Reidratar desconto
      if (ea.descontosCategoriaPct && Object.keys(ea.descontosCategoriaPct).length > 0) {
        setDescontoModo("categoria");
        const map: Record<string, DescontoEntrada> = {};
        for (const [k, v] of Object.entries(ea.descontosCategoriaPct)) {
          if (typeof v === "string") {
            map[k] = { unidade: "percentual", valor: v };
          } else {
            map[k] = { unidade: v.modo === "valor" ? "valor" : "percentual", valor: v.valor };
          }
        }
        setDescontosCategoria(map);
      } else if (ea.descontoPct) {
        setDescontoModo("total");
        setDescontoTotal({
          unidade: ea.descontoModo === "valor" ? "valor" : "percentual",
          valor: ea.descontoPct,
        });
      }
    }
  }, [search.editar, navigate]);

  // Reload de catálogo/clientes/empresas ao voltar para a tela
  useEffect(() => {
    const onFocus = () => {
      setCategorias(loadCategorias());
      setCatalogo(loadCatalogo());
      setClientes(loadClientes());
      setEmpresas(loadEmpresas());
      setEmpresaId(getEmpresaAtivaId());
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  // Auto-save em andamento
  useEffect(() => {
    if (!hidratado.current) return;
    const temDesconto =
      (descontoModo === "total" && descontoTotal.valor) ||
      (descontoModo === "categoria" && Object.keys(descontosCategoria).length > 0);
    const tem =
      cliente || telCliente || modelo || cor || placa || observacoes ||
      itens.length > 0 || temDesconto;
    if (!tem && !editandoId) {
      // nada digitado, não salva nada
      return;
    }
    const descontosCatPayload: Record<string, { modo: "percentual" | "valor"; valor: string }> = {};
    if (descontoModo === "categoria") {
      for (const [k, v] of Object.entries(descontosCategoria)) {
        descontosCatPayload[k] = { modo: v.unidade, valor: v.valor };
      }
    }
    const payload: OrcamentoEmAndamento = {
      numero,
      data,
      cliente,
      telCliente,
      modelo,
      cor,
      placa,
      observacoes,
      itens,
      descontoPct: descontoModo === "total" ? descontoTotal.valor : "",
      descontoModo: descontoModo === "total" ? (descontoTotal.unidade === "valor" ? "valor" : "percentual") : undefined,
      descontosCategoriaPct: descontoModo === "categoria" ? descontosCatPayload : undefined,
    };
    saveEmAndamento(payload);
  }, [
    numero, data, cliente, telCliente, modelo, cor, placa, observacoes,
    itens, descontoModo, descontoTotal, descontosCategoria, editandoId,
  ]);

  const subtotal = useMemo(
    () => itens.reduce((s, i) => s + i.preco * i.qtd, 0),
    [itens],
  );

  /** Categorias presentes nos itens atuais (para o picker de "adicionar categoria"). */
  const categoriasDoOrcamento = useMemo(() => {
    const ids = new Set<string>();
    for (const it of itens) {
      if (it.categoriaId) ids.add(it.categoriaId);
    }
    return categorias.filter((c) => ids.has(c.id));
  }, [itens, categorias]);

  /** Subtotal por categoria. */
  const subtotalPorCategoria = useMemo(() => {
    const map: Record<string, number> = {};
    for (const it of itens) {
      const k = it.categoriaId ?? "__sem__";
      map[k] = (map[k] ?? 0) + it.preco * it.qtd;
    }
    return map;
  }, [itens]);

  /** Resolve uma entrada de desconto (modo + valor) em { pct, valor }. */
  function resolveDesconto(base: number, entrada: DescontoEntrada): { pct: number; valor: number } {
    const num = parseFloat((entrada.valor ?? "").replace(",", ".")) || 0;
    if (base <= 0 || num <= 0) return { pct: 0, valor: 0 };
    if (entrada.unidade === "valor") {
      const valor = Math.min(num, base);
      const pct = (valor / base) * 100;
      return { pct, valor };
    }
    const pct = Math.max(0, Math.min(100, num));
    return { pct, valor: (base * pct) / 100 };
  }

  /** Resumo dos descontos por categoria já calculados. */
  const descontosCategoriaResumo: DescontoCategoriaResumo[] = useMemo(() => {
    if (descontoModo !== "categoria") return [];
    const res: DescontoCategoriaResumo[] = [];
    for (const [catId, entrada] of Object.entries(descontosCategoria)) {
      const cat = categorias.find((c) => c.id === catId);
      if (!cat) continue;
      const sub = subtotalPorCategoria[catId] ?? 0;
      const { pct, valor } = resolveDesconto(sub, entrada);
      if (valor <= 0) continue;
      res.push({
        categoriaId: cat.id,
        categoriaNome: cat.nome,
        subtotal: sub,
        pct,
        valor,
      });
    }
    return res;
  }, [descontoModo, descontosCategoria, categorias, subtotalPorCategoria]);

  const totalDescontosCategoria = descontosCategoriaResumo.reduce((s, d) => s + d.valor, 0);
  const baseAposCategorias = subtotal - totalDescontosCategoria;
  const descontoTotalCalc = descontoModo === "total"
    ? resolveDesconto(subtotal, descontoTotal)
    : { pct: 0, valor: 0 };
  const pct = descontoTotalCalc.pct;
  const descontoValor = descontoTotalCalc.valor;
  const total = (descontoModo === "total" ? subtotal - descontoValor : baseAposCategorias);

  /** Cliente já existe na base? (busca por nome case-insensitive) */
  const clienteExistente = useMemo(() => {
    const q = cliente.trim().toLowerCase();
    if (!q) return null;
    return clientes.find((c) => c.nome.trim().toLowerCase() === q) ?? null;
  }, [cliente, clientes]);

  /** Item já existe no catálogo? */
  const itemExistente = useMemo(() => {
    const q = novoNome.trim().toLowerCase();
    if (!q) return null;
    return catalogo.find((i) => i.nome.trim().toLowerCase() === q) ?? null;
  }, [novoNome, catalogo]);

  const podeSalvarCliente = !!cliente.trim() && !clienteExistente;
  const precoNum = parseFloat(novoPreco.replace(",", ".")) || 0;
  const podeSalvarItemCatalogo = !!novoNome.trim() && !itemExistente && precoNum > 0;

  const limparTudo = (msg = "Deseja iniciar um novo orçamento? Os dados atuais serão perdidos.") => {
    if (!confirmarAcao("limparOrcamento", msg)) return;
    setCliente("");
    setTelCliente("");
    setModelo("");
    setCor("");
    setPlaca("");
    setObservacoes("");
    setItens([]);
    setDescontoModo("nenhum");
    setDescontoTotal({ unidade: "percentual", valor: "" });
    setDescontosCategoria({});
    setNovoNome("");
    setNovoPreco("");
    setNovoQtd("1");
    setNovoCategoriaId(null);
    setData(todayISO());
    setEditandoId(null);
    clearEmAndamento();
    setNumero(getNextOrcamentoNumero());
  };

  const adicionarItem = () => {
    if (!novoNome.trim()) {
      toast.error("Informe o nome do item");
      return;
    }
    const qtd = parseInt(novoQtd, 10) || 1;
    const preco = parseFloat(novoPreco.replace(",", ".")) || 0;
    setItens((prev) => [
      ...prev,
      { id: uid(), nome: novoNome.trim(), qtd, preco, categoriaId: novoCategoriaId },
    ]);
    setNovoNome("");
    setNovoQtd("1");
    setNovoPreco("");
    setNovoCategoriaId(null);
    toast.success("Item adicionado");
  };

  /** Carrega item do catálogo no formulário para o usuário ajustar quantidade/preço antes de adicionar. */
  const adicionarDoCatalogo = (item: CatalogoItem) => {
    setNovoNome(item.nome);
    setNovoPreco(String(item.preco));
    setNovoQtd("1");
    setNovoCategoriaId(item.categoriaId ?? null);
    toast.message(`"${item.nome}" carregado`, {
      description: "Ajuste a quantidade ou o preço e toque em \"Adicionar à lista\".",
    });
  };

  const removerItem = (id: string) => {
    const item = itens.find((i) => i.id === id);
    if (item && !confirmarAcao("excluirItem", `Remover "${item.nome}" do orçamento?`)) return;
    setItens((prev) => prev.filter((i) => i.id !== id));
    if (editandoItemId === id) cancelarEdicaoItem();
  };

  const iniciarEdicaoItem = (it: ItemOrcamento) => {
    setEditandoItemId(it.id);
    setEditandoItemNome(it.nome);
    setEditandoItemPreco(String(it.preco));
    setEditandoItemQtd(String(it.qtd));
  };
  const cancelarEdicaoItem = () => {
    setEditandoItemId(null);
    setEditandoItemNome("");
    setEditandoItemPreco("");
    setEditandoItemQtd("1");
  };
  const salvarEdicaoItem = () => {
    if (!editandoItemId) return;
    if (!editandoItemNome.trim()) {
      toast.error("Informe o nome do item");
      return;
    }
    const qtd = parseInt(editandoItemQtd, 10) || 1;
    const preco = parseFloat(editandoItemPreco.replace(",", ".")) || 0;
    setItens((prev) =>
      prev.map((i) =>
        i.id === editandoItemId
          ? { ...i, nome: editandoItemNome.trim(), qtd, preco }
          : i,
      ),
    );
    cancelarEdicaoItem();
    toast.success("Item atualizado");
  };

  const visualizar = () => {
    if (itens.length === 0) {
      toast.error("Adicione ao menos um item");
      return;
    }
    setModalOpen(true);
  };

  const salvarOrcamento = () => {
    if (!cliente.trim()) {
      toast.error("Preencha ao menos o nome do cliente antes de salvar.");
      return;
    }
    addOrcamentoHistorico({
      id: editandoId ?? uid(),
      numero,
      dataCriacao: new Date().toISOString(),
      cliente: { nome: cliente, telefone: telCliente },
      moto: { modelo, cor, placa },
      dataOrcamento: data,
      itens: itens.map((i) => ({
        nome: i.nome,
        quantidade: i.qtd,
        precoUnitario: i.preco,
        subtotal: i.preco * i.qtd,
        categoriaId: i.categoriaId ?? null,
      })),
      desconto: pct,
      valorDesconto: descontoValor,
      descontoModo: descontoModo === "total"
        ? (descontoTotal.unidade === "valor" ? "valor" : "percentual")
        : undefined,
      descontosCategoria: descontosCategoriaResumo.map((d) => {
        const entrada = descontosCategoria[d.categoriaId];
        return {
          categoriaId: d.categoriaId,
          categoriaNome: d.categoriaNome,
          subtotal: d.subtotal,
          pct: d.pct,
          valor: d.valor,
          modo: entrada?.unidade === "valor" ? "valor" : "percentual",
        };
      }),
      total,
      observacoes,
      status: "salvo",
    });
    commitOrcamentoNumero(numero);
    clearEmAndamento();
    toast.success(`Orçamento nº ${String(numero).padStart(4, "0")} salvo com sucesso!`);
    setEditandoId(null);
    setCliente("");
    setTelCliente("");
    setModelo("");
    setCor("");
    setPlaca("");
    setObservacoes("");
    setItens([]);
    setDescontoModo("nenhum");
    setDescontoTotal({ unidade: "percentual", valor: "" });
    setDescontosCategoria({});
    setData(todayISO());
    setNumero(numero + 1);
  };

  const aplicarCliente = (c: Cliente) => {
    setCliente(c.nome);
    setTelCliente(c.telefone);
    if (c.motos.length === 1) {
      setModelo(c.motos[0].modelo);
      setCor(c.motos[0].cor);
      setPlaca(c.motos[0].placa);
    } else if (c.motos.length > 1) {
      setMotoPicker(c);
    }
  };

  const salvarClienteRapido = () => {
    if (!cliente.trim()) return;
    const novo: Cliente = {
      id: uid(),
      nome: cliente.trim(),
      telefone: telCliente,
      motos:
        modelo || placa || cor
          ? [{ modelo, cor, placa }]
          : [],
      observacoes: "",
    };
    const next = [...clientes, novo];
    setClientes(next);
    saveClientes(next);
    toast.success(`Cliente ${novo.nome} salvo com sucesso!`);
  };

  const abrirSaveCatalogo = () => {
    setNovoCatCategoriaId(categorias[0]?.id ?? "");
    setShowSaveCatalogo(true);
  };

  const salvarItemCatalogoRapido = () => {
    if (!novoNome.trim() || precoNum <= 0) {
      toast.error("Informe nome e preço do item");
      return;
    }
    if (!novoCatCategoriaId) {
      toast.error("Selecione uma categoria");
      return;
    }
    const novo: CatalogoItem = {
      id: uid(),
      nome: novoNome.trim(),
      categoriaId: novoCatCategoriaId,
      preco: precoNum,
    };
    const next = [...catalogo, novo];
    setCatalogo(next);
    saveCatalogo(next);
    // Adiciona automaticamente à lista do orçamento
    setItens((prev) => [
      ...prev,
      { id: uid(), nome: novo.nome, qtd: parseInt(novoQtd, 10) || 1, preco: novo.preco, categoriaId: novo.categoriaId },
    ]);
    setNovoNome("");
    setNovoPreco("");
    setNovoQtd("1");
    setNovoCategoriaId(null);
    setShowSaveCatalogo(false);
    toast.success("Item salvo no catálogo e adicionado!");
  };

  const empresaSelecionada = empresas.find((e) => e.id === empresaId) ?? null;

  const orcamentoData: OrcamentoData = {
    numero,
    data,
    cliente,
    telefoneCliente: telCliente,
    modelo,
    cor,
    placa,
    observacoes,
    itens,
    subtotal,
    descontosPorCategoria: descontosCategoriaResumo,
    descontoPct: pct,
    descontoValor,
    total,
    empresa: empresaSelecionada,
  };

  /** Pode visualizar somente quando há cliente E ao menos 1 item. */
  const podeVisualizar = !!cliente.trim() && itens.length > 0;

  return (
    <div className="px-4 pb-6 pt-4">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            {editandoId ? "Editando" : "Orçamento"}
          </p>
          <h1 className="text-2xl font-bold">
            Nº <span className="text-primary">{String(numero).padStart(4, "0")}</span>
          </h1>
        </div>
        <button
          onClick={() => limparTudo()}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-glow transition-smooth active:scale-95"
        >
          <FilePlus className="h-4 w-4" />
          Novo
        </button>
      </div>

      {/* Bloco 0 — Empresa emissora */}
      <Card title="Empresa do orçamento">
        {empresas.length === 0 ? (
          <button
            onClick={() => navigate({ to: "/meu-negocio/empresas" })}
            className="flex w-full items-center gap-3 rounded-xl border border-dashed border-border bg-surface-elevated p-3 text-left"
          >
            <Building2 className="h-5 w-5 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Nenhuma empresa cadastrada</p>
              <p className="text-xs text-muted-foreground">
                Toque para cadastrar a primeira (opcional). O PDF usará a Art's Motos como padrão.
              </p>
            </div>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 shrink-0 text-primary" />
            <select
              value={empresaId ?? ""}
              onChange={(e) => {
                const id = e.target.value || null;
                setEmpresaId(id);
                setEmpresaAtivaId(id);
              }}
              className="min-w-0 flex-1 rounded-xl border border-input bg-input-bg px-3 py-2.5 text-sm focus:border-primary focus:outline-none"
            >
              <option value="">— Padrão (Art's Motos) —</option>
              {empresas.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          </div>
        )}
      </Card>

      {/* Bloco 1 — Cliente / Moto */}
      <Card title="Cliente e Moto">
        <Field label="Nome do cliente">
          <ClienteAutocomplete
            clientes={clientes}
            value={cliente}
            onChange={setCliente}
            onSelect={aplicarCliente}
            placeholder="João Silva (busca por nome)"
          />
        </Field>
        <Field label="Telefone">
          <ClienteAutocomplete
            clientes={clientes}
            value={telCliente}
            onChange={(v) => setTelCliente(formatTelefone(v))}
            onSelect={aplicarCliente}
            campo="telefone"
            placeholder="(11) 99999-9999 — busca clientes"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Modelo da moto">
            <Input value={modelo} onChange={(e) => setModelo(e.target.value)} placeholder="CB 300" />
          </Field>
          <Field label="Cor">
            <Input value={cor} onChange={(e) => setCor(e.target.value)} placeholder="Vermelha" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Placa">
            <ClienteAutocomplete
              clientes={clientes}
              value={placa}
              onChange={(v) => setPlaca(v.toUpperCase())}
              onSelect={aplicarCliente}
              campo="placa"
              placeholder="ABC1D23 — busca clientes"
            />
          </Field>
          <Field label="Data">
            <Input type="date" value={data} onChange={(e) => setData(e.target.value)} />
          </Field>
        </div>
        {podeSalvarCliente && (
          <button
            onClick={salvarClienteRapido}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-primary bg-transparent text-sm font-semibold text-primary transition-smooth active:scale-[0.98]"
          >
            <UserPlus className="h-4 w-4" />
            💾 Salvar Cliente
          </button>
        )}
      </Card>
      <Card title="Adicionar Item ou Produto">
        <p className="-mt-1 mb-2 text-[11px] text-muted-foreground">
          Toque em um item do catálogo para carregá-lo no formulário, ajustar quantidade/preço e então adicionar à lista.
        </p>
        <CatalogoAutocomplete
          catalogo={catalogo}
          categorias={categorias}
          onSelect={adicionarDoCatalogo}
        />
        <div className="mt-3">
          <Field label="Item ou Produto">
            <Input
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              placeholder="Ex: Troca de óleo, Pastilha de freio..."
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantidade">
              <Input
                type="number"
                min="1"
                value={novoQtd}
                onChange={(e) => setNovoQtd(e.target.value)}
              />
            </Field>
            <Field label="Preço unitário (R$)">
              <Input
                type="number"
                step="0.01"
                min="0"
                value={novoPreco}
                onChange={(e) => setNovoPreco(e.target.value)}
                placeholder="0,00"
              />
            </Field>
          </div>
          <Field label="Categoria (para descontos)">
            <select
              value={novoCategoriaId ?? ""}
              onChange={(e) => setNovoCategoriaId(e.target.value || null)}
              className="w-full rounded-xl border border-input bg-input-bg px-3 py-2.5 text-sm focus:border-primary focus:outline-none"
            >
              <option value="">— Sem categoria —</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </Field>
          <button
            onClick={adicionarItem}
            className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary font-semibold text-primary-foreground shadow-glow transition-smooth active:scale-[0.98]"
          >
            <Plus className="h-5 w-5" /> Adicionar à lista
          </button>
          {podeSalvarItemCatalogo && !showSaveCatalogo && (
            <button
              onClick={abrirSaveCatalogo}
              className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-primary bg-transparent text-sm font-semibold text-primary transition-smooth active:scale-[0.98]"
            >
              <BookmarkPlus className="h-4 w-4" />
              💾 Salvar no Catálogo
            </button>
          )}
          {showSaveCatalogo && (
            <div className="mt-3 rounded-xl border border-primary/40 bg-primary/5 p-3">
              <p className="mb-2 text-xs font-semibold text-primary">
                Salvar "{novoNome}" no catálogo
              </p>
              <Field label="Categoria">
                <select
                  value={novoCatCategoriaId}
                  onChange={(e) => setNovoCatCategoriaId(e.target.value)}
                  className="w-full rounded-xl border border-input bg-input-bg px-3 py-2.5 text-sm focus:border-primary focus:outline-none"
                >
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </Field>
              <p className="mb-2 mt-1 text-xs text-muted-foreground">
                Preço: <span className="font-semibold text-primary">{formatBRL(precoNum)}</span>
              </p>
              <div className="flex gap-2">
                <button
                  onClick={salvarItemCatalogoRapido}
                  className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-gradient-primary text-sm font-semibold text-primary-foreground shadow-glow"
                >
                  Confirmar e Salvar (e adicionar à lista)
                </button>
                <button
                  onClick={() => setShowSaveCatalogo(false)}
                  className="rounded-xl border border-border px-4 text-sm text-muted-foreground"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Bloco 3 — Lista */}
      <Card title="Itens do Orçamento">
        {itens.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border py-6 text-center text-sm text-muted-foreground">
            Nenhum item adicionado ainda.
          </p>
        ) : (
          <div className="space-y-2">
            {itens.map((it) => {
              const cat = it.categoriaId ? categorias.find((c) => c.id === it.categoriaId) : null;
              const editing = editandoItemId === it.id;
              if (editing) {
                return (
                  <div key={it.id} className="space-y-2 rounded-xl border border-primary/40 bg-primary/5 p-3">
                    <Field label="Item ou Produto">
                      <Input value={editandoItemNome} onChange={(e) => setEditandoItemNome(e.target.value)} />
                    </Field>
                    <div className="grid grid-cols-2 gap-2">
                      <Field label="Quantidade">
                        <Input type="number" min="1" value={editandoItemQtd} onChange={(e) => setEditandoItemQtd(e.target.value)} />
                      </Field>
                      <Field label="Preço (R$)">
                        <Input type="number" step="0.01" min="0" value={editandoItemPreco} onChange={(e) => setEditandoItemPreco(e.target.value)} />
                      </Field>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={salvarEdicaoItem} className="flex min-h-10 flex-1 items-center justify-center gap-1 rounded-lg bg-gradient-primary text-xs font-semibold text-primary-foreground">
                        <Save className="h-3.5 w-3.5" /> Salvar
                      </button>
                      <button onClick={cancelarEdicaoItem} className="rounded-lg border border-border px-3 text-xs text-muted-foreground">
                        Cancelar
                      </button>
                    </div>
                  </div>
                );
              }
              return (
                <div key={it.id} className="rounded-xl border border-border bg-surface-elevated px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-sm font-bold text-primary">
                      {it.qtd}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{it.nome}</p>
                      <p className="text-xs text-muted-foreground">{formatBRL(it.preco)} cada</p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold">{formatBRL(it.preco * it.qtd)}</p>
                    <button onClick={() => iniciarEdicaoItem(it)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-primary transition-smooth active:scale-90" aria-label="Editar">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => removerItem(it.id)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-destructive transition-smooth active:scale-90" aria-label="Remover">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {cat && (
                    <div className="mt-2 flex">
                      <span
                        className="inline-block max-w-full truncate rounded-md px-2 py-0.5 text-[11px] font-semibold text-white"
                        style={{ background: cat.cor }}
                      >
                        {cat.nome}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Totais */}
        <div className="mt-4 space-y-2 border-t border-border pt-3">
          <Row label="Subtotal" value={formatBRL(subtotal)} />

          {/* Novo seletor de desconto */}
          <div className="space-y-2 rounded-xl border border-border bg-surface-elevated p-3">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
              <Percent className="h-3.5 w-3.5" /> Desconto
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(["nenhum", "total", "categoria"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setDescontoModo(m);
                    if (m === "nenhum") {
                      setDescontoTotal({ unidade: "percentual", valor: "" });
                      setDescontosCategoria({});
                    }
                  }}
                  className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-smooth ${
                    descontoModo === m
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-surface text-muted-foreground"
                  }`}
                >
                  {m === "nenhum" ? "Nenhum" : m === "total" ? "Total" : "Por categoria"}
                </button>
              ))}
            </div>

            {descontoModo === "total" && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="flex shrink-0 overflow-hidden rounded-lg border border-border">
                    <button
                      onClick={() => setDescontoTotal((p) => ({ ...p, unidade: "percentual" }))}
                      className={`flex h-9 w-9 items-center justify-center text-xs font-bold ${descontoTotal.unidade === "percentual" ? "bg-primary text-primary-foreground" : "bg-surface text-muted-foreground"}`}
                      aria-label="Porcentagem"
                    >
                      <Percent className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setDescontoTotal((p) => ({ ...p, unidade: "valor" }))}
                      className={`flex h-9 w-9 items-center justify-center text-xs font-bold ${descontoTotal.unidade === "valor" ? "bg-primary text-primary-foreground" : "bg-surface text-muted-foreground"}`}
                      aria-label="Valor em reais"
                    >
                      R$
                    </button>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={descontoTotal.valor}
                    onChange={(e) => setDescontoTotal((p) => ({ ...p, valor: e.target.value }))}
                    placeholder={descontoTotal.unidade === "percentual" ? "Ex: 10" : "Ex: 50,00"}
                    className="min-w-0 flex-1 rounded-lg border border-input bg-input-bg px-2 py-1.5 text-sm focus:border-primary focus:outline-none"
                  />
                </div>
                {descontoValor > 0 && (
                  <div className="flex items-center justify-end">
                    <span className="text-xs font-semibold text-success">- {formatBRL(descontoValor)}</span>
                  </div>
                )}
              </div>
            )}

            {descontoModo === "categoria" && (
              <div className="space-y-2">
                {Object.keys(descontosCategoria).length === 0 && (
                  <p className="text-[11px] text-muted-foreground">
                    Adicione abaixo as categorias que receberão desconto.
                  </p>
                )}
                {Object.entries(descontosCategoria).map(([catId, entrada]) => {
                  const cat = categorias.find((c) => c.id === catId);
                  if (!cat) return null;
                  const sub = subtotalPorCategoria[catId] ?? 0;
                  const { valor } = resolveDesconto(sub, entrada);
                  return (
                    <div key={catId} className="space-y-1.5 rounded-lg border border-border bg-surface p-2">
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: cat.cor }} />
                        <span className="min-w-0 flex-1 truncate text-xs font-semibold">{cat.nome}</span>
                        <span className="shrink-0 text-[11px] text-muted-foreground">{formatBRL(sub)}</span>
                        <button
                          onClick={() => setDescontosCategoria((prev) => {
                            const n = { ...prev }; delete n[catId]; return n;
                          })}
                          className="shrink-0 text-muted-foreground hover:text-destructive"
                          aria-label="Remover categoria do desconto"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex shrink-0 overflow-hidden rounded-lg border border-border">
                          <button
                            onClick={() => setDescontosCategoria((prev) => ({ ...prev, [catId]: { ...entrada, unidade: "percentual" } }))}
                            className={`flex h-8 w-8 items-center justify-center text-xs font-bold ${entrada.unidade === "percentual" ? "bg-primary text-primary-foreground" : "bg-surface text-muted-foreground"}`}
                          >
                            <Percent className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => setDescontosCategoria((prev) => ({ ...prev, [catId]: { ...entrada, unidade: "valor" } }))}
                            className={`flex h-8 w-8 items-center justify-center text-xs font-bold ${entrada.unidade === "valor" ? "bg-primary text-primary-foreground" : "bg-surface text-muted-foreground"}`}
                          >
                            R$
                          </button>
                        </div>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={entrada.valor}
                          onChange={(e) => setDescontosCategoria((prev) => ({ ...prev, [catId]: { ...entrada, valor: e.target.value } }))}
                          placeholder="0"
                          className="min-w-0 flex-1 rounded-lg border border-input bg-input-bg px-2 py-1.5 text-sm focus:border-primary focus:outline-none"
                        />
                      </div>
                      {valor > 0 && (
                        <div className="flex items-center justify-end">
                          <span className="text-xs font-semibold text-success">- {formatBRL(valor)}</span>
                        </div>
                      )}
                    </div>
                  );
                })}

                {showAddCatDesconto ? (
                  <div className="rounded-lg border border-primary/40 bg-primary/5 p-2">
                    <p className="mb-1.5 text-[11px] font-semibold text-primary">Selecione a categoria:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {categoriasDoOrcamento
                        .filter((c) => !descontosCategoria[c.id])
                        .map((c) => (
                          <button
                            key={c.id}
                            onClick={() => {
                              setDescontosCategoria((prev) => ({ ...prev, [c.id]: { unidade: "percentual", valor: "" } }));
                              setShowAddCatDesconto(false);
                            }}
                            className="rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold text-foreground"
                            style={{ borderColor: c.cor }}
                          >
                            {c.nome}
                          </button>
                        ))}
                      {categoriasDoOrcamento.filter((c) => !descontosCategoria[c.id]).length === 0 && (
                        <span className="text-[11px] text-muted-foreground">
                          Nenhuma categoria disponível. Adicione itens com categoria para habilitar.
                        </span>
                      )}
                    </div>
                    <button onClick={() => setShowAddCatDesconto(false)} className="mt-2 text-[11px] text-muted-foreground">
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowAddCatDesconto(true)}
                    disabled={categoriasDoOrcamento.length === 0}
                    className="flex min-h-10 w-full items-center justify-center gap-1 rounded-lg border border-dashed border-primary/50 text-xs font-semibold text-primary disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" /> Adicionar desconto por categoria
                  </button>
                )}

                {totalDescontosCategoria > 0 && (
                  <Row label="Total de descontos" value={`- ${formatBRL(totalDescontosCategoria)}`} className="text-success" />
                )}
              </div>
            )}
          </div>

          <div className="mt-2 flex items-baseline justify-between rounded-xl bg-primary/10 px-3 py-3">
            <span className="text-sm font-semibold text-foreground">TOTAL</span>
            <span className="text-3xl font-extrabold text-primary">{formatBRL(total)}</span>
          </div>
        </div>
      </Card>

      {/* Bloco 4 — Observações */}
      <Card title="Observações">
        <textarea
          value={observacoes}
          onChange={(e) => setObservacoes(e.target.value)}
          placeholder="Ex: Moto necessita retorno para verificação do freio traseiro"
          rows={3}
          className="w-full resize-none rounded-xl border border-input bg-input-bg px-3 py-2.5 text-sm focus:border-primary focus:outline-none"
        />
      </Card>

      {/* Bloco 5 — Ações */}
      <div className="mt-4 grid grid-cols-1 gap-2">
        {podeVisualizar ? (
          <button
            onClick={visualizar}
            className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-gradient-primary text-base font-bold text-primary-foreground shadow-glow transition-smooth active:scale-[0.98]"
          >
            <Eye className="h-5 w-5" />
            Visualizar Orçamento
          </button>
        ) : (
          <div className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl border border-dashed border-border bg-surface/50 px-3 text-center">
            <p className="text-sm font-semibold text-muted-foreground">
              Visualizar Orçamento
            </p>
            <p className="text-[11px] text-muted-foreground/80">
              Adicione o nome do cliente e ao menos um item para liberar.
            </p>
          </div>
        )}
        <button
          onClick={salvarOrcamento}
          className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-primary bg-primary/10 text-sm font-semibold text-primary transition-smooth active:scale-[0.98]"
        >
          <Save className="h-4 w-4" />
          {editandoId ? "Atualizar Orçamento" : "Salvar Orçamento"}
        </button>
        <button
          onClick={() => limparTudo("Deseja limpar todos os campos?")}
          className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-surface text-sm font-semibold text-muted-foreground transition-smooth active:scale-[0.98]"
        >
          <RotateCcw className="h-4 w-4" />
          Limpar Tudo
        </button>
      </div>

      <OrcamentoModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        data={orcamentoData}
      />

      <EscolherMotoModal
        open={!!motoPicker}
        motos={motoPicker?.motos ?? []}
        onClose={() => setMotoPicker(null)}
        onSelect={(m) => {
          setModelo(m.modelo);
          setCor(m.cor);
          setPlaca(m.placa);
          setMotoPicker(null);
        }}
      />
    </div>
  );
}

/* --- UI helpers --- */
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-4 rounded-2xl border border-border bg-card p-4 shadow-card">
      <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted-foreground">
        {title}
      </h2>
      <div className="space-y-3">{children}</div>
    </section>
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

function Row({
  label,
  value,
  className = "",
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-between text-sm ${className}`}>
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
