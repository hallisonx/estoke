export interface Configuracao {
  id: number;
  chave: string;
  valor: string;
  descricao?: string;
  ativo: boolean;
  criadoEm?: string;
  atualizadoEm?: string;
}

export type NovaConfiguracao = Omit<Configuracao, 'id' | 'criadoEm' | 'atualizadoEm'>;
