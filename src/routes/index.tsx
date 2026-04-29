import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    // O Gatekeeper em __root.tsx fará o redirect correto entre
    // /landing (navegador) e /home (PWA standalone). Aqui apenas
    // garantimos que a raiz não fique vazia.
    throw redirect({ to: "/landing" });
  },
});
