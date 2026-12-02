import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AUTH_API_BASE_URL } from '../../services/auth.service';
import { Usuarios } from './usuarios';

describe('Usuarios', () => {
  let fixture: ComponentFixture<Usuarios>;
  let component: Usuarios;
  let httpTesting: HttpTestingController;
  const usuario = { id: 7, nome: 'Maria Silva', login: 'maria', papel: 'ADMIN', ativo: true };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Usuarios],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Usuarios);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    httpTesting.expectOne(`${AUTH_API_BASE_URL}/usuarios`).flush([]);
    await fixture.whenStable();
  });

  afterEach(() => httpTesting.verify());

  it('starts with the seller role selected', () => {
    fixture.detectChanges();
    expect(component.formulario.papel).toBe('VENDEDOR');
    const select = fixture.nativeElement.querySelector('select[name="papel"]') as HTMLSelectElement;
    expect(select.selectedOptions[0]?.textContent?.trim()).toBe('Vendedor');
  });

  it('creates a user with the default role and refreshes the list', async () => {
    component.formulario = { ...component.formulario, nome: ' Maria Silva ', login: 'maria', senha: 'segredo' };

    const saving = component.salvar();
    const create = httpTesting.expectOne(`${AUTH_API_BASE_URL}/usuarios`);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual({
      nome: 'Maria Silva',
      login: 'maria',
      senha: 'segredo',
      papel: 'VENDEDOR',
      ativo: true,
    });
    create.flush(usuario);
    await Promise.resolve();
    httpTesting.expectOne(`${AUTH_API_BASE_URL}/usuarios`).flush([usuario]);
    await saving;

    expect(component.mensagemSucesso()).toBe('Usuário cadastrado com sucesso.');
    expect(component.usuarios()).toHaveLength(1);
  });

  it('requires a password only when creating', async () => {
    component.formulario = { ...component.formulario, nome: 'Maria', login: 'maria' };
    await component.salvar();
    expect(component.mensagemErro()).toContain('senha');
    httpTesting.expectNone(`${AUTH_API_BASE_URL}/usuarios`);

    component.editar({ ...usuario, papel: 'ADMIN' });
    expect(component.formulario.senha).toBe('');
    const saving = component.salvar();
    const update = httpTesting.expectOne(`${AUTH_API_BASE_URL}/usuarios/7`);
    expect(update.request.method).toBe('PUT');
    expect(update.request.body.papel).toBe('ADMIN');
    update.flush(usuario);
    await Promise.resolve();
    httpTesting.expectOne(`${AUTH_API_BASE_URL}/usuarios`).flush([usuario]);
    await saving;
  });

  it('confirms before deleting and shows API errors', async () => {
    component.solicitarExclusao({ ...usuario, papel: 'ADMIN' });
    expect(component.usuarioParaExcluir()?.id).toBe(7);

    const deleting = component.confirmarExclusao();
    httpTesting.expectOne(`${AUTH_API_BASE_URL}/usuarios/7`).flush(
      { mensagem: 'Você não pode excluir o seu próprio usuário.' },
      { status: 400, statusText: 'Bad Request' } satisfies Partial<HttpErrorResponse>,
    );
    await deleting;

    expect(component.mensagemErro()).toBe('Você não pode excluir o seu próprio usuário.');
    expect(component.usuarioParaExcluir()).toBeNull();
  });
});
