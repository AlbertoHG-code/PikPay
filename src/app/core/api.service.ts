import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable} from 'rxjs';
import { of, switchMap, takeWhile, tap, timer } from 'rxjs';

import { environment } from '../../environments/environment';

import type {
  Cobro, Comercio, Cuenta, ErrorApi, Identificacion, MetodoIdentificacion,
  PagoSolicitado, Sesion, Transaccion, Usuario,
} from './modelos';
import { SesionService } from './sesion.service';

/** Todas las llamadas al backend Pago Express pasan por aquí. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly sesion = inject(SesionService);
  private readonly url = environment.apiUrl;
  private comercioCache: Comercio | null = null;

  // ------------------------------------------------------------------ sesión

  login(email: string, password: string): Observable<Sesion> {
    return this.http.post<Sesion>(`${this.url}/api/auth/login`, { email, password })
      .pipe(tap((s) => this.iniciar(s)));
  }

  /**
   * En PikPay cualquier usuario puede pagar y cobrar, así que se registra con el rol
   * COMERCIANTE del backend (que también puede pagar).
   */
  registrar(datos: { nombre: string; apellidos: string; email: string; telefono: string; password: string }): Observable<Sesion> {
    return this.http.post<Sesion>(`${this.url}/api/auth/registro`, { ...datos, rol: 'COMERCIANTE' })
      .pipe(tap((s) => this.iniciar(s)));
  }

  refrescar(refreshToken: string): Observable<Sesion> {
    return this.http.post<Sesion>(`${this.url}/api/auth/refresh`, { refreshToken })
      .pipe(tap((s) => this.sesion.guardar(s)));
  }

  logout(): Observable<void> {
    const refreshToken = this.sesion.refreshToken;
    this.sesion.cerrar();
    this.comercioCache = null;
    return refreshToken
      ? this.http.post<void>(`${this.url}/api/auth/logout`, { refreshToken })
      : of(undefined);
  }

  yo(): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.url}/api/usuarios/me`);
  }

  /** Actualiza nombre, apellidos y correo; la sesión guardada se actualiza con la respuesta. */
  actualizarPerfil(nombre: string, apellidos: string, email: string): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.url}/api/usuarios/me`, { nombre, apellidos, email }).pipe(
      tap((u) => this.sesion.actualizarUsuario(u)),
    );
  }

  /** Cambia la contraseña. El backend cierra las sesiones de otros dispositivos, no la de este. */
  cambiarPassword(actual: string, nueva: string): Observable<void> {
    return this.http.put<void>(`${this.url}/api/usuarios/me/password`,
      { actual, nueva, refreshToken: this.sesion.refreshToken });
  }

  private iniciar(s: Sesion): void {
    this.comercioCache = null;
    this.sesion.guardar(s);
  }

  // ------------------------------------------------------------------ comercio y cuentas

  /** Comercio del usuario; si aún no tiene, se crea con su nombre (la primera vez que cobra). */
  miComercio(): Observable<Comercio> {
    if (this.comercioCache) return of(this.comercioCache);
    return this.http.get<Comercio[]>(`${this.url}/api/comercios`).pipe(
      switchMap((lista) => {
        if (lista.length > 0) return of(lista[0]);
        const u = this.sesion.usuario();
        const nombre = u ? `${u.nombre} ${u.apellidos}`.trim() : 'Mi negocio';
        return this.http.post<Comercio>(`${this.url}/api/comercios`, { nombreComercial: nombre });
      }),
      tap((c) => (this.comercioCache = c)),
    );
  }

  cuentas(): Observable<Cuenta[]> {
    return this.miComercio().pipe(
      switchMap((c) => this.http.get<Cuenta[]>(`${this.url}/api/comercios/${c.id}/cuentas`)),
    );
  }

  agregarCuenta(clabe: string, titular: string, alias?: string): Observable<Cuenta> {
    return this.miComercio().pipe(
      switchMap((c) => this.http.post<Cuenta>(`${this.url}/api/comercios/${c.id}/cuentas`,
        { clabe, titular, entidad: 'PERSON', alias: alias || undefined })),
    );
  }

  // ------------------------------------------------------------------ cobrar

  crearCobro(importe: number, concepto: string): Observable<Cobro> {
    return this.miComercio().pipe(
      switchMap((c) => this.http.post<Cobro>(`${this.url}/api/cobros`, { comercioId: c.id, importe, concepto })),
    );
  }

  cobro(id: string): Observable<Cobro> {
    return this.http.get<Cobro>(`${this.url}/api/cobros/${id}`);
  }

  cancelarCobro(id: string): Observable<Cobro> {
    return this.http.post<Cobro>(`${this.url}/api/cobros/${id}/cancelar`, {});
  }

  /**
   * Consulta el cobro cada 3 s hasta que termina (PAGADO, EXPIRADO o CANCELADO).
   * Emite cada estado intermedio para que la pantalla se actualice.
   */
  esperarCobro(id: string, cadaMs = 3000): Observable<Cobro> {
    const finales = ['PAGADO', 'EXPIRADO', 'CANCELADO'];
    return timer(0, cadaMs).pipe(
      switchMap(() => this.cobro(id)),
      takeWhile((c) => !finales.includes(c.estado), true),
    );
  }

  // ------------------------------------------------------------------ pagar

  identificar(metodo: MetodoIdentificacion, valor: string): Observable<Identificacion> {
    const params = new HttpParams().set('metodo', metodo).set('valor', valor);
    return this.http.get<Identificacion>(`${this.url}/api/cobros/identificar`, { params });
  }

  solicitarPago(cobroId: string, metodo: MetodoIdentificacion, valor: string, claveIdempotencia: string): Observable<PagoSolicitado> {
    return this.http.post<PagoSolicitado>(`${this.url}/api/cobros/${cobroId}/solicitar-pago`,
      { metodo, valor, claveIdempotencia });
  }

  transacciones(limite = 20): Observable<Transaccion[]> {
    return this.http.get<Transaccion[]>(`${this.url}/api/transacciones`, { params: { limite } });
  }

  // ------------------------------------------------------------------ simulador (solo desarrollo)

  simularAprobacionPush(cobroId: string): Observable<unknown> {
    return this.http.post(`${this.url}/api/simulador/cobros/${cobroId}/aprobar-push`, {});
  }

  simularPagoQr(cobroId: string): Observable<unknown> {
    return this.http.post(`${this.url}/api/simulador/cobros/${cobroId}/pagar-qr`, {});
  }
}

/** Texto para mostrar al usuario a partir de un error HTTP del backend. */
export function mensajeError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'No hay conexión con el servidor. ¿Está encendido el backend?';
    const cuerpo = err.error as Partial<ErrorApi> | null;
    if (cuerpo?.codigo === 'DATOS_INVALIDOS' && cuerpo.detalles?.['campos']) {
      return Object.values(cuerpo.detalles['campos'] as Record<string, string>).join('\n');
    }
    if (cuerpo?.mensaje) return cuerpo.mensaje;
  }
  return 'Ocurrió un error inesperado.';
}

/** Código de error del backend (p. ej. "SIN_CUENTA"), o null. */
export function codigoError(err: unknown): string | null {
  return err instanceof HttpErrorResponse ? ((err.error as Partial<ErrorApi> | null)?.codigo ?? null) : null;
}

/** Identificador único para la clave de idempotencia de un pago. */
export function nuevaClave(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

