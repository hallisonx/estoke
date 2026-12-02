import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Cliente } from '../../models/cliente.model';
import { Produto } from '../../models/produto.model';
import { FORMAS_PAGAMENTO, NovaVenda, NovoPagamento, Venda } from '../../models/venda.model';
import { ClienteService } from '../../services/cliente.service';
import { ProdutoService } from '../../services/produto.service';
import { VendaService } from '../../services/venda.service';
import { ResumoVenda } from './resumo-venda';
import { MoedaVenda } from './moeda-venda';
import { centavos, hoje, mensagemVenda, moedaValida } from './vendas-util';

type ItemFormulario = {
  produtoId: number;
  produtoNome: string;
  codigoBarras: string | null;
  quantidade: number | null;
  valorUnitario: number;
  desconto: number | null;
};
type PagamentoFormulario = Omit<NovoPagamento, 'valor'> & { valor: number | null };

@Component({
  selector: 'app-venda-formulario',
  imports: [CommonModule, FormsModule, RouterLink, ResumoVenda, MoedaVenda],
  templateUrl: './venda-formulario.html',
  styleUrl: './vendas.css',
})
export class VendaFormulario implements OnInit {
  readonly formasPagamento = FORMAS_PAGAMENTO;
  readonly carregando = signal(true);
  readonly salvando = signal(false);
  readonly mensagemErro = signal('');
  readonly mensagemSucesso = signal('');
  clientes: Cliente[] = [];
  produtos: Produto[] = [];
  clienteId: number | null = null;
  buscaCliente = '';
  buscaProduto = '';
  produtoId: number | null = null;
  dataVenda = hoje();
  desconto: number | null = 0;
  observacao = '';
  itens: ItemFormulario[] = [];
  pagamentos: PagamentoFormulario[] = [];
  vendaId: number | null = null;
  disponivel = false;

  constructor(
    private readonly clientesService: ClienteService,
    private readonly produtosService: ProdutoService,
    private readonly vendasService: VendaService,
    private readonly rota: ActivatedRoute,
    private readonly router: Router,
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      const id = this.rota.snapshot.paramMap.get('id');
      const [clientes, produtos, venda] = await Promise.all([
        firstValueFrom(this.clientesService.listar()),
        firstValueFrom(this.produtosService.listar()),
        id ? firstValueFrom(this.vendasService.buscar(Number(id))) : Promise.resolve(null),
      ]);
      this.clientes = clientes.filter((cliente) => cliente.ativo);
      this.produtos = produtos.filter((produto) => produto.ativo);
      if (venda) {
        if (venda.status !== 'RASCUNHO') {
          this.mensagemErro.set('Somente vendas em rascunho podem ser editadas.');
          return;
        }
        this.preencher(venda);
      }
      this.disponivel = true;
    } catch (error: unknown) {
      this.mensagemErro.set(mensagemVenda(error, 'Não foi possível carregar os dados da venda.'));
    } finally {
      this.carregando.set(false);
    }
  }

  get clientesFiltrados(): Cliente[] {
    const busca = this.buscaCliente.trim().toLocaleLowerCase('pt-BR');
    const digitos = busca.replace(/\D/g, '');
    return this.clientes.filter(
      (cliente) =>
        cliente.nome.toLocaleLowerCase('pt-BR').includes(busca) ||
        (!!digitos && cliente.cpf.replace(/\D/g, '').includes(digitos)) ||
        cliente.id === this.clienteId,
    );
  }

  get produtosFiltrados(): Produto[] {
    const busca = this.buscaProduto.trim().toLocaleLowerCase('pt-BR');
    return this.produtos.filter(
      (produto) =>
        produto.nome.toLocaleLowerCase('pt-BR').includes(busca) ||
        String(produto.id).includes(busca) ||
        (produto.codigoBarras || '').includes(busca),
    );
  }

  get clienteSelecionado(): boolean {
    return this.clientes.some((cliente) => cliente.id === this.clienteId);
  }

  adicionarProduto(): void {
    if (!this.clienteSelecionado) {
      this.mensagemErro.set('Selecione um cliente ativo antes de adicionar produtos.');
      return;
    }
    const produto = this.produtos.find((item) => item.id === this.produtoId);
    if (!produto) {
      this.mensagemErro.set('Selecione um produto válido.');
      return;
    }
    if (this.itens.some((item) => item.produtoId === produto.id)) {
      this.mensagemErro.set('O produto já foi adicionado; altere sua quantidade na lista.');
      return;
    }
    this.itens.push({
      produtoId: produto.id,
      produtoNome: produto.nome,
      codigoBarras: produto.codigoBarras,
      quantidade: 1,
      valorUnitario: produto.valorVenda,
      desconto: 0,
    });
    this.produtoId = null;
    this.mensagemErro.set('');
  }

  adicionarPagamento(): void {
    this.pagamentos.push({
      formaPagamento: 'PIX',
      valor: null,
      dataPagamento: null,
      status: 'PAGO',
    });
  }

  get subtotal(): number {
    return this.itens.reduce(
      (total, item) => total + centavos(item.valorUnitario) * (item.quantidade || 0),
      0,
    );
  }
  get descontos(): number {
    return this.itens.reduce(
      (total, item) => total + (centavos(item.desconto) || 0),
      centavos(this.desconto) || 0,
    );
  }
  get total(): number {
    return this.subtotal - this.descontos;
  }
  get pago(): number {
    return this.pagamentos
      .filter((p) => p.status === 'PAGO')
      .reduce((total, p) => total + (centavos(p.valor) || 0), 0);
  }

  totalItem(item: ItemFormulario): number {
    return (
      (centavos(item.valorUnitario) * (item.quantidade || 0) - (centavos(item.desconto) || 0)) / 100
    );
  }

  async salvar(finalizar = false): Promise<void> {
    if (this.salvando()) return;
    this.mensagemErro.set('');
    this.mensagemSucesso.set('');
    if (!this.clienteSelecionado) {
      this.mensagemErro.set('Selecione um cliente ativo.');
      return;
    }
    if (!this.dataVenda || !this.itens.length) {
      this.mensagemErro.set('Informe a data e adicione pelo menos um produto.');
      return;
    }
    if (
      !moedaValida(this.desconto) ||
      this.itens.some(
        (item) =>
          !Number.isSafeInteger(item.quantidade) ||
          (item.quantidade || 0) <= 0 ||
          !moedaValida(item.valorUnitario) ||
          !moedaValida(item.desconto) ||
          centavos(item.desconto) > centavos(item.valorUnitario) * (item.quantidade || 0),
      )
    ) {
      this.mensagemErro.set('Verifique quantidades e descontos dos itens.');
      return;
    }
    if (
      !Number.isSafeInteger(this.subtotal) ||
      this.subtotal > 999999999999 ||
      this.total < 0 ||
      this.pagamentos.some((p) => !moedaValida(p.valor) || !p.valor)
    ) {
      this.mensagemErro.set('Verifique o desconto geral e os valores dos pagamentos.');
      return;
    }
    const comprometido = this.pagamentos.reduce((total, p) => total + centavos(p.valor), 0);
    if (comprometido > this.total) {
      this.mensagemErro.set('A soma dos pagamentos não pode superar o total da venda.');
      return;
    }
    const dados: NovaVenda = {
      clienteId: this.clienteId!,
      dataVenda: this.dataVenda,
      desconto: this.desconto!,
      observacao: this.observacao,
      itens: this.itens.map((item) => ({
        produtoId: item.produtoId,
        quantidade: item.quantidade!,
        desconto: item.desconto!,
      })),
      pagamentos: this.pagamentos.map((pagamento) => ({ ...pagamento, valor: pagamento.valor! })),
    };
    this.salvando.set(true);
    try {
      const venda = await firstValueFrom(
        this.vendaId === null
          ? this.vendasService.criar(dados)
          : this.vendasService.atualizar(this.vendaId, dados),
      );
      const precoAlterado = venda.itens.some(
        (item) =>
          this.itens.find((anterior) => anterior.produtoId === item.produtoId)?.valorUnitario !==
          item.valorUnitario,
      );
      this.preencher(venda);
      if (finalizar) {
        if (precoAlterado) {
          this.mensagemErro.set(
            'O preço de um produto mudou. O rascunho foi salvo; revise os valores antes de finalizar.',
          );
          return;
        }
        await firstValueFrom(this.vendasService.finalizar(venda.id));
        await this.router.navigate(['/home.html/vendas', venda.id]);
      } else {
        this.mensagemSucesso.set('Rascunho salvo com sucesso.');
      }
    } catch (error: unknown) {
      this.mensagemErro.set(mensagemVenda(error, 'Não foi possível salvar ou finalizar a venda.'));
    } finally {
      this.salvando.set(false);
    }
  }

  private preencher(venda: Venda): void {
    this.vendaId = venda.id;
    this.clienteId = venda.clienteId;
    this.dataVenda = venda.dataVenda;
    this.desconto = venda.desconto;
    this.observacao = venda.observacao || '';
    this.itens = venda.itens.map((item) => ({ ...item }));
    this.pagamentos = venda.pagamentos.map(({ id, ...pagamento }) => pagamento);
  }
}
