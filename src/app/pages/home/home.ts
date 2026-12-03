import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home implements OnInit {
  private readonly authService = inject(AuthService);
  readonly nomeUsuario = signal('');
  readonly erroSessao = signal('');
  readonly papel = this.authService.papel;
  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.authService.session().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (sessao) => {
        if (typeof sessao.nome === 'string' && sessao.nome.trim()) {
          this.nomeUsuario.set(sessao.nome);
        } else {
          this.erroSessao.set('Não foi possível carregar o nome do usuário.');
        }
      },
      error: () => this.erroSessao.set('Não foi possível carregar o nome do usuário.'),
    });
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigateByUrl('/');
  }
}
