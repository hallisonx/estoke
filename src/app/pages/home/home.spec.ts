import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { routes } from '../../app.routes';
import { AUTH_API_BASE_URL, AuthService } from '../../services/auth.service';
import { ConfiguracaoService } from '../../services/configuracao.service';
import { ClienteService } from '../../services/cliente.service';
import { Home } from './home';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('exibe o nome cadastrado obtido da sessão', () => {
    fixture.detectChanges();
    const request = TestBed.inject(HttpTestingController).expectOne(`${AUTH_API_BASE_URL}/auth/session`);
    request.flush({ valida: true, login: 'maria', nome: 'Maria Silva', papel: 'ADMIN', expiraEm: '2026-12-03T23:00:00Z' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1').textContent).toBe('Bem-vindo, Maria Silva!');
    expect(fixture.nativeElement.querySelector('a[href="/home.html/usuarios"]')).not.toBeNull();
    TestBed.inject(HttpTestingController).verify();
  });

  it('não exibe o menu de usuários para vendedor', () => {
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne(`${AUTH_API_BASE_URL}/auth/session`)
      .flush({ valida: true, login: 'vendedor', nome: 'Vendedor', papel: 'VENDEDOR', expiraEm: '' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[href="/home.html/usuarios"]')).toBeNull();
    TestBed.inject(HttpTestingController).verify();
  });

  it('informa falha ao carregar o nome', () => {
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne(`${AUTH_API_BASE_URL}/auth/session`)
      .flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent)
      .toContain('Não foi possível carregar o nome do usuário.');
    TestBed.inject(HttpTestingController).verify();
  });

  it('navigates to the login page when signing out', () => {
    const authService = TestBed.inject(AuthService);
    authService.storeToken({
      accessToken: 'jwt-example',
      tokenType: 'Bearer',
      expiresIn: 3600,
    });
    const navigateByUrl = vi
      .spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true);

    component.logout();

    expect(authService.isAuthenticated()).toBe(false);
    expect(navigateByUrl).toHaveBeenCalledWith('/');
  });
});

describe('Home settings navigation', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter(routes),
        { provide: ConfiguracaoService, useValue: { listar: () => of([]) } },
        { provide: ClienteService, useValue: { listar: () => of([]) } },
      ],
    });
    vi.spyOn(TestBed.inject(AuthService), 'session').mockReturnValue(
      of({ valida: true, login: 'teste', nome: 'Teste', papel: 'ADMIN', expiraEm: '' }),
    );
  });

  afterEach(() => {
    TestBed.inject(AuthService).logout();
  });

  it('opens the settings page from the gear next to Sair', async () => {
    TestBed.inject(AuthService).storeToken({
      accessToken: 'jwt-example',
      tokenType: 'Bearer',
      expiresIn: 3600,
    });
    const harness = await RouterTestingHarness.create('/home.html');
    const link = harness.routeNativeElement?.querySelector<HTMLAnchorElement>(
      'a[aria-label="Configurações do sistema"]',
    );

    expect(link?.nextElementSibling?.textContent?.trim()).toBe('Sair');
    expect(link?.querySelector('i.bi-gear[aria-hidden="true"]')).not.toBeNull();
    link?.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/home.html/configuracoes');
    expect(harness.routeNativeElement?.textContent).toContain('Configurações do Sistema');
    expect(link?.classList.contains('active')).toBe(true);
  });

  it('requires authentication to open settings directly', async () => {
    TestBed.inject(AuthService).logout();
    const harness = await RouterTestingHarness.create('/home.html/configuracoes');

    expect(TestBed.inject(Router).url).toBe('/');
    expect(harness.routeNativeElement?.querySelector('app-configuracoes')).toBeNull();
  });
});
