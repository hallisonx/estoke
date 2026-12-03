import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Cliente } from '../../models/cliente.model';
import { ClienteService } from '../../services/cliente.service';

@Component({
  selector: 'app-home-section',
  imports: [RouterLink],
  styleUrl: './home-section.css',
  templateUrl: './home-section.html',
})
export class HomeSection implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly clientesService = inject(ClienteService);
  private readonly destroyRef = inject(DestroyRef);
  readonly title = this.route.snapshot.data['title'] as string;
  readonly description = this.route.snapshot.data['description'] as
    | string
    | undefined;
  readonly aniversariantes = signal<Cliente[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal('');

  ngOnInit(): void {
    this.clientesService.listar().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (clientes) => {
        const hoje = new Date();
        const mesDia = `${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
        this.aniversariantes.set(clientes.filter((cliente) =>
          cliente.ativo &&
          typeof cliente.dataNascimento === 'string' &&
          /^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(cliente.dataNascimento) &&
          cliente.dataNascimento.slice(5, 10) === mesDia,
        ));
        this.carregando.set(false);
      },
      error: () => {
        this.erro.set('Não foi possível carregar os aniversariantes.');
        this.carregando.set(false);
      },
    });
  }
}
