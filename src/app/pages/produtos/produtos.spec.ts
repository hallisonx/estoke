import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Fabricante } from '../../models/fabricante.model';
import { NovoProduto, Produto } from '../../models/produto.model';
import { AUTH_API_BASE_URL } from '../../services/auth.service';
import { Produtos } from './produtos';

describe('Produtos', () => {
  let fixture: ComponentFixture<Produtos>;
  let component: Produtos;
  let httpTesting: HttpTestingController;

  const fabricante: Fabricante = {
    id: 7,
    nome: 'Fabricante A',
    cnpj: '11222333000181',
    estado: 'PB',
    cidade: 'João Pessoa',
    telefone: '83999999999',
    ativo: true,
  };

  const produto: Produto = {
    id: 1,
    nome: 'Camiseta básica',
    cor: 'Azul-marinho',
    tamanho: 'M',
    genero: 'Feminino',
    peso: 0.25,
    tipoTecido: 'Algodão',
    fabricanteId: 7,
    gramatura: 180,
    codigoBarras: '7891234567895',
    qrCode: 'produto-camiseta-001',
    detalhes: 'Camiseta básica de manga curta',
    valorCompra: 25.5,
    valorVenda: 59.9,
    valorPromocional: 49.9,
    quantidadeEstoque: 20,
    ativo: true,
  };
  const novoProduto: NovoProduto = (({ id, ...dados }) => dados)(produto);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Produtos],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Produtos);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    vi.restoreAllMocks();
  });

  async function carregarDadosIniciais(produtos: Produto[]): Promise<void> {
    fixture.detectChanges();

    const produtoRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/produtos`);
    produtoRequest.flush(produtos);

    const generoRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/generos`);
    generoRequest.flush(['Feminino', 'Masculino']);

    const tecidoRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/tipos-tecido`);
    tecidoRequest.flush(['Algodão', 'Linho']);

    const fabricanteRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/fabricantes`);
    fabricanteRequest.flush([fabricante]);

    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('loads reference options and creates a product', async () => {
    await carregarDadosIniciais([]);

    expect(component.generos()).toEqual(['Feminino', 'Masculino']);
    expect(component.tiposTecido()).toEqual(['Algodão', 'Linho']);
    expect(component.fabricantes()).toEqual([fabricante]);
    expect(fixture.nativeElement.textContent).toContain('XGG');
    expect(fixture.nativeElement.querySelector('textarea[name="detalhes"]').rows).toBe(4);
    expect(fixture.nativeElement.querySelector('input[name="codigoBarras"]').maxLength).toBe(200);
    expect(fixture.nativeElement.querySelector('input[name="codigoBarras"]').readOnly).toBe(true);
    expect(fixture.nativeElement.querySelector('input[name="qrCode"]').readOnly).toBe(true);
    expect(fixture.nativeElement.querySelector('textarea[name="detalhes"]').maxLength).toBe(400);
    expect(
      fixture.nativeElement.querySelector('.form-actions button[type="button"]').disabled,
    ).toBe(true);
    component.formulario = { ...novoProduto };
    component.atualizarValorMonetario('valorCompra', '2550');
    component.atualizarValorMonetario('valorVenda', '5990');
    component.atualizarValorMonetario('valorPromocional', '4990');

    const saving = component.salvar();
    const createRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/produtos`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(novoProduto);
    createRequest.flush(null);
    await Promise.resolve();

    const refreshRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/produtos`);
    refreshRequest.flush([produto]);
    await saving;

    expect(component.mensagemSucesso()).toBe('Produto cadastrado com sucesso.');
    expect(component.produtos()).toEqual([produto]);
  });

  it('fills the form and updates the selected product', async () => {
    const produtoInativo = { ...produto, ativo: false };
    await carregarDadosIniciais([produtoInativo]);
    component.editar(produtoInativo);
    await component.atualizarQrCode(produtoInativo.qrCode);
    fixture.detectChanges();
    expect(component.editandoId()).toBe(produto.id);
    expect(component.formulario.fabricanteId).toBe(fabricante.id);
    expect(component.formatarMoeda(component.formulario.valorVenda)).toContain('59,90');
    expect(fixture.nativeElement.querySelector('.code-preview-item svg rect')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.codigo-barras-numero').textContent).toContain(
      produto.codigoBarras,
    );
    expect(component.qrCodeImagem()).toMatch(/^data:image\/png;base64,/);

    const ativoCheckbox = fixture.nativeElement.querySelector(
      'input[name="ativo"]',
    ) as HTMLInputElement;
    expect(ativoCheckbox.checked).toBe(false);
    ativoCheckbox.click();
    fixture.detectChanges();
    expect(component.formulario.ativo).toBe(true);

    component.formulario.nome = 'Camiseta atualizada';
    const saving = component.salvar();
    const updateRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/produtos/${produto.id}`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual({
      ...novoProduto,
      nome: 'Camiseta atualizada',
    });
    updateRequest.flush(null);
    await Promise.resolve();

    const refreshRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/produtos`);
    refreshRequest.flush([{ ...produto, nome: 'Camiseta atualizada' }]);
    await saving;

    expect(component.editandoId()).toBeNull();
    expect(component.mensagemSucesso()).toBe('Produto atualizado com sucesso.');
  });

  it('filters the product list by name, color, and size', async () => {
    const secondProduct: Produto = {
      ...produto,
      id: 2,
      nome: 'Calça jeans',
      cor: 'Preto',
      tamanho: 'G',
    };
    await carregarDadosIniciais([produto, secondProduct]);

    const filterByName = fixture.nativeElement.querySelector(
      'input[name="filtroNome"]',
    ) as HTMLInputElement;
    filterByName.value = 'CAMISETA';
    filterByName.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    let rows = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain(produto.nome);

    filterByName.value = '';
    filterByName.dispatchEvent(new Event('input'));
    const filterByColor = fixture.nativeElement.querySelector(
      'input[name="filtroCor"]',
    ) as HTMLInputElement;
    filterByColor.value = 'preto';
    filterByColor.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    rows = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain(secondProduct.nome);

    filterByColor.value = '';
    filterByColor.dispatchEvent(new Event('input'));
    const filterBySize = fixture.nativeElement.querySelector(
      'input[name="filtroTamanho"]',
    ) as HTMLInputElement;
    filterBySize.value = 'm';
    filterBySize.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    rows = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain(produto.nome);
  });

  it('shows a product label and opens the print dialog', async () => {
    await carregarDadosIniciais([produto]);
    component.editar(produto);
    await component.atualizarQrCode(produto.qrCode);
    fixture.detectChanges();

    const gerarEtiqueta = fixture.nativeElement.querySelector(
      '.generate-label-button',
    ) as HTMLButtonElement;
    expect(gerarEtiqueta.disabled).toBe(false);
    gerarEtiqueta.click();
    fixture.detectChanges();

    const etiqueta = fixture.nativeElement.querySelector('.etiqueta-impressao');
    expect(etiqueta.querySelector('h4').textContent).toBe(produto.nome);
    expect(etiqueta.querySelectorAll('p')[0].textContent).toContain(produto.cor);
    expect(etiqueta.querySelectorAll('p')[1].textContent).toContain(produto.tamanho);
    expect(etiqueta.querySelector('img').src).toBe(component.qrCodeImagem());

    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    fixture.nativeElement.querySelector('.etiqueta-acoes .primary-button').click();
    expect(printSpy).toHaveBeenCalledOnce();
  });

  it('cancels the deletion when the user chooses Não', async () => {
    await carregarDadosIniciais([produto]);

    fixture.nativeElement.querySelector('.delete-button').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Deseja realmente excluir o produto "Camiseta básica"?',
    );
    expect(fixture.nativeElement.textContent).toContain('Sim');
    expect(fixture.nativeElement.textContent).toContain('Não');

    fixture.nativeElement.querySelector('.confirmation-actions .secondary-button').click();
    fixture.detectChanges();

    expect(component.produtoParaExcluir()).toBeNull();
    httpTesting.expectNone(`${AUTH_API_BASE_URL}/produtos/${produto.id}`);
  });

  it('marks a product inactive with DELETE after the user confirms deletion', async () => {
    await carregarDadosIniciais([produto]);

    component.solicitarExclusao(produto);
    const deleting = component.confirmarExclusao();
    const updateRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/produtos/${produto.id}`);
    expect(updateRequest.request.method).toBe('DELETE');
    expect(updateRequest.request.body).toEqual({ ativo: false });
    updateRequest.flush(null);
    await Promise.resolve();

    const refreshRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/produtos`);
    refreshRequest.flush([{ ...produto, ativo: false }]);
    await deleting;

    expect(component.produtoParaExcluir()).toBeNull();
    expect(component.produtos()).toEqual([{ ...produto, ativo: false }]);
    expect(component.mensagemSucesso()).toBe('Produto excluído com sucesso.');
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('tbody tr').classList.contains('produto-inativo'),
    ).toBe(true);
    expect(fixture.nativeElement.querySelector('thead th').textContent.trim()).toBe('Ações');
    expect(
      fixture.nativeElement.querySelector('tbody td:first-child .actions-cell'),
    ).not.toBeNull();
    const cabecalhos = fixture.nativeElement.querySelector('thead').textContent;
    expect(cabecalhos).not.toContain('Gênero');
    expect(cabecalhos).not.toContain('Ativo');
    expect(cabecalhos).not.toContain('Valor promocional');
  });
});
