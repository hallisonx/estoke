import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { AUTH_API_BASE_URL } from '../../services/auth.service';
import { VendaDetalhes } from './venda-detalhes';

describe('VendaDetalhes etiqueta', () => {
  it('mostra o resumo da venda com dados do cliente no modal', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['id', '5']]) } } },
      ],
    });

    const fixture = TestBed.createComponent(VendaDetalhes);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${AUTH_API_BASE_URL}/vendas/5`).flush({
      id: 5,
      numero: 'V-5',
      clienteId: 2,
      clienteNome: 'Maria',
      dataVenda: '2026-12-01',
      status: 'FINALIZADA',
      itens: [{ id: 1, produtoId: 9, produtoNome: 'Camiseta', quantidade: 3, valorUnitario: 10, desconto: 0, valorTotal: 30 }],
      pagamentos: [],
      valorBruto: 30,
      desconto: 0,
      valorTotal: 30,
      observacao: null,
      historico: [],
    });
    await fixture.whenStable();
    fixture.detectChanges();

    const botao = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((b) => b.textContent?.includes('Imprimir etiqueta'));
    expect(botao).toBeTruthy();
    botao?.click();
    http.expectOne(`${AUTH_API_BASE_URL}/clientes`).flush([
      { id: 2, nome: 'Maria', telefone: '11 99999-0000', enderecoResidencial: 'Rua A, 10' },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    const texto = (fixture.nativeElement.querySelector('.recibo-impressao') as HTMLElement).textContent;
    expect(texto).toContain('Maria');
    expect(texto).toContain('11 99999-0000');
    expect(texto).toContain('Rua A, 10');
    expect(texto).toContain('01/12/2026');
    expect(texto).toContain('3x Camiseta');
    expect(texto).toContain('30,00');
    http.verify();
  });
});

describe('VendaDetalhes pagamento', () => {
  it('avisa quando a venda finalizada tem saldo pendente', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['id', '5']]) } } },
      ],
    });
    const fixture = TestBed.createComponent(VendaDetalhes);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${AUTH_API_BASE_URL}/vendas/5`).flush({
      id: 5, numero: 'V-5', clienteId: 2, clienteNome: 'Maria', dataVenda: '2026-12-01',
      status: 'FINALIZADA', itens: [], valorBruto: 400, desconto: 0, valorTotal: 400,
      pagamentos: [{ id: 1, formaPagamento: 'PIX', valor: 200, dataPagamento: null, status: 'PAGO' }],
      observacao: null, historico: [],
    });
    await fixture.whenStable();
    fixture.detectChanges();
    const aviso = fixture.nativeElement.querySelector('.aviso-pendente') as HTMLElement;
    expect(aviso.textContent).toContain('pagamento pendente');
    expect(aviso.textContent).toContain('200,00');
    http.verify();
  });

  it('formata e registra um pagamento em reais', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['id', '5']]) } } },
      ],
    });
    const fixture = TestBed.createComponent(VendaDetalhes);
    const http = TestBed.inject(HttpTestingController);
    const venda = {
      id: 5, numero: 'V-5', clienteId: 2, clienteNome: 'Maria', dataVenda: '2026-12-01',
      status: 'FINALIZADA', itens: [], pagamentos: [], valorBruto: 30, desconto: 0,
      valorTotal: 30, observacao: null, historico: [],
    };
    fixture.detectChanges();
    http.expectOne(`${AUTH_API_BASE_URL}/vendas/5`).flush(venda);
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    const campo = fixture.nativeElement.querySelector('input[name="valor"]') as HTMLInputElement;
    expect(campo.value.replace(/\s/g, ' ')).toBe('R$ 0,00');

    await fixture.componentInstance.adicionarPagamento();
    expect(fixture.componentInstance.mensagemErro()).toContain('valor válido');
    http.expectNone(`${AUTH_API_BASE_URL}/vendas/5/pagamentos`);

    campo.value = '1234';
    campo.dispatchEvent(new Event('input'));
    expect(campo.value.replace(/\s/g, ' ')).toBe('R$ 12,34');
    fixture.detectChanges();
    await fixture.whenStable();
    const registrando = fixture.componentInstance.adicionarPagamento();
    const request = http.expectOne(`${AUTH_API_BASE_URL}/vendas/5/pagamentos`);
    expect(request.request.body.valor).toBe(12.34);
    request.flush(venda);
    await registrando;
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.pagamento.valor).toBeNull();
    const campoAtual = fixture.nativeElement.querySelector('input[name="valor"]') as HTMLInputElement;
    expect(campoAtual.value.replace(/\s/g, ' ')).toBe('R$ 0,00');
    http.verify();
  });
});
