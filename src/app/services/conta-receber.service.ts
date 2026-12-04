import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AUTH_API_BASE_URL } from './auth.service';

export interface ContaReceber {
  vendaId: number;
  numero: string;
  clienteId: number;
  clienteNome: string;
  dataVenda: string;
  valorTotal: number;
  valorPago: number;
  valorPendente: number;
}

@Injectable({ providedIn: 'root' })
export class ContaReceberService {
  private readonly http = inject(HttpClient);

  listar(): Observable<ContaReceber[]> {
    return this.http.get<ContaReceber[]>(`${AUTH_API_BASE_URL}/contas-a-receber`);
  }
}
