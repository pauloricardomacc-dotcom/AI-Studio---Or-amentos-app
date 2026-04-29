import { Outlet, createRootRoute, Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Toaster } from "sonner";
import { BottomNav } from "../components/BottomNav";
import { useDisplayMode } from "../hooks/useDisplayMode";
import { usePreferencias } from "../hooks/usePreferencias";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <p className="mt-2 text-sm text-muted-foreground">Página não encontrada.</p>
        <Link to="/home" className="mt-4 inline-block text-primary underline">
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootComponent() {
  // Aplica tema/fonte/densidade salvos pelo usuário (efeito ocorre no hook)
  const { prefs } = usePreferencias();
  const mode = useDisplayMode();
  const location = useLocation();
  const navigate = useNavigate();

  // Define o tema do toaster com base na preferência do usuário
  const toasterTheme: "dark" | "light" = prefs.tema === "claro" ? "light" : "dark";

  const isLanding = location.pathname === "/landing";

  // Detecta preview do Lovable / iframe — nesses contextos liberamos o app
  // mesmo sem PWA instalado, para permitir desenvolvimento e visualização.
  const isPreviewOrIframe = (() => {
    if (typeof window === "undefined") return false;
    try {
      if (window.self !== window.top) return true;
    } catch {
      return true;
    }
    const h = window.location.hostname;
    return (
      h.includes("lovable.app") ||
      h.includes("lovableproject.com") ||
      h === "localhost" ||
      h === "127.0.0.1"
    );
  })();

  // Gatekeeper:
  //  - navegador comum → força /landing
  //  - PWA instalado em /landing → manda pro /home
  //  - preview/iframe → não força nada (libera navegação)
  useEffect(() => {
    if (mode === null) return;
    if (isPreviewOrIframe) return;
    if (mode === "browser" && !isLanding) {
      navigate({ to: "/landing", replace: true });
    } else if (mode === "standalone" && isLanding) {
      navigate({ to: "/home", replace: true });
    }
  }, [mode, isLanding, navigate, isPreviewOrIframe]);

  // Enquanto detectamos, evita flash do app
  if (mode === null) {
    return <div className="min-h-screen bg-background" />;
  }

  // Modo navegador (real, fora do preview) → só a landing
  if (mode === "browser" && !isPreviewOrIframe) {
    return (
      <div className="min-h-screen bg-background">
        <Outlet />
        <Toaster theme={toasterTheme} position="top-center" richColors />
      </div>
    );
  }

  // PWA instalado OU preview/iframe → app completo com BottomNav
  return (
    <div className="min-h-screen bg-background pb-20">
      <main className="mx-auto max-w-md">
        <Outlet />
      </main>
      <BottomNav />
      <Toaster theme={toasterTheme} position="top-center" richColors />
    </div>
  );
}
