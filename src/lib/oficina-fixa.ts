// Dados FIXOS da oficina ART'S MOTOS — não editáveis pelo usuário.
// Centralizar aqui evita inconsistências entre PDF, header e demais telas.

import logoUrl from "@/assets/logo-arts-motos.png";

export const OFICINA_FIXA = {
  nome: "ART'S MOTOS",
  cnpj: "59.579.353/0001-30",
  cnpjRaw: "59579353000130",
  telefone: "(41) 99668-8144",
  endereco:
    "R. Bento Ribeiro, 140 - Loja 2 - Bairro Alto, Curitiba - PR, 82840-030",
  logo: logoUrl,
} as const;

export const RODAPE_FIXO =
  "Orçamento válido por 5 dias. Obrigado pela preferência!";

export const LOGO_ARTS_MOTOS = logoUrl;
