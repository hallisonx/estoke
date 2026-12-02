import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Configuracao } from '../models/configuracao.model';
import { AUTH_API_BASE_URL } from './auth.service';
import { ConfiguracaoService } from './configuracao.service';

describe('ConfiguracaoService', () => {
  let service: ConfiguracaoService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ConfiguracaoService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ConfiguracaoService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should list all configurations', () => {
    const mockConfigs: Configuracao[] = [
      {
        id: 1,
        chave: 'nome_empresa',
        valor: 'IZA SCRUBS',
        descricao: 'Nome da empresa',
        ativo: true,
        criadoEm: '2024-01-01T10:00:00',
        atualizadoEm: '2024-01-01T10:00:00',
      },
      {
        id: 2,
        chave: 'cnpj_empresa',
        valor: '12.345.678/0001-90',
        descricao: 'CNPJ da empresa',
        ativo: true,
        criadoEm: '2024-01-01T10:00:00',
        atualizadoEm: '2024-01-01T10:00:00',
      },
    ];

    service.listar().subscribe((configs) => {
      expect(configs).toEqual(mockConfigs);
      expect(configs).toHaveLength(2);
    });

    const req = httpTesting.expectOne(`${AUTH_API_BASE_URL}/configuracoes`);
    expect(req.request.method).toBe('GET');
    req.flush(mockConfigs);
  });

  it('should get configuration by key', () => {
    const mockConfig: Configuracao = {
      id: 1,
      chave: 'nome_empresa',
      valor: 'IZA SCRUBS',
      descricao: 'Nome da empresa',
      ativo: true,
      criadoEm: '2024-01-01T10:00:00',
      atualizadoEm: '2024-01-01T10:00:00',
    };

    service.obterPorChave('nome_empresa').subscribe((config) => {
      expect(config).toEqual(mockConfig);
      expect(config.chave).toBe('nome_empresa');
      expect(config.valor).toBe('IZA SCRUBS');
    });

    const req = httpTesting.expectOne(`${AUTH_API_BASE_URL}/configuracoes/chave/nome_empresa`);
    expect(req.request.method).toBe('GET');
    req.flush(mockConfig);
  });

  it('should save new configuration', () => {
    const novaConfig = {
      chave: 'email_empresa',
      valor: 'contato@izascrubs.com',
      descricao: 'Email de contato da empresa',
      ativo: true,
    };

    service.salvar(novaConfig).subscribe();

    const req = httpTesting.expectOne(`${AUTH_API_BASE_URL}/configuracoes`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(novaConfig);
    req.flush(null);
  });

  it('should update configuration', () => {
    const configAtualizada = {
      chave: 'nome_empresa',
      valor: 'IZA SCRUBS LTDA',
      descricao: 'Nome da empresa atualizado',
      ativo: true,
    };

    service.atualizar(1, configAtualizada).subscribe();

    const req = httpTesting.expectOne(`${AUTH_API_BASE_URL}/configuracoes/1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(configAtualizada);
    req.flush(null);
  });

  it('should delete configuration', () => {
    service.excluir(1).subscribe();

    const req = httpTesting.expectOne(`${AUTH_API_BASE_URL}/configuracoes/1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
