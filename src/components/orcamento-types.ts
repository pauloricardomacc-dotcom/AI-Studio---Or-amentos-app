import type { Empresa } from "@/lib/empresa";

export type OrcamentoItem = {
  id: string;
  nome: string;
  qtd: number;
  preco: number;
  /** Categoria do item (se veio do catálogo). Pode ser null/undefined para itens manuais. */
  categoriaId?: string | null;
};

/** Resumo de desconto aplicado a uma categoria específica. */
export type DescontoCategoriaResumo = {
  categoriaId: string;
  categoriaNome: string;
  subtotal: number;
  pct: number;
  valor: number;
};

export type OrcamentoData = {
  numero: number;
  data: string;
  cliente: string;
  telefoneCliente: string;
  modelo: string;
  cor: string;
  placa: string;
  observacoes: string;
  itens: OrcamentoItem[];
  subtotal: number;
  /** Descontos aplicados por categoria (já calculados). */
  descontosPorCategoria?: DescontoCategoriaResumo[];
  /** Desconto geral aplicado sobre (subtotal - descontos por categoria). */
  descontoPct: number;
  descontoValor: number;
  total: number;
  /** Empresa que será usada para personalizar o PDF (cabeçalho, cores, dados). */
  empresa?: Empresa | null;
};