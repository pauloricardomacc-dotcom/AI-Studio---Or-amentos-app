import { useEffect, useState } from "react";

/**
 * Detecta se o app está rodando como PWA instalado (standalone)
 * ou no navegador comum.
 *
 * Retorna `null` enquanto está detectando (SSR / primeira renderização)
 * para evitar flicker de redirect.
 */
export function useDisplayMode(): "standalone" | "browser" | null {
  const [mode, setMode] = useState<"standalone" | "browser" | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const detect = (): "standalone" | "browser" => {
      // iOS Safari
      const iosStandalone =
        // @ts-expect-error — propriedade não-padrão do Safari
        typeof navigator !== "undefined" && navigator.standalone === true;

      // Android / Desktop Chrome / Edge
      const mqStandalone =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(display-mode: standalone)").matches;

      // Trusted Web Activity / Android instalado
      const referrerAndroid =
        typeof document !== "undefined" &&
        document.referrer.startsWith("android-app://");

      return iosStandalone || mqStandalone || referrerAndroid
        ? "standalone"
        : "browser";
    };

    setMode(detect());

    if (typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia("(display-mode: standalone)");
    const onChange = () => setMode(detect());
    mql.addEventListener?.("change", onChange);
    return () => mql.removeEventListener?.("change", onChange);
  }, []);

  return mode;
}
