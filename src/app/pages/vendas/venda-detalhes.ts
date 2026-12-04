import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { FORMAS_PAGAMENTO, NovoPagamento, Venda } from '../../models/venda.model';
import { Cliente } from '../../models/cliente.model';
import { ClienteService } from '../../services/cliente.service';
import { VendaService } from '../../services/venda.service';
import { ResumoVenda } from './resumo-venda';
import { MoedaVenda } from './moeda-venda';
import { MoedaInput } from './moeda-input';
import { centavos, hoje, mensagemVenda, moedaValida } from './vendas-util';

@Component({
  selector: 'app-venda-detalhes',
  imports: [CommonModule, FormsModule, RouterLink, ResumoVenda, MoedaVenda, MoedaInput],
  templateUrl: './venda-detalhes.html',
  styleUrl: './vendas.css',
})
export class VendaDetalhes implements OnInit {
  readonly venda = signal<Venda | null>(null);
  readonly carregando = signal(true);
  readonly processando = signal(false);
  readonly mensagemErro = signal('');
  readonly mensagemSucesso = signal('');
  readonly confirmarCancelamento = signal(false);
  readonly etiquetaAberta = signal(false);
  readonly clienteEtiqueta = signal<Cliente | null>(null);
  readonly formasPagamento = FORMAS_PAGAMENTO;
  pagamento: Omit<NovoPagamento, 'valor'> & { valor: number | null } = {
    formaPagamento: 'PIX',
    valor: null,
    dataPagamento: hoje(),
    status: 'PAGO',
  };

  constructor(
    private readonly servico: VendaService,
    private readonly clientes: ClienteService,
    private readonly rota: ActivatedRoute,
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      this.venda.set(
        await firstValueFrom(this.servico.buscar(Number(this.rota.snapshot.paramMap.get('id')))),
      );
    } catch (error: unknown) {
      this.mensagemErro.set(mensagemVenda(error, 'Não foi possível consultar a venda.'));
    } finally {
      this.carregando.set(false);
    }
  }

  nomeForma(forma: string): string {
    return this.formasPagamento.find((item) => item.valor === forma)?.nome || forma;
  }

  descontos(venda: Venda): number {
    return venda.itens.reduce(
      (total, item) => total + centavos(item.desconto),
      centavos(venda.desconto),
    );
  }

  pago(venda: Venda): number {
    return venda.pagamentos
      .filter((p) => p.status === 'PAGO')
      .reduce((total, p) => total + centavos(p.valor), 0);
  }

  pendente(venda: Venda): number {
    return venda.status === 'FINALIZADA' ? centavos(venda.valorTotal) - this.pago(venda) : 0;
  }

  centavos(valor: number): number {
    return centavos(valor);
  }

  async abrirEtiqueta(): Promise<void> {
    const venda = this.venda();
    if (!venda) return;
    this.etiquetaAberta.set(true);
    if (this.clienteEtiqueta()?.id === venda.clienteId) return;
    this.clienteEtiqueta.set(null);
    try {
      const lista = await firstValueFrom(this.clientes.listar());
      this.clienteEtiqueta.set(lista.find((c) => c.id === venda.clienteId) ?? null);
    } catch {
      this.clienteEtiqueta.set(null);
    }
  }

  imprimirEtiqueta(): void {
    const etiqueta = document.querySelector('.recibo-impressao');
    if (!etiqueta) return;
    const quadro = document.createElement('iframe');
    quadro.setAttribute('aria-hidden', 'true');
    quadro.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(quadro);
    const doc = quadro.contentDocument;
    const janela = quadro.contentWindow;
    if (!doc || !janela) {
      quadro.remove();
      return;
    }
    doc.open();
    doc.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>Etiqueta</title><style>
        @page { size: 56mm auto; margin: 0; }
        body { margin: 0; width: 56mm; font-family: 'Courier New', monospace; font-size: 14px; font-weight: bold; line-height: 1.3; color: #000; overflow-wrap: anywhere; }
        .recibo-impressao { padding: 3mm; }
        p { margin: 2px 0; }
        hr { margin: 4px 0; border: 0; border-top: 1px dashed #000; }
        ul { padding: 0; margin: 0; list-style: none; }
        .recibo-titulo { font-weight: bold; text-align: center; }
        .recibo-total { display: flex; justify-content: space-between; font-weight: bold; }
      </style></head><body>${etiqueta.outerHTML}</body></html>`,
    );
    doc.close();
    janela.onafterprint = () => quadro.remove();
    janela.focus();
    janela.print();
  }

  async cancelar(): Promise<void> {
    const venda = this.venda();
    if (!venda || this.processando()) return;
    await this.executar(
      () => firstValueFrom(this.servico.cancelar(venda.id)),
      'Venda cancelada. Pagamentos não foram estornados.',
    );
    this.confirmarCancelamento.set(false);
  }

  async adicionarPagamento(): Promise<void> {
    const venda = this.venda();
    const valor = this.pagamento.valor;
    if (!venda || this.processando()) return;
    if (
      !moedaValida(valor) ||
      valor === null ||
      valor <= 0 ||
      venda.pagamentos.reduce((total, p) => total + centavos(p.valor), 0) + centavos(valor) >
        centavos(venda.valorTotal)
    ) {
      this.mensagemErro.set(
        'Informe um valor válido que não ultrapasse o saldo disponível para pagamentos.',
      );
      return;
    }
    const sucesso = await this.executar(
      () => firstValueFrom(this.servico.adicionarPagamento(venda.id, { ...this.pagamento, valor })),
      'Pagamento registrado.',
    );
    if (sucesso)
      this.pagamento = {
        formaPagamento: 'PIX',
        valor: null,
        dataPagamento: hoje(),
        status: 'PAGO',
      };
  }

  async confirmarPagamento(id: number): Promise<void> {
    const venda = this.venda();
    if (!venda || this.processando()) return;
    await this.executar(
      () => firstValueFrom(this.servico.confirmarPagamento(venda.id, id)),
      'Pagamento confirmado.',
    );
  }

  private async executar(operacao: () => Promise<Venda>, sucesso: string): Promise<boolean> {
    this.processando.set(true);
    this.mensagemErro.set('');
    this.mensagemSucesso.set('');
    try {
      this.venda.set(await operacao());
      this.mensagemSucesso.set(sucesso);
      return true;
    } catch (error: unknown) {
      this.mensagemErro.set(mensagemVenda(error, 'Não foi possível concluir a operação.'));
      return false;
    } finally {
      this.processando.set(false);
    }
  }
}
