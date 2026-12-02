import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AUTH_API_BASE_URL } from './auth.service';
import { UsuarioService } from './usuario.service';
import { NovoUsuario } from '../models/usuario.model';

describe('UsuarioService', () => {
  let service: UsuarioService;
  let httpTesting: HttpTestingController;
  const novoUsuario: NovoUsuario = {
    nome: 'Maria Silva',
    login: 'maria',
    senha: 'segredo',
    papel: 'VENDEDOR',
    ativo: true,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UsuarioService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('lists, creates, updates and deletes users', () => {
    service.listar().subscribe();
    const list = httpTesting.expectOne(`${AUTH_API_BASE_URL}/usuarios`);
    expect(list.request.method).toBe('GET');
    list.flush([]);

    service.criar(novoUsuario).subscribe();
    const create = httpTesting.expectOne(`${AUTH_API_BASE_URL}/usuarios`);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual(novoUsuario);
    create.flush({});

    service.atualizar(3, novoUsuario).subscribe();
    const update = httpTesting.expectOne(`${AUTH_API_BASE_URL}/usuarios/3`);
    expect(update.request.method).toBe('PUT');
    update.flush({});

    service.excluir(3).subscribe();
    const remove = httpTesting.expectOne(`${AUTH_API_BASE_URL}/usuarios/3`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });
});
