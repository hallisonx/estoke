import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { NovaVenda, NovoPagamento, PaginaVendas, StatusVenda, Venda } from '../models/venda.model';
import { AUTH_API_BASE_URL } from './auth.service';

export interface FiltrosVenda {
  numero: string;
  cliente: string;
  inicio: string;
  fim: string;
  status: StatusVenda | '';
  pagina: number;
}

@Injectable({ providedIn: 'root' })
export class VendaService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${AUTH_API_BASE_URL}/vendas`;

  listar(filtros: FiltrosVenda): Observable<PaginaVendas> {
    let params = new HttpParams().set('pagina', filtros.pagina);
    for (const campo of ['numero', 'cliente', 'inicio', 'fim', 'status'] as const) {
      if (filtros[campo]) params = params.set(campo, filtros[campo]);
    }
    return this.http.get<PaginaVendas>(this.endpoint, { params });
  }

  buscar(id: number): Observable<Venda> {
    return this.http.get<Venda>(`${this.endpoint}/${id}`);
  }

  criar(venda: NovaVenda): Observable<Venda> {
    return this.http.post<Venda>(this.endpoint, venda);
  }

  atualizar(id: number, venda: NovaVenda): Observable<Venda> {
    return this.http.put<Venda>(`${this.endpoint}/${id}`, venda);
  }

  finalizar(id: number): Observable<Venda> {
    return this.http.patch<Venda>(`${this.endpoint}/${id}/finalizar`, {});
  }

  cancelar(id: number): Observable<Venda> {
    return this.http.patch<Venda>(`${this.endpoint}/${id}/cancelar`, {});
  }

  adicionarPagamento(id: number, pagamento: NovoPagamento): Observable<Venda> {
    return this.http.post<Venda>(`${this.endpoint}/${id}/pagamentos`, pagamento);
  }

  confirmarPagamento(id: number, pagamentoId: number): Observable<Venda> {
    return this.http.patch<Venda>(`${this.endpoint}/${id}/pagamentos/${pagamentoId}/confirmar`, {});
  }
}
