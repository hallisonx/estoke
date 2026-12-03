import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { routes } from '../app.routes';
import { AuthService } from '../services/auth.service';
import { UsuarioService } from '../services/usuario.service';
import { ClienteService } from '../services/cliente.service';

describe('acesso à tela de usuários', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter(routes),
        { provide: UsuarioService, useValue: { listar: () => of([]) } },
        { provide: ClienteService, useValue: { listar: () => of([]) } },
      ],
    });
    TestBed.inject(AuthService).storeToken({
      accessToken: 'token', tokenType: 'Bearer', expiresIn: 3600,
    });
  });

  afterEach(() => {
    TestBed.inject(AuthService).logout();
    vi.restoreAllMocks();
  });

  it('permite acesso direto ao administrador', async () => {
    vi.spyOn(TestBed.inject(AuthService), 'session').mockReturnValue(
      of({ valida: true, login: 'admin', nome: 'Admin', papel: 'ADMIN', expiraEm: '' }),
    );
    const harness = await RouterTestingHarness.create('/home.html/usuarios');
    expect(TestBed.inject(Router).url).toBe('/home.html/usuarios');
    expect(harness.routeNativeElement?.querySelector('app-usuarios')).not.toBeNull();
  });

  it('redireciona vendedor que acessa diretamente', async () => {
    vi.spyOn(TestBed.inject(AuthService), 'session').mockReturnValue(
      of({ valida: true, login: 'vendedor', nome: 'Vendedor', papel: 'VENDEDOR', expiraEm: '' }),
    );
    const harness = await RouterTestingHarness.create('/home.html/usuarios');
    expect(TestBed.inject(Router).url).toBe('/home.html');
    expect(harness.routeNativeElement?.querySelector('app-usuarios')).toBeNull();
  });

  it('nega acesso quando não consegue verificar a sessão', async () => {
    vi.spyOn(TestBed.inject(AuthService), 'session').mockReturnValue(
      throwError(() => new Error('Falha de conexão')),
    );
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await RouterTestingHarness.create('/home.html/usuarios');
    expect(TestBed.inject(Router).url).toBe('/home.html');
    expect(log).toHaveBeenCalled();
  });
});
