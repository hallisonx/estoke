import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { MoedaVenda } from './moeda-venda';

@Component({
  selector: 'app-resumo-venda',
  imports: [CommonModule, MoedaVenda],
  template: `
    <section class="painel">
      <h3>Resumo financeiro</h3>
      <p>Subtotal: {{ subtotal / 100 | moedaVenda }}</p>
      <p>Descontos: {{ descontos / 100 | moedaVenda }}</p>
      <p>
        <strong>Total: {{ total / 100 | moedaVenda }}</strong>
      </p>
      <p>Total pago: {{ pago / 100 | moedaVenda }}</p>
      <p>Valor pendente: {{ (total - pago) / 100 | moedaVenda }}</p>
    </section>
  `,
  styleUrl: './vendas.css',
})
export class ResumoVenda {
  @Input() subtotal = 0;
  @Input() descontos = 0;
  @Input() total = 0;
  @Input() pago = 0;
}
