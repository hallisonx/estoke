import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Configuracao, NovaConfiguracao } from '../models/configuracao.model';
import { AUTH_API_BASE_URL } from './auth.service';

@Injectable({
  providedIn: 'root',
})
export class ConfiguracaoService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${AUTH_API_BASE_URL}/configuracoes`;

  listar(): Observable<Configuracao[]> {
    return this.http.get<Configuracao[]>(this.endpoint);
  }

  obterPorChave(chave: string): Observable<Configuracao> {
    return this.http.get<Configuracao>(`${this.endpoint}/chave/${chave}`);
  }

  salvar(configuracao: NovaConfiguracao): Observable<void> {
    return this.http.post<void>(this.endpoint, configuracao);
  }

  atualizar(id: number, configuracao: NovaConfiguracao): Observable<void> {
    return this.http.put<void>(`${this.endpoint}/${id}`, configuracao);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
