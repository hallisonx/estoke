import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { routes } from '../../app.routes';
import { AUTH_API_BASE_URL, AuthService } from '../../services/auth.service';
import { ClienteService } from '../../services/cliente.service';

describe('Navegação de vendas', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter(routes),
        { provide: ClienteService, useValue: { listar: () => of([]) } },
      ],
    });
    vi.spyOn(TestBed.inject(AuthService), 'session').mockReturnValue(
      of({ valida: true, login: 'teste', nome: 'Teste', papel: 'ADMIN', expiraEm: '' }),
    );
  });

  afterEach(() => {
    TestBed.inject(AuthService).logout();
    TestBed.inject(HttpTestingController).verify();
  });

  it('abre a listagem pelo menu para usuário autenticado', async () => {
    TestBed.inject(AuthService).storeToken({
      accessToken: 'token',
      tokenType: 'Bearer',
      expiresIn: 3600,
    });
    const harness = await RouterTestingHarness.create('/home.html');
    const link = harness.routeNativeElement?.querySelector<HTMLAnchorElement>(
      'a[href="/home.html/vendas"]',
    );
    expect(link).toBeTruthy();
    link?.click();
    await harness.fixture.whenStable();
    const http = TestBed.inject(HttpTestingController);
    const pedido = http.expectOne((req) => req.url === `${AUTH_API_BASE_URL}/vendas`);
    pedido.flush({ content: [], number: 0, totalPages: 0, totalElements: 0 });
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/home.html/vendas');
    expect(harness.routeNativeElement?.textContent).toContain('Nenhuma venda encontrada.');
  });

  it('exige autenticação para acessar a venda diretamente', async () => {
    TestBed.inject(AuthService).logout();
    await RouterTestingHarness.create('/home.html/vendas/1');
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('mantém o acesso aos detalhes sem exibir cancelamento na listagem', async () => {
    TestBed.inject(AuthService).storeToken({
      accessToken: 'token',
      tokenType: 'Bearer',
      expiresIn: 3600,
    });
    const harness = await RouterTestingHarness.create('/home.html/vendas');
    const http = TestBed.inject(HttpTestingController);
    const venda = {
      id: 1, numero: '123', clienteId: 1, clienteNome: 'Ana', dataVenda: '2026-11-27',
      status: 'FINALIZADA', itens: [], pagamentos: [], valorBruto: 10, desconto: 0,
      valorTotal: 10, observacao: null, historico: [],
    };
    http.expectOne((req) => req.url === `${AUTH_API_BASE_URL}/vendas`).flush({
      content: [venda, { ...venda, id: 2, numero: '124', status: 'CANCELADA' }],
      number: 0, totalPages: 1, totalElements: 2,
    });
    await harness.fixture.whenStable();
    harness.detectChanges();

    const detalhes = harness.routeNativeElement?.querySelector<HTMLAnchorElement>(
      'a[aria-label="Detalhes da venda 123"]',
    );
    expect(detalhes?.getAttribute('href')).toBe('/home.html/vendas/1');
    expect(detalhes?.querySelector('svg')).toBeTruthy();
    expect(harness.routeNativeElement?.querySelector('button[aria-label="Cancelar venda 123"]')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('button[aria-label="Cancelar venda 124"]')).toBeNull();
  });
});
