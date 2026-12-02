import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AUTH_API_BASE_URL } from './auth.service';
import { VendaService } from './venda.service';

describe('VendaService', () => {
  it('envia filtros e paginação para a consulta de vendas', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(VendaService);
    const http = TestBed.inject(HttpTestingController);
    service
      .listar({
        numero: '42',
        cliente: 'Ana',
        inicio: '2026-01-01',
        fim: '',
        status: 'FINALIZADA',
        pagina: 2,
      })
      .subscribe();
    const request = http.expectOne((req) => req.url === `${AUTH_API_BASE_URL}/vendas`);
    expect(request.request.params.get('numero')).toBe('42');
    expect(request.request.params.get('cliente')).toBe('Ana');
    expect(request.request.params.get('inicio')).toBe('2026-01-01');
    expect(request.request.params.get('fim')).toBeNull();
    expect(request.request.params.get('status')).toBe('FINALIZADA');
    expect(request.request.params.get('pagina')).toBe('2');
    request.flush({ content: [], number: 2, totalPages: 0, totalElements: 0 });
    http.verify();
  });
});
