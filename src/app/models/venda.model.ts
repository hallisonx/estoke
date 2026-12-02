export type StatusVenda = 'RASCUNHO' | 'FINALIZADA' | 'CANCELADA';
export type FormaPagamento =
  'DINHEIRO' | 'PIX' | 'CARTAO_CREDITO' | 'CARTAO_DEBITO' | 'TRANSFERENCIA' | 'BOLETO' | 'OUTROS';
export type StatusPagamento = 'PENDENTE' | 'PAGO';

export interface ItemVenda {
  id: number;
  produtoId: number;
  produtoNome: string;
  codigoBarras: string | null;
  quantidade: number;
  valorUnitario: number;
  desconto: number;
  valorTotal: number;
}

export interface Pagamento {
  id: number;
  formaPagamento: FormaPagamento;
  valor: number;
  dataPagamento: string | null;
  status: StatusPagamento;
}

export interface HistoricoVenda {
  id: number;
  statusAnterior: StatusVenda | null;
  statusNovo: StatusVenda;
  dataAlteracao: string;
  observacao: string | null;
}

export interface Venda {
  id: number;
  numero: string;
  clienteId: number;
  clienteNome: string;
  dataVenda: string;
  status: StatusVenda;
  itens: ItemVenda[];
  pagamentos: Pagamento[];
  valorBruto: number;
  desconto: number;
  valorTotal: number;
  observacao: string | null;
  historico: HistoricoVenda[];
}

export type NovoPagamento = Omit<Pagamento, 'id'>;
export interface NovaVenda {
  clienteId: number;
  dataVenda: string;
  itens: Pick<ItemVenda, 'produtoId' | 'quantidade' | 'desconto'>[];
  desconto: number;
  pagamentos: NovoPagamento[];
  observacao: string;
}

export interface PaginaVendas {
  content: Venda[];
  number: number;
  totalPages: number;
  totalElements: number;
}

export const FORMAS_PAGAMENTO: { valor: FormaPagamento; nome: string }[] = [
  { valor: 'DINHEIRO', nome: 'Dinheiro' },
  { valor: 'PIX', nome: 'PIX' },
  { valor: 'CARTAO_CREDITO', nome: 'Cartão de crédito' },
  { valor: 'CARTAO_DEBITO', nome: 'Cartão de débito' },
  { valor: 'TRANSFERENCIA', nome: 'Transferência bancária' },
  { valor: 'BOLETO', nome: 'Boleto' },
  { valor: 'OUTROS', nome: 'Outros' },
];
