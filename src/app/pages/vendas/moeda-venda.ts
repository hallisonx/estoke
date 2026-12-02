import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'moedaVenda' })
export class MoedaVenda implements PipeTransform {
  private readonly formatador = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  transform(valor: number): string {
    return this.formatador.format(valor);
  }
}
