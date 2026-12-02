import { HttpErrorResponse } from '@angular/common/http';
import { getAuthErrorMessage } from '../../services/auth.service';

export function mensagemVenda(error: unknown, padrao: string): string {
  return error instanceof HttpErrorResponse ? getAuthErrorMessage(error.error) || padrao : padrao;
}

export function centavos(valor: number | null): number {
  return valor === null || !Number.isFinite(valor) ? NaN : Math.round(valor * 100);
}

export function moedaValida(valor: number | null): boolean {
  if (valor === null || !Number.isFinite(valor) || valor < 0 || valor > 9999999999.99) return false;
  return Math.abs(valor * 100 - Math.round(valor * 100)) < 0.00001;
}

export function hoje(): string {
  return new Intl.DateTimeFormat('sv-SE').format(new Date());
}
