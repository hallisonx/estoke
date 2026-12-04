import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { AUTH_API_BASE_URL } from '../../services/auth.service';
import { Clientes } from '../clientes/clientes';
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
      .flush([
        { id: 1, nome: 'Ana', cpf: '12345678901', ativo: true },
        { id: 3, nome: 'Cliente inativo', cpf: '33333333333', ativo: false },
      ]);
    http
      .expectOne(`${AUTH_API_BASE_URL}/produtos`)
      .flush([
        { id: 2, nome: 'Camisa', codigoBarras: '1234', valorVenda: 10.1, ativo: true },
        { id: 4, nome: 'Produto inativo', codigoBarras: '9999', valorVenda: 10, ativo: false },
      ]);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  async function abrirCadastro(): Promise<{ dialog: HTMLDialogElement; cadastro: Clientes }> {
    fixture.detectChanges();
    await fixture.whenStable();
    const busca = fixture.nativeElement.querySelector('input[name="buscaCliente"]') as HTMLInputElement;
    expect(fixture.nativeElement.querySelector('.selecao-cliente button')).toBeNull();
    busca.value = 'Maria';
    busca.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    dialog.showModal = () => dialog.setAttribute('open', '');
    dialog.close = () => {
      dialog.removeAttribute('open');
      dialog.dispatchEvent(new Event('close'));
    };
    const botao = fixture.nativeElement.querySelector('.selecao-cliente button') as HTMLButtonElement;
    expect(botao.textContent).toContain('Novo cliente');
    botao.click();
    fixture.detectChanges();
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.querySelector('form')).not.toBeNull();
    expect(dialog.querySelector('.clientes-lista')).toBeNull();
    return { dialog, cadastro: fixture.debugElement.query(By.directive(Clientes)).componentInstance };
  }

  it('cadastra cliente no modal e atualiza a venda sem perder os dados', async () => {
    componente.observacao = 'Venda em andamento';
    const { dialog, cadastro } = await abrirCadastro();
    http.expectNone(`${AUTH_API_BASE_URL}/clientes`);
    cadastro.formulario = {
      nome: 'Maria', cpf: '123.456.789-00', dataNascimento: '1990-01-15',
      enderecoResidencial: 'Rua A', enderecoTrabalho: '', telefone: '(83) 99999-9999',
      email: 'maria@example.com', ativo: true,
    };
    const salvando = cadastro.salvar();
    const pedido = http.expectOne(`${AUTH_API_BASE_URL}/clientes`);
    expect(pedido.request.method).toBe('POST');
    expect(pedido.request.body.cpf).toBe('12345678900');
    expect(pedido.request.body.email).toBe('maria@example.com');
    const cliente = { id: 7, nome: 'Maria', cpf: '12345678900', ativo: true };
    pedido.flush(cliente);
    await salvando;
    const atualizacao = http.expectOne(`${AUTH_API_BASE_URL}/clientes`);
    expect(atualizacao.request.method).toBe('GET');
    atualizacao.flush([{ id: 1, nome: 'Ana', cpf: '12345678901', ativo: true }, cliente]);
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(componente.clienteId).toBe(7);
    expect(componente.buscaCliente).toBe('');
    expect(componente.observacao).toBe('Venda em andamento');
    const select = fixture.nativeElement.querySelector('select[name="clienteId"]') as HTMLSelectElement;
    expect(select.selectedOptions[0].textContent).toContain('Maria');
  });

  it('mantém o cadastro aberto em caso de erro e impede fechar durante o salvamento', async () => {
    const { dialog, cadastro } = await abrirCadastro();
    cadastro.formulario = {
      nome: 'Maria', cpf: '12345678900', dataNascimento: '1990-01-15',
      enderecoResidencial: '', enderecoTrabalho: '', telefone: '', email: '', ativo: true,
    };
    const salvando = cadastro.salvar();
    const pedido = http.expectOne(`${AUTH_API_BASE_URL}/clientes`);
    const cancelamento = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancelamento);
    expect(cancelamento.defaultPrevented).toBe(true);
    pedido.flush({ mensagem: 'CPF já cadastrado.' }, { status: 400, statusText: 'Bad Request' });
    await salvando;
    fixture.detectChanges();
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.textContent).toContain('CPF já cadastrado.');
    (dialog.querySelector('.secondary-button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(componente.buscaCliente).toBe('Maria');
  });

  it('permite atualizar a lista novamente se a consulta falhar após o cadastro', async () => {
    const { cadastro } = await abrirCadastro();
    cadastro.formulario = {
      nome: 'Maria', cpf: '12345678900', dataNascimento: '1990-01-15',
      enderecoResidencial: '', enderecoTrabalho: '', telefone: '', email: '', ativo: true,
    };
    const salvando = cadastro.salvar();
    const cliente = { id: 7, nome: 'Maria', cpf: '12345678900', ativo: true };
    http.expectOne(`${AUTH_API_BASE_URL}/clientes`).flush(cliente);
    await salvando;
    http.expectOne(`${AUTH_API_BASE_URL}/clientes`)
      .flush({}, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Cliente cadastrado.');
    const retry = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find((botao) => botao.textContent?.includes('Atualizar clientes'));
    expect(retry).toBeDefined();
    retry?.click();
    http.expectOne(`${AUTH_API_BASE_URL}/clientes`).flush([cliente]);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(componente.clienteId).toBe(7);
    expect(componente.erroAtualizacaoClientes()).toBe('');
  });

  it('seleciona a única correspondência por CPF ou nome e habilita os produtos', async () => {
    componente.clientes.push({ ...componente.clientes[0], id: 2, nome: 'Beatriz', cpf: '98765432100' });
    fixture.detectChanges();
    await fixture.whenStable();
    const busca = fixture.nativeElement.querySelector('input[name="buscaCliente"]') as HTMLInputElement;
    const selecao = fixture.nativeElement.querySelector('select[name="clienteId"]') as HTMLSelectElement;
    expect(componente.clienteId).toBeNull();

    busca.value = '123.456.789-01';
    busca.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(componente.clienteId).toBe(1);
    expect(selecao.selectedOptions[0].textContent).toContain('Ana');
    expect((fixture.nativeElement.querySelector('fieldset') as HTMLFieldSetElement).disabled).toBe(false);

    busca.value = 'beatriz';
    busca.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(componente.clienteId).toBe(2);
    expect(selecao.selectedOptions[0].textContent).toContain('Beatriz');
  });

  it('exige escolha quando há várias correspondências e não mantém seleção que não corresponde', async () => {
    componente.clientes.push({ ...componente.clientes[0], id: 2, nome: 'Ana Maria', cpf: '22222222222' });
    fixture.detectChanges();
    await fixture.whenStable();
    const busca = fixture.nativeElement.querySelector('input[name="buscaCliente"]') as HTMLInputElement;

    busca.value = 'ana';
    busca.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(componente.clienteId).toBeNull();
    expect(componente.clientesFiltrados).toHaveLength(2);

    busca.value = 'ana maria';
    busca.dispatchEvent(new Event('input'));
    expect(componente.clienteId).toBe(2);

    busca.value = '33333333333';
    busca.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(componente.clienteId).toBeNull();
    expect(componente.clientesFiltrados).toHaveLength(0);
    expect((fixture.nativeElement.querySelector('fieldset') as HTMLFieldSetElement).disabled).toBe(true);

    busca.value = '';
    busca.dispatchEvent(new Event('input'));
    expect(componente.clienteId).toBeNull();
  });

  it('seleciona o produto único por nome, código ou código de barras', async () => {
    componente.clienteId = 1;
    componente.produtos.push({ ...componente.produtos[0], id: 33, nome: 'Calça', tamanho: 'P', codigoBarras: '987654321' });
    fixture.detectChanges();
    await fixture.whenStable();
    const busca = fixture.nativeElement.querySelector('input[name="buscaProduto"]') as HTMLInputElement;
    const selecao = fixture.nativeElement.querySelector('select[name="produtoId"]') as HTMLSelectElement;
    expect(componente.produtoId).toBeNull();

    for (const termo of ['calça', '33', '987654321']) {
      busca.value = termo;
      busca.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();
      expect(componente.produtoId).toBe(33);
      expect(selecao.selectedOptions[0].textContent).toContain('Calça');
    }

    const adicionar = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((botao) => botao.textContent?.includes('Adicionar produto'))!;
    adicionar.click();
    expect(componente.itens[0].produtoId).toBe(33);
    expect(componente.produtoId).toBeNull();
    fixture.detectChanges();
    await fixture.whenStable();
    const tamanho = componente.produtos.find((produto) => produto.id === 33)!.tamanho;
    expect(fixture.nativeElement.querySelector('tbody td').textContent.trim()).toBe(`Calça (${tamanho})`);
  });

  it('limpa a seleção para buscas vazias, sem resultado ou com vários produtos', async () => {
    componente.clienteId = 1;
    componente.produtos.push({ ...componente.produtos[0], id: 33, nome: 'Camiseta', codigoBarras: '9876' });
    fixture.detectChanges();
    await fixture.whenStable();
    const busca = fixture.nativeElement.querySelector('input[name="buscaProduto"]') as HTMLInputElement;

    for (const [termo, selecionado] of [
      ['camiseta', 33],
      ['camis', null],
      ['1234', 2],
      ['9999', null],
      ['camiseta', 33],
      ['', null],
    ] as const) {
      busca.value = termo;
      busca.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(componente.produtoId).toBe(selecionado);
    }
  });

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

  it('formata o pagamento em reais e envia o valor numérico', async () => {
    componente.clienteId = 1;
    componente.produtoId = 2;
    componente.adicionarProduto();
    componente.adicionarPagamento();
    fixture.detectChanges();
    await fixture.whenStable();
    const campo = fixture.nativeElement.querySelector('.pagamento input[moedaInput]') as HTMLInputElement;
    expect(campo.value.replace(/\s/g, ' ')).toBe('R$ 0,00');

    await componente.salvar();
    expect(componente.mensagemErro()).toContain('pagamentos');
    http.expectNone(`${AUTH_API_BASE_URL}/vendas`);

    campo.value = '999';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(campo.value.replace(/\s/g, ' ')).toBe('R$ 9,99');
    expect(componente.pago).toBe(999);

    const salvando = componente.salvar();
    const requisicao = http.expectOne(`${AUTH_API_BASE_URL}/vendas`);
    expect(requisicao.request.body.pagamentos[0].valor).toBe(9.99);
    requisicao.flush({
      id: 4, numero: '4', clienteId: 1, clienteNome: 'Ana', dataVenda: '2026-11-27',
      status: 'RASCUNHO', desconto: 0, valorBruto: 10.1, valorTotal: 10.1,
      observacao: null,
      itens: [{ id: 1, produtoId: 2, produtoNome: 'Camisa', codigoBarras: '1234',
        quantidade: 1, valorUnitario: 10.1, desconto: 0, valorTotal: 10.1 }],
      pagamentos: [{ id: 1, formaPagamento: 'PIX', valor: 9.99, dataPagamento: null, status: 'PAGO' }],
      historico: [],
    });
    await salvando;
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
