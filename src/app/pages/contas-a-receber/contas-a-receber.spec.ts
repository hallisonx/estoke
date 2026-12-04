import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AUTH_API_BASE_URL } from '../../services/auth.service';
import { ContasAReceber } from './contas-a-receber';

describe('ContasAReceber', () => {
  it('lista clientes com valor pago e pendente e link para a venda', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(ContasAReceber);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${AUTH_API_BASE_URL}/contas-a-receber`).flush([
      {
        vendaId: 7, numero: '7', clienteId: 2, clienteNome: 'Maria', dataVenda: '2026-12-01',
        valorTotal: 400, valorPago: 200, valorPendente: 200,
      },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Maria');
    expect(texto).toContain('01/12/2026');
    expect(texto.match(/200,00/g)?.length).toBe(2);
    const link = fixture.nativeElement.querySelector('a.acao-icone') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('/home.html/vendas/7');
    http.verify();
  });
});
