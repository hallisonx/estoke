import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const adminGuard: CanActivateFn = () => {
  const router = inject(Router);
  const inicio = router.createUrlTree(['/home.html']);
  if (!isPlatformBrowser(inject(PLATFORM_ID))) {
    return inicio;
  }
  return inject(AuthService).session().pipe(
    map((sessao) => sessao.valida && sessao.papel === 'ADMIN' ? true : inicio),
    catchError((error: unknown) => {
      console.error('Não foi possível verificar o acesso de administrador.', error);
      return of(inicio);
    }),
  );
};
