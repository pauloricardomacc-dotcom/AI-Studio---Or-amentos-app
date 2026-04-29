// Cadastro dinâmico de empresas para personalizar o PDF do orçamento.
import { uid } from "@/lib/storage";

export type Empresa = {
  id: string;
  nome: string;
  cnpj: string;
  telefone: string;
  endereco: string;
  /** Logo em base64 (data URL). */
  logo: string;
  /** Cor primária (hex) usada no PDF. Pode ser auto-extraída da logo. */
  corPrimaria: string;
  /** Cor de destaque (hex) usada no PDF. */
  corAccent: string;
  /** Indica se as cores foram detectadas automaticamente. */
  coresAuto: boolean;
};

const KEY_EMPRESAS = "ls_empresas";
const KEY_EMPRESA_ATIVA = "ls_empresa_ativa";

const isBrowser = () => typeof window !== "undefined";

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadEmpresas(): Empresa[] {
  if (!isBrowser()) return [];
  return safeParse(localStorage.getItem(KEY_EMPRESAS), [] as Empresa[]);
}

export function saveEmpresas(list: Empresa[]) {
  if (!isBrowser()) return;
  localStorage.setItem(KEY_EMPRESAS, JSON.stringify(list));
}

export function addEmpresa(e: Omit<Empresa, "id">): Empresa {
  const novo: Empresa = { ...e, id: uid() };
  saveEmpresas([novo, ...loadEmpresas()]);
  if (!getEmpresaAtivaId()) setEmpresaAtivaId(novo.id);
  return novo;
}

export function updateEmpresa(id: string, patch: Partial<Empresa>) {
  const list = loadEmpresas().map((e) => (e.id === id ? { ...e, ...patch } : e));
  saveEmpresas(list);
}

export function deleteEmpresa(id: string) {
  saveEmpresas(loadEmpresas().filter((e) => e.id !== id));
  if (getEmpresaAtivaId() === id) {
    const restante = loadEmpresas()[0];
    setEmpresaAtivaId(restante ? restante.id : null);
  }
}

export function getEmpresaAtivaId(): string | null {
  if (!isBrowser()) return null;
  return localStorage.getItem(KEY_EMPRESA_ATIVA);
}

export function setEmpresaAtivaId(id: string | null) {
  if (!isBrowser()) return;
  if (id) localStorage.setItem(KEY_EMPRESA_ATIVA, id);
  else localStorage.removeItem(KEY_EMPRESA_ATIVA);
}

export function getEmpresaAtiva(): Empresa | null {
  const id = getEmpresaAtivaId();
  if (!id) return null;
  return loadEmpresas().find((e) => e.id === id) ?? null;
}

export function getEmpresaById(id: string | null | undefined): Empresa | null {
  if (!id) return null;
  return loadEmpresas().find((e) => e.id === id) ?? null;
}
