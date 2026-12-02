import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { routes } from '../../app.routes';
import { AuthService } from '../../services/auth.service';
import { ConfiguracaoService } from '../../services/configuracao.service';
import { Home } from './home';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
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
      ],
    });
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
    expect(link?.querySelector('svg')).not.toBeNull();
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
