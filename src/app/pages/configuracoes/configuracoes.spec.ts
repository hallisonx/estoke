import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Configuracao } from '../../models/configuracao.model';
import { AUTH_API_BASE_URL } from '../../services/auth.service';
import { Configuracoes } from './configuracoes';

describe('Configuracoes', () => {
  let fixture: ComponentFixture<Configuracoes>;
  let component: Configuracoes;
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Configuracoes],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Configuracoes);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('loads and saves configurations', async () => {
    fixture.detectChanges();
    const initialRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/configuracoes`);
    expect(initialRequest.request.method).toBe('GET');
    initialRequest.flush([]);
    await fixture.whenStable();

    component.formulario = {
      chave: 'nome_empresa',
      valor: 'IZA SCRUBS',
      descricao: 'Nome da empresa',
      ativo: true,
    };

    const saving = component.salvar();
    const createRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/configuracoes`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual({
      chave: 'nome_empresa',
      valor: 'IZA SCRUBS',
      descricao: 'Nome da empresa',
      ativo: true,
    });
    createRequest.flush(null);

    const refreshRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/configuracoes`);
    expect(refreshRequest.request.method).toBe('GET');
    refreshRequest.flush([
      {
        id: 1,
        chave: 'nome_empresa',
        valor: 'IZA SCRUBS',
        descricao: 'Nome da empresa',
        ativo: true,
        criadoEm: '2024-01-01T10:00:00',
        atualizadoEm: '2024-01-01T10:00:00',
      },
    ]);
    await saving;
    fixture.detectChanges();

    expect(component.mensagemSucesso()).toBe('Configuração cadastrada com sucesso.');
    expect(component.configuracoes()).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('nome_empresa');
    expect(fixture.nativeElement.textContent).toContain('IZA SCRUBS');
    expect(fixture.nativeElement.querySelector('thead th').textContent.trim()).toBe('Chave');
    expect(
      fixture.nativeElement.querySelector('tbody td .actions-cell'),
    ).not.toBeNull();
    expect(fixture.nativeElement.querySelector('input[name="ativo"]').checked).toBe(true);
    expect(
      fixture.nativeElement.querySelector('button[aria-label="Editar configuração nome_empresa"]'),
    ).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.edit-button svg[aria-hidden="true"]')).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector(
        'button[aria-label="Excluir configuração nome_empresa"]',
      ),
    ).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.delete-button svg[aria-hidden="true"]')).not.toBeNull();
  });

  it('fills the form and updates the selected configuration', async () => {
    fixture.detectChanges();
    const listRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/configuracoes`);
    listRequest.flush([
      {
        id: 1,
        chave: 'nome_empresa',
        valor: 'IZA SCRUBS',
        descricao: 'Nome da empresa',
        ativo: true,
        criadoEm: '2024-01-01T10:00:00',
        atualizadoEm: '2024-01-01T10:00:00',
      },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.edit-button').click();
    expect(component.editandoId()).toBe(1);
    expect(component.formulario).toEqual({
      chave: 'nome_empresa',
      valor: 'IZA SCRUBS',
      descricao: 'Nome da empresa',
      ativo: true,
    });

    const ativoCheckbox = fixture.nativeElement.querySelector(
      'input[name="ativo"]',
    ) as HTMLInputElement;
    expect(ativoCheckbox.checked).toBe(true);
    ativoCheckbox.click();
    fixture.detectChanges();
    expect(component.formulario.ativo).toBe(false);

    component.formulario.valor = 'IZA SCRUBS LTDA';
    const saving = component.salvar();
    const updateRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/configuracoes/1`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual({
      chave: 'nome_empresa',
      valor: 'IZA SCRUBS LTDA',
      descricao: 'Nome da empresa',
      ativo: false,
    });
    updateRequest.flush(null);

    const refreshRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/configuracoes`);
    refreshRequest.flush([
      {
        id: 1,
        chave: 'nome_empresa',
        valor: 'IZA SCRUBS LTDA',
        descricao: 'Nome da empresa',
        ativo: false,
        criadoEm: '2024-01-01T10:00:00',
        atualizadoEm: '2024-01-02T10:00:00',
      },
    ]);
    await saving;

    expect(component.editandoId()).toBeNull();
    expect(component.mensagemSucesso()).toBe('Configuração atualizada com sucesso.');
  });

  it('validates required fields', () => {
    component.formulario.chave = '';
    component.formulario.valor = 'valor';

    component.salvar().then(() => {
      expect(component.mensagemErro()).toBe('A chave é obrigatória.');
    });
  });

  it('validates valor field is required', () => {
    component.formulario.chave = 'chave';
    component.formulario.valor = '';

    component.salvar().then(() => {
      expect(component.mensagemErro()).toBe('O valor é obrigatório.');
    });
  });

  it('validates chave length', () => {
    component.formulario.chave = 'a'.repeat(101);
    component.formulario.valor = 'valor';

    component.salvar().then(() => {
      expect(component.mensagemErro()).toBe('A chave não pode ter mais de 100 caracteres.');
    });
  });

  it('validates valor length', () => {
    component.formulario.chave = 'chave';
    component.formulario.valor = 'a'.repeat(1001);

    component.salvar().then(() => {
      expect(component.mensagemErro()).toBe('O valor não pode ter mais de 1000 caracteres.');
    });
  });

  it('cancels configuration deletion when the user chooses Não', async () => {
    fixture.detectChanges();
    const listRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/configuracoes`);
    listRequest.flush([
      {
        id: 1,
        chave: 'nome_empresa',
        valor: 'IZA SCRUBS',
        descricao: 'Nome da empresa',
        ativo: true,
        criadoEm: '2024-01-01T10:00:00',
        atualizadoEm: '2024-01-01T10:00:00',
      },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.delete-button').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Deseja realmente excluir a configuração "nome_empresa"?',
    );

    fixture.nativeElement.querySelector('.confirmation-actions .secondary-button').click();
    fixture.detectChanges();

    expect(component.configuracaoParaExcluir()).toBeNull();
    httpTesting.expectNone(`${AUTH_API_BASE_URL}/configuracoes/1`);
  });

  it('deletes the configuration after the user confirms', async () => {
    const configuracao: Configuracao = {
      id: 1,
      chave: 'nome_empresa',
      valor: 'IZA SCRUBS',
      descricao: 'Nome da empresa',
      ativo: true,
      criadoEm: '2024-01-01T10:00:00',
      atualizadoEm: '2024-01-01T10:00:00',
    };
    fixture.detectChanges();
    const listRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/configuracoes`);
    listRequest.flush([configuracao]);
    await fixture.whenStable();

    component.solicitarExclusao(configuracao);
    const deleting = component.confirmarExclusao();
    const deleteRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/configuracoes/1`);
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);

    const refreshRequest = httpTesting.expectOne(`${AUTH_API_BASE_URL}/configuracoes`);
    refreshRequest.flush([{ ...configuracao, ativo: false }]);
    await deleting;

    expect(component.configuracoes()).toEqual([{ ...configuracao, ativo: false }]);
    expect(component.configuracaoParaExcluir()).toBeNull();
    expect(component.mensagemSucesso()).toBe('Configuração excluída com sucesso.');
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('tbody tr').classList.contains('configuracao-inativa'),
    ).toBe(true);
    expect(fixture.nativeElement.querySelector('.delete-button').disabled).toBe(true);
  });
});
