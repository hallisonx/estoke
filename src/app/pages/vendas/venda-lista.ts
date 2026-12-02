import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { FORMAS_PAGAMENTO, PaginaVendas } from '../../models/venda.model';
import { FiltrosVenda, VendaService } from '../../services/venda.service';
import { mensagemVenda } from './vendas-util';
import { MoedaVenda } from './moeda-venda';

@Component({
  selector: 'app-venda-lista',
  imports: [CommonModule, FormsModule, RouterLink, MoedaVenda],
  templateUrl: './venda-lista.html',
  styleUrl: './vendas.css',
})
export class VendaLista implements OnInit {
  filtros: FiltrosVenda = { numero: '', cliente: '', inicio: '', fim: '', status: '', pagina: 0 };
  readonly pagina = signal<PaginaVendas | null>(null);
  readonly carregando = signal(false);
  readonly mensagemErro = signal('');

  constructor(private readonly servico: VendaService) {}

  ngOnInit(): void {
    void this.consultar();
  }

  nomeForma(forma: string): string {
    return FORMAS_PAGAMENTO.find((item) => item.valor === forma)?.nome || forma;
  }

  async consultar(pagina = 0): Promise<void> {
    if (this.filtros.inicio && this.filtros.fim && this.filtros.inicio > this.filtros.fim) {
      this.mensagemErro.set('A data inicial não pode ser posterior à data final.');
      return;
    }
    this.filtros.pagina = pagina;
    this.carregando.set(true);
    this.mensagemErro.set('');
    try {
      this.pagina.set(await firstValueFrom(this.servico.listar(this.filtros)));
    } catch (error: unknown) {
      this.mensagemErro.set(mensagemVenda(error, 'Não foi possível consultar as vendas.'));
    } finally {
      this.carregando.set(false);
    }
  }
}
