import { Link, useLocation } from "@tanstack/react-router";
import { ClipboardList, Settings, FolderClock, House } from "lucide-react";

const items = [
  { to: "/home", label: "Início", icon: House },
  { to: "/orcamento", label: "Orçamento", icon: ClipboardList },
  { to: "/historico", label: "Histórico", icon: FolderClock },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
] as const;

export function BottomNav() {
  const location = useLocation();
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-card/95 backdrop-blur-md safe-bottom">
      <div className="mx-auto flex max-w-md items-stretch justify-around">
        {items.map(({ to, label, icon: Icon }) => {
          const path = location.pathname;
          const active = path === to;
          return (
            <Link
              key={to}
              to={to}
              className="flex flex-1 flex-col items-center justify-center gap-1 py-2.5 transition-smooth"
            >
              <Icon
                className={`h-6 w-6 transition-smooth ${active ? "text-primary" : "text-muted-foreground"}`}
              />
              <span
                className={`text-[11px] font-medium transition-smooth ${active ? "text-primary" : "text-muted-foreground"}`}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
