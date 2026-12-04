import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ContaReceber, ContaReceberService } from '../../services/conta-receber.service';
import { MoedaVenda } from '../vendas/moeda-venda';
import { mensagemVenda } from '../vendas/vendas-util';

@Component({
  selector: 'app-contas-a-receber',
  imports: [CommonModule, RouterLink, MoedaVenda],
  templateUrl: './contas-a-receber.html',
  styleUrl: '../vendas/vendas.css',
})
export class ContasAReceber implements OnInit {
  readonly contas = signal<ContaReceber[]>([]);
  readonly carregando = signal(true);
  readonly mensagemErro = signal('');

  constructor(private readonly servico: ContaReceberService) {}

  async ngOnInit(): Promise<void> {
    try {
      this.contas.set(await firstValueFrom(this.servico.listar()));
    } catch (error: unknown) {
      this.mensagemErro.set(mensagemVenda(error, 'Não foi possível consultar as contas a receber.'));
    } finally {
      this.carregando.set(false);
    }
  }
}
