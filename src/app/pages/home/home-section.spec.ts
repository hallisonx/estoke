import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { routes } from '../../app.routes';
import { Cliente } from '../../models/cliente.model';
import { AUTH_API_BASE_URL, AuthService } from '../../services/auth.service';
import { ClienteService } from '../../services/cliente.service';
import { HomeSection } from './home-section';

describe('Aniversariantes na página inicial', () => {
  const hoje = new Date();
  const mesDia = `${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  const cliente: Cliente = {
    id: 7, nome: 'Maria', cpf: '12345678900', dataNascimento: `1990-${mesDia}`,
    enderecoResidencial: 'Rua A', enderecoTrabalho: '', telefone: '83999999999', email: null,
    ativo: true, dataCadastro: '2026-01-01',
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lista apenas aniversariantes ativos e abre o cadastro selecionado', async () => {
    const outroMes = String(hoje.getMonth() === 11 ? 1 : hoje.getMonth() + 2).padStart(2, '0');
    const clientes = [
      cliente,
      { ...cliente, id: 8, nome: 'Ana', dataNascimento: `2000-${mesDia}T00:00:00` },
      { ...cliente, id: 9, nome: 'Inativo', ativo: false },
      { ...cliente, id: 10, nome: 'Outro dia', dataNascimento: `1990-${outroMes}-01` },
      { ...cliente, id: 11, nome: 'Sem data', dataNascimento: '' },
    ];
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter(routes),
        { provide: ClienteService, useValue: { listar: () => of(clientes) } },
      ],
    });
    const auth = TestBed.inject(AuthService);
    auth.storeToken({ accessToken: 'token', tokenType: 'Bearer', expiresIn: 3600 });
    vi.spyOn(auth, 'session').mockReturnValue(
      of({ valida: true, login: 'vendedor', nome: 'Vendedor', papel: 'VENDEDOR', expiraEm: '' }),
    );
    const harness = await RouterTestingHarness.create('/home.html');
    harness.detectChanges();
    const links = harness.routeNativeElement?.querySelectorAll<HTMLAnchorElement>('.aniversariantes a');
    expect(Array.from(links ?? []).map((link) => link.textContent?.trim())).toEqual(['Maria', 'Ana']);
    expect(links?.[0].getAttribute('href')).toBe('/home.html/clientes/7');

    links?.[0].click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/home.html/clientes/7');
    expect(harness.routeNativeElement?.querySelector('h3')?.textContent?.trim()).toBe('Editar cliente');
    expect(harness.routeNativeElement?.querySelector<HTMLInputElement>('input[name="nome"]')?.value).toBe('Maria');
    auth.logout();
  });

  it('habilita o envio de e-mail apenas para quem tem e-mail e informa o resultado', () => {
    const enviarEmailAniversario = vi.fn().mockReturnValueOnce(throwError(() => new HttpErrorResponse({
      status: 503, error: { mensagem: 'Envio de e-mail não configurado.' },
    }))).mockReturnValue(of(undefined));
    TestBed.configureTestingModule({
      imports: [HomeSection],
      providers: [provideRouter([]), {
        provide: ClienteService,
        useValue: {
          listar: () => of([cliente, { ...cliente, id: 8, nome: 'Ana', email: 'ana@example.com' }]),
          enviarEmailAniversario,
        },
      }],
    });
    const fixture = TestBed.createComponent(HomeSection);
    fixture.detectChanges();
    const botoes = fixture.nativeElement.querySelectorAll('button.email-aniversario') as NodeListOf<HTMLButtonElement>;
    expect(botoes[0].disabled).toBe(true);
    expect(botoes[1].disabled).toBe(false);
    expect(botoes[1].querySelector('i.bi-tags')).not.toBeNull();

    botoes[1].click();
    fixture.detectChanges();
    expect(enviarEmailAniversario).toHaveBeenCalledWith(8);
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent)
      .toContain('Envio de e-mail não configurado.');

    botoes[1].click();
    fixture.detectChanges();
    expect(enviarEmailAniversario).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain('E-mail enviado para Ana.');
    expect(botoes[1].querySelector('i.bi-check2')).not.toBeNull();
  });

  it('exibe mensagem quando não há aniversariantes', async () => {
    TestBed.configureTestingModule({
      imports: [HomeSection],
      providers: [provideRouter([]), { provide: ClienteService, useValue: { listar: () => of([]) } }],
    });
    const fixture = TestBed.createComponent(HomeSection);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nenhum cliente faz aniversário hoje.');
  });

  it('informa cliente inexistente e abre outro cadastro ao mudar o endereço', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideRouter(routes),
        { provide: ClienteService, useValue: { listar: () => of([cliente]) } },
      ],
    });
    const auth = TestBed.inject(AuthService);
    auth.storeToken({ accessToken: 'token', tokenType: 'Bearer', expiresIn: 3600 });
    vi.spyOn(auth, 'session').mockReturnValue(
      of({ valida: true, login: 'vendedor', nome: 'Vendedor', papel: 'VENDEDOR', expiraEm: '' }),
    );
    const harness = await RouterTestingHarness.create('/home.html/clientes/999');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Cliente não encontrado.');
    expect(harness.routeNativeElement?.querySelector('.cliente-form')).toBeNull();

    await harness.navigateByUrl('/home.html/clientes/7');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector<HTMLInputElement>('input[name="nome"]')?.value).toBe('Maria');
    auth.logout();
  });

  it('permite tentar novamente quando falha ao abrir um cadastro', async () => {
    const listar = vi.fn()
      .mockReturnValueOnce(throwError(() => new Error('Falha de conexão')))
      .mockReturnValue(of([cliente]));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideRouter(routes),
        { provide: ClienteService, useValue: { listar } },
      ],
    });
    const auth = TestBed.inject(AuthService);
    auth.storeToken({ accessToken: 'token', tokenType: 'Bearer', expiresIn: 3600 });
    vi.spyOn(auth, 'session').mockReturnValue(
      of({ valida: true, login: 'vendedor', nome: 'Vendedor', papel: 'VENDEDOR', expiraEm: '' }),
    );
    const harness = await RouterTestingHarness.create('/home.html/clientes/7');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Não foi possível consultar os clientes.');
    expect(harness.routeNativeElement?.querySelector('.cliente-form')).toBeNull();

    harness.routeNativeElement?.querySelector<HTMLButtonElement>('.page-header button')?.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector<HTMLInputElement>('input[name="nome"]')?.value).toBe('Maria');
    auth.logout();
  });

  it('informa falha ao consultar clientes', () => {
    TestBed.configureTestingModule({
      imports: [HomeSection],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(HomeSection);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne(`${AUTH_API_BASE_URL}/clientes`)
      .flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent)
      .toContain('Não foi possível carregar os aniversariantes.');
    TestBed.inject(HttpTestingController).verify();
  });
});
