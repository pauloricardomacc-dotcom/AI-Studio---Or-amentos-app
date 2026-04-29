import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Download,
  Palette,
  MessageCircle,
  ShieldCheck,
  Lock,
  Sparkles,
  ExternalLink,
  X,
} from "lucide-react";
import { LOGO_ARTS_MOTOS } from "@/lib/oficina-fixa";
import { useDisplayMode } from "@/hooks/useDisplayMode";

export const Route = createFileRoute("/landing")({
  component: LandingPage,
});

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const INSTALLED_KEY = "arts_pwa_installed";

function LandingPage() {
  const navigate = useNavigate();
  const mode = useDisplayMode();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [installed, setInstalled] = useState(false);
  const [showNotInstalled, setShowNotInstalled] = useState(false);
  const [showAlreadyInstalled, setShowAlreadyInstalled] = useState(false);

  // Se já está instalado como PWA standalone, mandar pro app
  useEffect(() => {
    if (mode === "standalone") {
      navigate({ to: "/home", replace: true });
    }
  }, [mode, navigate]);

  // Recupera flag de "já instalou alguma vez"
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (localStorage.getItem(INSTALLED_KEY) === "1") {
      setInstalled(true);
    }
  }, []);

  // Captura o evento de instalação
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      // Se o evento dispara, o app NÃO está instalado neste navegador
      setInstalled(false);
      localStorage.removeItem(INSTALLED_KEY);
    };
    const installedHandler = () => {
      setInstalled(true);
      localStorage.setItem(INSTALLED_KEY, "1");
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", installedHandler);
    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installedHandler);
    };
  }, []);

  const handleInstall = async () => {
    // Se já está instalado, mostrar popup "já instalado" com botão Abrir
    if (installed && !deferred) {
      setShowAlreadyInstalled(true);
      return;
    }
    if (deferred) {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
        localStorage.setItem(INSTALLED_KEY, "1");
      }
      setDeferred(null);
      return;
    }
    // Sem prompt nativo (iOS Safari, navegador não suportado, etc.)
    toast.info(
      "Use o menu do seu navegador para adicionar este app à tela inicial.",
      { duration: 5000 },
    );
  };

  const handleOpen = () => {
    // Detecta se está rodando no preview do Lovable ou dentro de iframe.
    // Nesses contextos, o PWA não pode ser instalado de verdade — então
    // liberamos o acesso direto ao app para permitir desenvolvimento e testes.
    const isInIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();
    const isPreviewHost =
      typeof window !== "undefined" &&
      (window.location.hostname.includes("lovable.app") ||
        window.location.hostname.includes("lovableproject.com") ||
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1");

    if (isInIframe || isPreviewHost) {
      navigate({ to: "/home" });
      return;
    }

    // Se o evento de instalação está disponível, certamente NÃO está instalado
    if (deferred || !installed) {
      setShowNotInstalled(true);
      return;
    }

    // Tenta abrir o PWA instalado via protocol handler registrado no manifest.
    let opened = false;
    const onBlur = () => {
      opened = true;
    };
    window.addEventListener("blur", onBlur, { once: true });

    try {
      window.location.href = "web+artsmotos://open";
    } catch {
      /* noop */
    }

    window.setTimeout(() => {
      window.removeEventListener("blur", onBlur);
      if (!opened) {
        toast.info(
          "Abra o app pelo ícone na sua tela inicial. Alguns navegadores não permitem abri-lo automaticamente.",
          { duration: 5000 },
        );
      }
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Glow decorativo */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[420px] opacity-60"
        style={{
          background:
            "radial-gradient(ellipse at top, color-mix(in oklab, var(--primary) 35%, transparent) 0%, transparent 60%)",
        }}
      />

      <div className="relative mx-auto max-w-md px-5 pt-8 pb-12">
        {/* HERO */}
        <header className="flex flex-col items-center text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" />
            Acesso exclusivo
          </div>

          <img
            src={LOGO_ARTS_MOTOS}
            alt="Art's Motos"
            className="h-32 w-auto object-contain drop-shadow-[0_8px_24px_rgba(227,28,28,0.4)]"
          />

          <h1 className="mt-3 text-[28px] font-extrabold leading-[1.1] tracking-tight text-foreground">
            Art<span className="text-primary">'</span>s Motos:
            <br />
            <span className="bg-gradient-to-r from-primary via-primary-glow to-accent bg-clip-text text-transparent">
              Exclusividade e Poder
            </span>{" "}
            na sua Mão
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            A ferramenta sob medida para transformar sua gestão. Praticidade
            extrema, orçamentos em segundos e controle total{" "}
            <span className="font-semibold text-foreground">100% mobile</span>.
          </p>

          {/* CTAs — dois botões */}
          <div className="mt-6 w-full space-y-2.5">
            <button
              onClick={handleInstall}
              className="flex min-h-[60px] w-full items-center justify-center gap-3 rounded-2xl bg-gradient-primary px-5 text-base font-extrabold uppercase tracking-wide text-primary-foreground shadow-glow transition-smooth active:scale-[0.98]"
            >
              <Download className="h-5 w-5" />
              Instalar aplicativo
            </button>

            <button
              onClick={handleOpen}
              className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-accent bg-accent/10 px-5 text-sm font-bold uppercase tracking-wide text-accent transition-smooth active:scale-[0.98]"
            >
              <ExternalLink className="h-4.5 w-4.5" />
              Abrir aplicativo
            </button>
          </div>

          {/* Compatibilidade */}
          <div className="mt-4 w-full">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Compatível com
            </p>
            <div className="flex items-center justify-center gap-2.5">
              <PlatformBadge label="Android" icon={<AndroidIcon />} />
              <PlatformBadge label="iOS" icon={<IosIcon />} />
              <PlatformBadge label="Windows" icon={<WindowsIcon />} />
              <PlatformBadge label="macOS" icon={<MacIcon />} />
            </div>
          </div>

          {/* Aviso de exclusividade */}
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-accent/30 bg-accent/5 px-3 py-2.5 text-left">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <p className="text-[11px] leading-snug text-muted-foreground">
              Este software foi desenvolvido{" "}
              <span className="font-semibold text-foreground">
                exclusivamente para a Art's Motos
              </span>
              . Proibido uso por terceiros.
            </p>
          </div>
        </header>

        {/* Benefícios */}
        <section className="mt-10 space-y-3">
          <h2 className="mb-3 text-center text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">
            Por que é diferente
          </h2>

          <BenefitCard
            icon={Palette}
            title="Layout Sob Medida"
            desc="Visual feito para a sua marca — cores, logo e identidade da Art's Motos em cada tela."
          />
          <BenefitCard
            icon={MessageCircle}
            title="Agilidade no WhatsApp"
            desc="Orçamentos profissionais em PDF com um clique. Envie pro cliente em segundos."
          />
          <BenefitCard
            icon={ShieldCheck}
            title="Segurança Total"
            desc="Proteção por PIN e Lixeira de segurança de 30 dias contra exclusões acidentais."
          />
        </section>

        <footer className="mt-10 text-center text-[11px] text-muted-foreground">
          © {new Date().getFullYear()} Art's Motos · Curitiba/PR
        </footer>
      </div>

      {showNotInstalled && (
        <NotInstalledSheet
          onClose={() => setShowNotInstalled(false)}
          onInstall={() => {
            setShowNotInstalled(false);
            handleInstall();
          }}
        />
      )}

      {showAlreadyInstalled && (
        <AlreadyInstalledSheet
          onClose={() => setShowAlreadyInstalled(false)}
          onOpen={() => {
            setShowAlreadyInstalled(false);
            window.location.href = "/home";
          }}
        />
      )}
    </div>
  );
}

// ============================================================
// Helpers
// ============================================================

function BenefitCard({
  icon: Icon,
  title,
  desc,
}: {
  icon: typeof Palette;
  title: string;
  desc: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-card transition-smooth active:scale-[0.99]">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-foreground">{title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {desc}
          </p>
        </div>
      </div>
    </div>
  );
}

function PlatformBadge({
  label,
  icon,
}: {
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col items-center gap-1 rounded-xl border border-border bg-card/60 px-2 py-2 backdrop-blur">
      <div className="flex h-5 w-5 items-center justify-center text-foreground">
        {icon}
      </div>
      <span className="text-[10px] font-semibold text-muted-foreground">
        {label}
      </span>
    </div>
  );
}

function NotInstalledSheet({
  onClose,
  onInstall,
}: {
  onClose: () => void;
  onInstall: () => void;
}) {
  return (
    <SheetShell onClose={onClose} icon={<Lock className="h-6 w-6" />}>
      <h3 className="mt-3 text-base font-bold text-foreground">
        App ainda não instalado
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Para abrir o aplicativo da Art's Motos, primeiro você precisa
        instalá-lo neste dispositivo. É rápido e funciona como um app nativo.
      </p>

      <button
        onClick={onInstall}
        className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-primary px-5 text-sm font-extrabold uppercase tracking-wide text-primary-foreground shadow-glow transition-smooth active:scale-[0.98]"
      >
        <Download className="h-5 w-5" />
        Instalar aplicativo
      </button>

      <button
        onClick={onClose}
        className="mt-2 w-full rounded-xl px-4 py-2.5 text-xs font-medium text-muted-foreground"
      >
        Agora não
      </button>
    </SheetShell>
  );
}

function AlreadyInstalledSheet({
  onClose,
  onOpen,
}: {
  onClose: () => void;
  onOpen: () => void;
}) {
  return (
    <SheetShell onClose={onClose} icon={<ShieldCheck className="h-6 w-6" />}>
      <h3 className="mt-3 text-base font-bold text-foreground">
        Aplicativo já instalado
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        O app da Art's Motos já está instalado neste dispositivo. Você pode
        abri-lo agora mesmo.
      </p>

      <button
        onClick={onOpen}
        className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-primary px-5 text-sm font-extrabold uppercase tracking-wide text-primary-foreground shadow-glow transition-smooth active:scale-[0.98]"
      >
        <ExternalLink className="h-5 w-5" />
        Abrir aplicativo
      </button>

      <button
        onClick={onClose}
        className="mt-2 w-full rounded-xl px-4 py-2.5 text-xs font-medium text-muted-foreground"
      >
        Fechar
      </button>
    </SheetShell>
  );
}

function SheetShell({
  onClose,
  icon,
  children,
}: {
  onClose: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-3xl border border-border bg-popover p-5 shadow-glow"
      >
        <button
          onClick={onClose}
          className="absolute right-3 top-3 rounded-full p-1.5 text-muted-foreground hover:bg-muted"
          aria-label="Fechar"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border sm:hidden" />
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
          {icon}
        </div>
        {children}
      </div>
    </div>
  );
}

// ============================================================
// SVGs dos sistemas operacionais — coerentes com cada marca
// ============================================================

function AndroidIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="#3DDC84">
      <path d="M17.523 15.34a1.122 1.122 0 1 1 0-2.244 1.122 1.122 0 0 1 0 2.244m-11.046 0a1.122 1.122 0 1 1 0-2.244 1.122 1.122 0 0 1 0 2.244m11.45-6.272 2.241-3.882a.466.466 0 0 0-.807-.466l-2.27 3.93A13.93 13.93 0 0 0 12 7.4a13.93 13.93 0 0 0-5.09.95l-2.27-3.93a.466.466 0 0 0-.807.466l2.24 3.882C2.218 10.473.488 13.327 0 16.638h24c-.488-3.311-2.218-6.165-6.073-7.57" />
    </svg>
  );
}

function IosIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-foreground">
      <path d="M17.05 12.04c-.03-3.02 2.47-4.47 2.58-4.54-1.41-2.06-3.6-2.34-4.38-2.37-1.86-.19-3.64 1.1-4.59 1.1-.96 0-2.41-1.07-3.97-1.04-2.04.03-3.93 1.19-4.98 3.01-2.13 3.7-.54 9.16 1.52 12.16 1.01 1.47 2.21 3.12 3.78 3.06 1.52-.06 2.09-.98 3.93-.98 1.83 0 2.35.98 3.96.95 1.64-.03 2.67-1.49 3.66-2.97 1.16-1.7 1.64-3.36 1.66-3.45-.04-.02-3.18-1.22-3.21-4.83zM14.04 3.36c.84-1.02 1.41-2.43 1.25-3.84-1.21.05-2.67.81-3.54 1.82-.78.9-1.46 2.34-1.28 3.72 1.35.1 2.73-.69 3.57-1.7z" />
    </svg>
  );
}

function WindowsIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="#00ADEF">
      <path d="M0 3.449L9.75 2.1v9.451H0m10.949-9.602L24 0v11.4H10.949M0 12.6h9.75v9.451L0 20.699M10.949 12.6H24V24l-12.9-1.801" />
    </svg>
  );
}

function MacIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-foreground">
      <path d="M17.05 12.04c-.03-3.02 2.47-4.47 2.58-4.54-1.41-2.06-3.6-2.34-4.38-2.37-1.86-.19-3.64 1.1-4.59 1.1-.96 0-2.41-1.07-3.97-1.04-2.04.03-3.93 1.19-4.98 3.01-2.13 3.7-.54 9.16 1.52 12.16 1.01 1.47 2.21 3.12 3.78 3.06 1.52-.06 2.09-.98 3.93-.98 1.83 0 2.35.98 3.96.95 1.64-.03 2.67-1.49 3.66-2.97 1.16-1.7 1.64-3.36 1.66-3.45-.04-.02-3.18-1.22-3.21-4.83zM14.04 3.36c.84-1.02 1.41-2.43 1.25-3.84-1.21.05-2.67.81-3.54 1.82-.78.9-1.46 2.34-1.28 3.72 1.35.1 2.73-.69 3.57-1.7z" />
    </svg>
  );
}
