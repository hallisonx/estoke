export type Papel = 'ADMIN' | 'VENDEDOR';

export const PAPEIS: { valor: Papel; nome: string }[] = [
  { valor: 'VENDEDOR', nome: 'Vendedor' },
  { valor: 'ADMIN', nome: 'Admin' },
];

export interface Usuario {
  id: number;
  nome: string;
  login: string;
  papel: Papel;
  ativo: boolean;
}

export interface NovoUsuario {
  nome: string;
  login: string;
  senha: string;
  papel: Papel;
  ativo: boolean;
}
