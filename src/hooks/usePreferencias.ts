import { useEffect, useState, useCallback } from "react";

/* ===== Tipos ===== */
export type Tema = "claro" | "escuro";
export type TamanhoFonte = "pequeno" | "medio" | "grande";
export type Densidade = "compacto" | "confortavel";
export type IntervaloBackup = 0 | 15 | 30; // 0 = desativado

export type Preferencias = {
  tema: Tema;
  fonte: TamanhoFonte;
  densidade: Densidade;
  confirmarExcluirItem: boolean;
  confirmarLimparOrcamento: boolean;
  confirmarExcluirCliente: boolean;
  ocultarValores: boolean;
  intervaloBackupDias: IntervaloBackup;
  ultimoBackup: string | null; // ISO date
};

const KEY = "ls_preferencias_app";

export const DEFAULT_PREFERENCIAS: Preferencias = {
  tema: "escuro",
  fonte: "medio",
  densidade: "confortavel",
  confirmarExcluirItem: true,
  confirmarLimparOrcamento: true,
  confirmarExcluirCliente: true,
  ocultarValores: false,
  intervaloBackupDias: 30,
  ultimoBackup: null,
};

/* ===== Storage (cross-tab safe) ===== */
function carregar(): Preferencias {
  if (typeof window === "undefined") return DEFAULT_PREFERENCIAS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PREFERENCIAS;
    const parsed = JSON.parse(raw) as Partial<Preferencias>;
    return { ...DEFAULT_PREFERENCIAS, ...parsed };
  } catch {
    return DEFAULT_PREFERENCIAS;
  }
}

function persistir(p: Preferencias) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(p));
  // Notifica outras instâncias do hook (mesma aba)
  window.dispatchEvent(new CustomEvent("preferencias:update", { detail: p }));
}

/* ===== Aplicação no DOM ===== */
const FONT_SCALE: Record<TamanhoFonte, string> = {
  pequeno: "0.9",
  medio: "1",
  grande: "1.15",
};

const DENSITY_SCALE: Record<Densidade, string> = {
  compacto: "0.75",
  confortavel: "1",
};

export function aplicarPreferenciasNoDom(p: Preferencias) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  // Tema
  if (p.tema === "claro") {
    root.classList.add("theme-claro");
    root.classList.remove("dark");
  } else {
    root.classList.remove("theme-claro");
    root.classList.add("dark");
  }

  // Tamanho de fonte → CSS variable consumida no body
  root.style.setProperty("--app-font-scale", FONT_SCALE[p.fonte]);

  // Densidade → CSS variable
  root.style.setProperty("--app-density-scale", DENSITY_SCALE[p.densidade]);
  root.dataset.density = p.densidade;
  root.dataset.tema = p.tema;
  root.dataset.fonte = p.fonte;
}

/* ===== Hook ===== */
export function usePreferencias() {
  const [prefs, setPrefs] = useState<Preferencias>(() => carregar());

  // Aplica no DOM imediatamente quando muda
  useEffect(() => {
    aplicarPreferenciasNoDom(prefs);
  }, [prefs]);

  // Sincroniza entre instâncias do hook e entre abas
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<Preferencias>).detail;
      if (detail) setPrefs(detail);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setPrefs(carregar());
    };
    window.addEventListener("preferencias:update", onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("preferencias:update", onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const update = useCallback((patch: Partial<Preferencias>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      persistir(next);
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setPrefs(DEFAULT_PREFERENCIAS);
    persistir(DEFAULT_PREFERENCIAS);
  }, []);

  return { prefs, update, reset };
}

/* ===== Helpers usados fora do React ===== */
export function lerPreferencias(): Preferencias {
  return carregar();
}

export function marcarBackupFeito() {
  const atual = carregar();
  const next = { ...atual, ultimoBackup: new Date().toISOString() };
  persistir(next);
}

/**
 * Confirma uma ação respeitando as preferências do usuário.
 * Se a confirmação estiver desligada para essa categoria, retorna `true` direto.
 */
export function confirmarAcao(
  categoria: "excluirItem" | "limparOrcamento" | "excluirCliente",
  mensagem: string,
): boolean {
  if (typeof window === "undefined") return true;
  const p = carregar();
  const flag =
    categoria === "excluirItem"
      ? p.confirmarExcluirItem
      : categoria === "limparOrcamento"
      ? p.confirmarLimparOrcamento
      : p.confirmarExcluirCliente;
  if (!flag) return true;
  return window.confirm(mensagem);
}

/** True se está na hora de lembrar o usuário de fazer backup. */
export function precisaLembrarBackup(): boolean {
  const p = carregar();
  if (p.intervaloBackupDias === 0) return false;
  if (!p.ultimoBackup) return true;
  const ultimo = new Date(p.ultimoBackup).getTime();
  const limiteMs = p.intervaloBackupDias * 24 * 60 * 60 * 1000;
  return Date.now() - ultimo >= limiteMs;
}
