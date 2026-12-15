import type { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import type { CanActivateFn} from '@angular/router';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';

import { environment } from '../../environments/environment';

import { ApiService } from './api.service';
import { SesionService } from './sesion.service';

const conToken = (req: HttpRequest<unknown>, token: string) =>
  req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });

/**
 * Agrega el token a cada petición al backend. Si el backend responde 401 (token vencido,
 * dura 15 min), renueva la sesión con el refresh token una vez y repite la petición;
 * si tampoco se puede, cierra la sesión y regresa al login.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const sesion = inject(SesionService);
  const api = inject(ApiService);
  const router = inject(Router);

  const esBackend = req.url.startsWith(environment.apiUrl);
  const esAuth = req.url.includes('/api/auth/');
  const token = sesion.accessToken;
  if (!esBackend || esAuth || !token) return next(req);

  return next(conToken(req, token)).pipe(
    catchError((err: unknown) => {
      const refresh = sesion.refreshToken;
      if (!(err instanceof HttpErrorResponse) || err.status !== 401 || !refresh) return throwError(() => err);
      return api.refrescar(refresh).pipe(
        switchMap((s) => next(conToken(req, s.accessToken))),
        catchError((e: unknown) => {
          sesion.cerrar();
          router.navigate(['/home']);
          return throwError(() => e);
        }),
      );
    }),
  );
};

/** Protege las pantallas que requieren sesión. */
export const sesionGuard: CanActivateFn = () => {
  const sesion = inject(SesionService);
  return sesion.activa() ? true : inject(Router).createUrlTree(['/home']);
};
