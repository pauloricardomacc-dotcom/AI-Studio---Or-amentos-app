// LocalStorage helpers and types for OrcaFácil

export type Oficina = {
  nome: string;
  cnpj: string;
  endereco: string;
  telefone: string;
  logo: string; // base64
};

export type Categoria = { id: string; nome: string; cor: string };

export type CatalogoItem = {
  id: string;
  categoriaId: string;
  nome: string;
  preco: number;
};

export type Config = {
  rodape: string;
  mensagemWhatsapp: string;
};

const KEYS = {
  oficina: "ls_oficina",
  categorias: "ls_categorias",
  catalogo: "ls_catalogo",
  config: "ls_config",
  contador: "ls_contador_orcamento",
  emAndamento: "orcamento_em_andamento",
  historico: "historico_orcamentos",
  clientes: "clientes_cadastrados",
  lixeira: "oficina_lixeira",
} as const;

export const STORAGE_KEYS = KEYS;

export type Moto = { modelo: string; cor: string; placa: string };

export type Cliente = {
  id: string;
  nome: string;
  telefone: string;
  motos: Moto[];
  observacoes: string;
};

export type OrcamentoStatus = "salvo" | "enviado" | "aprovado" | "reprovado" | "cancelado";

export type ItemOrcamentoSalvo = {
  nome: string;
  quantidade: number;
  precoUnitario: number;
  subtotal: number;
  /** Categoria do item (opcional para retrocompat). */
  categoriaId?: string | null;
};

export type DescontoModo = "percentual" | "valor";

export type DescontoCategoriaSalvo = {
  categoriaId: string;
  categoriaNome: string;
  subtotal: number;
  /** Percentual efetivo (calculado quando o modo for valor). */
  pct: number;
  /** Valor monetário do desconto. */
  valor: number;
  /** Modo escolhido pelo usuário (opcional para retrocompat). */
  modo?: DescontoModo;
};

export type OrcamentoSalvo = {
  id: string;
  numero: number;
  dataCriacao: string;
  cliente: { nome: string; telefone: string };
  moto: Moto;
  dataOrcamento: string;
  itens: ItemOrcamentoSalvo[];
  /** Desconto geral em % (calculado). */
  desconto: number;
  valorDesconto: number;
  /** Modo do desconto geral. */
  descontoModo?: DescontoModo;
  /** Descontos por categoria (opcional para retrocompat). */
  descontosCategoria?: DescontoCategoriaSalvo[];
  total: number;
  observacoes: string;
  status: OrcamentoStatus;
};

export type DescontoCategoriaPctSalvo = {
  modo: DescontoModo;
  valor: string;
};

export type OrcamentoEmAndamento = {
  numero: number;
  data: string;
  cliente: string;
  telCliente: string;
  modelo: string;
  cor: string;
  placa: string;
  observacoes: string;
  itens: { id: string; nome: string; qtd: number; preco: number; categoriaId?: string | null }[];
  descontoPct: string;
  descontoModo?: DescontoModo;
  /** Mapa categoriaId -> { modo, valor }. */
  descontosCategoriaPct?: Record<string, string | DescontoCategoriaPctSalvo>;
};

export const DEFAULT_CATEGORIAS: Categoria[] = [
  { id: "cat-manutencao", nome: "🔧 Serviços de Manutenção", cor: "#3b82f6" },
  { id: "cat-revisao", nome: "🔁 Revisão", cor: "#22c55e" },
  { id: "cat-pecas", nome: "⚙️ Peças e Componentes", cor: "#f97316" },
  { id: "cat-eletrica", nome: "⚡ Elétrica", cor: "#eab308" },
  { id: "cat-pneus", nome: "🛞 Pneus e Rodas", cor: "#ef4444" },
  { id: "cat-outros", nome: "📦 Outros", cor: "#6b7280" },
];

export const DEFAULT_OFICINA: Oficina = {
  nome: "Sua Oficina",
  cnpj: "",
  endereco: "",
  telefone: "",
  logo: "",
};

export const DEFAULT_CONFIG: Config = {
  rodape: "Orçamento válido por 5 dias.\nObrigado pela preferência!",
  mensagemWhatsapp:
    "Olá {cliente}! Segue o orçamento nº {numero} da {oficina}. Valor total: R$ {total}. Qualquer dúvida estamos à disposição!",
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const isBrowser = () => typeof window !== "undefined";

export function loadOficina(): Oficina {
  if (!isBrowser()) return DEFAULT_OFICINA;
  return safeParse(localStorage.getItem(KEYS.oficina), DEFAULT_OFICINA);
}
export function saveOficina(o: Oficina) {
  localStorage.setItem(KEYS.oficina, JSON.stringify(o));
}

export function loadCategorias(): Categoria[] {
  if (!isBrowser()) return DEFAULT_CATEGORIAS;
  const raw = localStorage.getItem(KEYS.categorias);
  if (!raw) {
    localStorage.setItem(KEYS.categorias, JSON.stringify(DEFAULT_CATEGORIAS));
    return DEFAULT_CATEGORIAS;
  }
  return safeParse(raw, DEFAULT_CATEGORIAS);
}
export function saveCategorias(c: Categoria[]) {
  localStorage.setItem(KEYS.categorias, JSON.stringify(c));
}

export function loadCatalogo(): CatalogoItem[] {
  if (!isBrowser()) return [];
  return safeParse(localStorage.getItem(KEYS.catalogo), [] as CatalogoItem[]);
}
export function saveCatalogo(c: CatalogoItem[]) {
  localStorage.setItem(KEYS.catalogo, JSON.stringify(c));
}

/** ID fixo da categoria neutra "Outros". */
export const CATEGORIA_NEUTRA_ID = "cat-outros";

/**
 * Garante que a categoria neutra ("Outros") exista. Retorna a categoria.
 * Útil ao excluir uma categoria e mover seus itens para um destino seguro.
 */
export function garantirCategoriaNeutra(): Categoria {
  const lista = loadCategorias();
  const existente = lista.find((c) => c.id === CATEGORIA_NEUTRA_ID);
  if (existente) return existente;
  const neutra: Categoria = { id: CATEGORIA_NEUTRA_ID, nome: "📦 Outros", cor: "#6b7280" };
  saveCategorias([...lista, neutra]);
  return neutra;
}

export function loadConfig(): Config {
  if (!isBrowser()) return DEFAULT_CONFIG;
  return safeParse(localStorage.getItem(KEYS.config), DEFAULT_CONFIG);
}
export function saveConfig(c: Config) {
  localStorage.setItem(KEYS.config, JSON.stringify(c));
}

export function getNextOrcamentoNumero(): number {
  if (!isBrowser()) return 1;
  const raw = localStorage.getItem(KEYS.contador);
  const current = raw ? parseInt(raw, 10) || 0 : 0;
  return current + 1;
}
export function commitOrcamentoNumero(n: number) {
  localStorage.setItem(KEYS.contador, String(n));
}

/** Maior número já efetivamente salvo no histórico. */
export function getMaiorNumeroUsado(): number {
  if (!isBrowser()) return 0;
  const h = loadHistorico();
  return h.reduce((max, o) => (o.numero > max ? o.numero : max), 0);
}

/**
 * Define o próximo número de orçamento. O valor "n" será o próximo emitido
 * (internamente guardamos n-1 no contador). Bloqueia valores menores ou iguais
 * ao maior número já usado no histórico.
 */
export function setProximoOrcamentoNumero(n: number): { ok: boolean; motivo?: string } {
  if (!isBrowser()) return { ok: false, motivo: "Indisponível" };
  if (!Number.isInteger(n) || n < 1) {
    return { ok: false, motivo: "Informe um número inteiro positivo." };
  }
  const usado = getMaiorNumeroUsado();
  if (n <= usado) {
    return {
      ok: false,
      motivo: `O próximo número precisa ser maior que ${usado} (último número já usado).`,
    };
  }
  localStorage.setItem(KEYS.contador, String(n - 1));
  return { ok: true };
}

/** Lê o próximo número que será gerado, sem incrementar. */
export function peekProximoOrcamentoNumero(): number {
  return getNextOrcamentoNumero();
}

export function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function formatBRL(v: number): string {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatTelefone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10)
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

/* ============== Orçamento em andamento ============== */
export function loadEmAndamento(): OrcamentoEmAndamento | null {
  if (!isBrowser()) return null;
  const raw = localStorage.getItem(KEYS.emAndamento);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as OrcamentoEmAndamento;
  } catch {
    return null;
  }
}
export function saveEmAndamento(o: OrcamentoEmAndamento) {
  if (!isBrowser()) return;
  localStorage.setItem(KEYS.emAndamento, JSON.stringify(o));
}
export function clearEmAndamento() {
  if (!isBrowser()) return;
  localStorage.removeItem(KEYS.emAndamento);
}

/* ============== Histórico de Orçamentos ============== */
export function loadHistorico(): OrcamentoSalvo[] {
  if (!isBrowser()) return [];
  const raw = safeParse(localStorage.getItem(KEYS.historico), [] as OrcamentoSalvo[]);
  // Migração: "cancelado" → "reprovado"
  return raw.map((o) =>
    o.status === ("cancelado" as OrcamentoStatus) ? { ...o, status: "reprovado" as OrcamentoStatus } : o,
  );
}
export function saveHistorico(h: OrcamentoSalvo[]) {
  localStorage.setItem(KEYS.historico, JSON.stringify(h));
}
export function addOrcamentoHistorico(o: OrcamentoSalvo) {
  const h = loadHistorico();
  saveHistorico([o, ...h]);
}
export function updateOrcamentoHistorico(id: string, patch: Partial<OrcamentoSalvo>) {
  const h = loadHistorico().map((o) => (o.id === id ? { ...o, ...patch } : o));
  saveHistorico(h);
}
export function deleteOrcamentoHistorico(id: string) {
  saveHistorico(loadHistorico().filter((o) => o.id !== id));
}

/* ============== Clientes ============== */
export function loadClientes(): Cliente[] {
  if (!isBrowser()) return [];
  return safeParse(localStorage.getItem(KEYS.clientes), [] as Cliente[]);
}
export function saveClientes(c: Cliente[]) {
  localStorage.setItem(KEYS.clientes, JSON.stringify(c));
}

/** Normaliza um telefone para somente dígitos. */
export function onlyDigits(s: string): string {
  return (s || "").replace(/\D/g, "");
}

/** Normaliza um nome para comparação case-insensitive. */
function normNome(s: string): string {
  return (s || "").trim().toLowerCase();
}

/** Retorna todos os orçamentos atribuídos a um cliente.
 *  Match: telefone (somente dígitos) OU, na ausência, nome (case-insensitive). */
export function getOrcamentosDoCliente(c: Pick<Cliente, "nome" | "telefone">): OrcamentoSalvo[] {
  const tel = onlyDigits(c.telefone);
  const nome = normNome(c.nome);
  return loadHistorico().filter((o) => {
    const oTel = onlyDigits(o.cliente.telefone);
    if (tel && oTel && tel === oTel) return true;
    if (!tel && nome && normNome(o.cliente.nome) === nome) return true;
    return false;
  });
}

/** Agrupa clientes únicos do histórico (por telefone, fallback nome) que possuem
 *  pelo menos um orçamento com o status informado. Retorna nome+telefone+contagem+total. */
export function getClientesPorStatus(status: OrcamentoStatus): Array<{
  chave: string;
  nome: string;
  telefone: string;
  qtd: number;
  total: number;
}> {
  const h = loadHistorico().filter((o) => o.status === status);
  const map = new Map<string, { nome: string; telefone: string; qtd: number; total: number }>();
  for (const o of h) {
    const tel = onlyDigits(o.cliente.telefone);
    const chave = tel || normNome(o.cliente.nome) || o.id;
    const cur = map.get(chave);
    if (cur) {
      cur.qtd += 1;
      cur.total += o.total;
    } else {
      map.set(chave, {
        nome: o.cliente.nome || "Sem nome",
        telefone: o.cliente.telefone,
        qtd: 1,
        total: o.total,
      });
    }
  }
  return Array.from(map.entries())
    .map(([chave, v]) => ({ chave, ...v }))
    .sort((a, b) => b.total - a.total);
}

/* ============== Backup completo ============== */
export type BackupAll = {
  __orcafacil: true;
  versao: 1;
  exportadoEm: string;
  ls_oficina?: Oficina;
  ls_categorias?: Categoria[];
  ls_catalogo?: CatalogoItem[];
  ls_config?: Config;
  ls_contador_orcamento?: number;
  historico_orcamentos?: OrcamentoSalvo[];
  clientes_cadastrados?: Cliente[];
};

export function exportarBackupCompleto(): BackupAll {
  return {
    __orcafacil: true,
    versao: 1,
    exportadoEm: new Date().toISOString(),
    ls_oficina: loadOficina(),
    ls_categorias: loadCategorias(),
    ls_catalogo: loadCatalogo(),
    ls_config: loadConfig(),
    ls_contador_orcamento: parseInt(localStorage.getItem(KEYS.contador) || "0", 10),
    historico_orcamentos: loadHistorico(),
    clientes_cadastrados: loadClientes(),
  };
}

export function isBackupValido(obj: unknown): obj is BackupAll {
  if (!obj || typeof obj !== "object") return false;
  const o = obj as Record<string, unknown>;
  return o.__orcafacil === true || "ls_oficina" in o || "historico_orcamentos" in o;
}

export function importarBackupCompleto(b: BackupAll) {
  if (b.ls_oficina) saveOficina(b.ls_oficina);
  if (b.ls_categorias) saveCategorias(b.ls_categorias);
  if (b.ls_catalogo) saveCatalogo(b.ls_catalogo);
  if (b.ls_config) saveConfig(b.ls_config);
  if (typeof b.ls_contador_orcamento === "number")
    commitOrcamentoNumero(b.ls_contador_orcamento);
  if (b.historico_orcamentos) saveHistorico(b.historico_orcamentos);
  if (b.clientes_cadastrados) saveClientes(b.clientes_cadastrados);
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function todayStamp(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/* ============== Lixeira ============== */
export type LixeiraTipo = "orcamento" | "cliente" | "catalogo";

export type LixeiraItem = {
  id: string;
  tipo: LixeiraTipo;
  dados: OrcamentoSalvo | Cliente | CatalogoItem;
  dataExclusao: number;
  dataExpiracao: number;
};

const TRINTA_DIAS_MS = 30 * 24 * 60 * 60 * 1000;

export function loadLixeira(): LixeiraItem[] {
  if (!isBrowser()) return [];
  return safeParse(localStorage.getItem(KEYS.lixeira), [] as LixeiraItem[]);
}

export function saveLixeira(l: LixeiraItem[]) {
  if (!isBrowser()) return;
  localStorage.setItem(KEYS.lixeira, JSON.stringify(l));
}

/** Remove itens expirados. Retorna a quantidade removida. */
export function limparLixeiraExpirados(): number {
  if (!isBrowser()) return 0;
  const agora = Date.now();
  const atual = loadLixeira();
  const restantes = atual.filter((i) => i.dataExpiracao > agora);
  if (restantes.length !== atual.length) {
    saveLixeira(restantes);
  }
  return atual.length - restantes.length;
}

export function moverParaLixeira(
  tipo: LixeiraTipo,
  dados: OrcamentoSalvo | Cliente | CatalogoItem,
) {
  const agora = Date.now();
  const item: LixeiraItem = {
    id: dados.id,
    tipo,
    dados,
    dataExclusao: agora,
    dataExpiracao: agora + TRINTA_DIAS_MS,
  };
  saveLixeira([item, ...loadLixeira()]);
}

export function restaurarDaLixeira(id: string): LixeiraItem | null {
  const lix = loadLixeira();
  const item = lix.find((i) => i.id === id);
  if (!item) return null;
  saveLixeira(lix.filter((i) => i.id !== id));
  if (item.tipo === "orcamento") {
    const h = loadHistorico();
    saveHistorico([item.dados as OrcamentoSalvo, ...h]);
  } else if (item.tipo === "cliente") {
    const c = loadClientes();
    saveClientes([...c, item.dados as Cliente]);
  } else if (item.tipo === "catalogo") {
    const cat = loadCatalogo();
    saveCatalogo([...cat, item.dados as CatalogoItem]);
  }
  return item;
}

export function excluirPermanente(id: string) {
  saveLixeira(loadLixeira().filter((i) => i.id !== id));
}

export function esvaziarLixeira() {
  saveLixeira([]);
}

/** Soft-delete helpers (movem para lixeira em vez de excluir) */
export function softDeleteOrcamento(o: OrcamentoSalvo) {
  saveHistorico(loadHistorico().filter((x) => x.id !== o.id));
  moverParaLixeira("orcamento", o);
}
export function softDeleteCliente(c: Cliente) {
  saveClientes(loadClientes().filter((x) => x.id !== c.id));
  moverParaLixeira("cliente", c);
}
export function softDeleteCatalogo(item: CatalogoItem) {
  saveCatalogo(loadCatalogo().filter((x) => x.id !== item.id));
  moverParaLixeira("catalogo", item);
}
