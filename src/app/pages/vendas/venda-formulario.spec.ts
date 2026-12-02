import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AUTH_API_BASE_URL } from '../../services/auth.service';
import { VendaFormulario } from './venda-formulario';

describe('VendaFormulario', () => {
  let fixture: ComponentFixture<VendaFormulario>;
  let componente: VendaFormulario;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VendaFormulario],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(VendaFormulario);
    componente = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http
      .expectOne(`${AUTH_API_BASE_URL}/clientes`)
      .flush([{ id: 1, nome: 'Ana', cpf: '12345678901', ativo: true }]);
    http
      .expectOne(`${AUTH_API_BASE_URL}/produtos`)
      .flush([{ id: 2, nome: 'Camisa', codigoBarras: '1234', valorVenda: 10.1, ativo: true }]);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('exige cliente e valida descontos e pagamentos antes de enviar', async () => {
    await componente.salvar();
    expect(componente.mensagemErro()).toContain('cliente');
    componente.produtoId = 2;
    componente.adicionarProduto();
    expect(componente.itens).toHaveLength(0);
    componente.clienteId = 1;
    componente.buscaProduto = '1234';
    expect(componente.produtosFiltrados).toHaveLength(1);
    componente.produtoId = 2;
    componente.adicionarProduto();
    componente.itens[0].quantidade = 2;
    componente.itens[0].desconto = 0.2;
    componente.desconto = 1;
    componente.adicionarPagamento();
    componente.pagamentos[0].valor = 19.01;
    expect(componente.subtotal).toBe(2020);
    expect(componente.total).toBe(1900);
    await componente.salvar();
    expect(componente.mensagemErro()).toContain('pagamentos');
    http.expectNone(`${AUTH_API_BASE_URL}/vendas`);
  });

  it('salva rascunho e pede revisão se o preço no servidor mudou', async () => {
    componente.clienteId = 1;
    componente.produtoId = 2;
    componente.adicionarProduto();
    const salvando = componente.salvar(true);
    const requisicao = http.expectOne(`${AUTH_API_BASE_URL}/vendas`);
    expect(requisicao.request.method).toBe('POST');
    expect(requisicao.request.body.itens).toEqual([{ produtoId: 2, quantidade: 1, desconto: 0 }]);
    requisicao.flush({
      id: 4,
      numero: '4',
      clienteId: 1,
      clienteNome: 'Ana',
      dataVenda: '2026-11-27',
      status: 'RASCUNHO',
      desconto: 0,
      valorBruto: 11,
      valorTotal: 11,
      observacao: null,
      itens: [
        {
          id: 1,
          produtoId: 2,
          produtoNome: 'Camisa',
          codigoBarras: '1234',
          quantidade: 1,
          valorUnitario: 11,
          desconto: 0,
          valorTotal: 11,
        },
      ],
      pagamentos: [],
      historico: [],
    });
    await salvando;
    expect(componente.vendaId).toBe(4);
    expect(componente.mensagemErro()).toContain('preço');
    http.expectNone(`${AUTH_API_BASE_URL}/vendas/4/finalizar`);
  });

  it('mantém o rascunho se a finalização falhar e não cria uma segunda venda', async () => {
    componente.clienteId = 1;
    componente.produtoId = 2;
    componente.adicionarProduto();
    const venda = {
      id: 4,
      numero: '4',
      clienteId: 1,
      clienteNome: 'Ana',
      dataVenda: '2026-11-27',
      status: 'RASCUNHO',
      desconto: 0,
      valorBruto: 10.1,
      valorTotal: 10.1,
      observacao: null,
      itens: [
        {
          id: 1,
          produtoId: 2,
          produtoNome: 'Camisa',
          codigoBarras: '1234',
          quantidade: 1,
          valorUnitario: 10.1,
          desconto: 0,
          valorTotal: 10.1,
        },
      ],
      pagamentos: [],
      historico: [],
    };
    const finalizando = componente.salvar(true);
    http.expectOne(`${AUTH_API_BASE_URL}/vendas`).flush(venda);
    await Promise.resolve();
    http
      .expectOne(`${AUTH_API_BASE_URL}/vendas/4/finalizar`)
      .flush({ mensagem: 'Estoque insuficiente.' }, { status: 400, statusText: 'Bad Request' });
    await finalizando;
    expect(componente.vendaId).toBe(4);
    expect(componente.mensagemErro()).toBe('Estoque insuficiente.');
    const salvando = componente.salvar();
    const atualizacao = http.expectOne(`${AUTH_API_BASE_URL}/vendas/4`);
    expect(atualizacao.request.method).toBe('PUT');
    atualizacao.flush(venda);
    await salvando;
    http.expectNone(`${AUTH_API_BASE_URL}/vendas`);
  });
});
