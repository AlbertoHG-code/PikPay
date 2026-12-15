import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { environment } from '../../environments/environment';

import { ApiService, mensajeError } from './api.service';
import { authInterceptor } from './auth';
import type { Sesion } from './modelos';
import { SesionService } from './sesion.service';

const URL = environment.apiUrl;
const sesionFalsa = (token: string): Sesion => ({
  accessToken: token, tokenType: 'Bearer', accessTokenExpira: '', refreshToken: 'r-' + token,
  usuario: { id: 'u1', nombre: 'María', apellidos: 'López', email: 'm@x.mx', telefono: '+522221111111', rol: 'COMERCIANTE', estado: 'ACTIVO' },
});

describe('ApiService e interceptor', () => {
  let api: ApiService;
  let http: HttpTestingController;
  let sesion: SesionService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
    sesion = TestBed.inject(SesionService);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('login guarda la sesión', () => {
    api.login('m@x.mx', 'Prueba123!').subscribe();
    http.expectOne(`${URL}/api/auth/login`).flush(sesionFalsa('t1'));
    expect(sesion.activa()).toBe(true);
    expect(sesion.usuario()?.nombre).toBe('María');
  });

  it('el registro usa el rol COMERCIANTE (cualquier usuario puede pagar y cobrar)', () => {
    api.registrar({ nombre: 'A', apellidos: 'B', email: 'a@b.mx', telefono: '2221234567', password: 'x' }).subscribe();
    const req = http.expectOne(`${URL}/api/auth/registro`);
    expect(req.request.body.rol).toBe('COMERCIANTE');
    req.flush(sesionFalsa('t1'));
  });

  it('el interceptor agrega el token y renueva la sesión ante un 401', () => {
    sesion.guardar(sesionFalsa('viejo'));
    let respuesta: unknown;
    TestBed.inject(HttpClient).get(`${URL}/api/usuarios/me`).subscribe((r) => (respuesta = r));

    const primera = http.expectOne(`${URL}/api/usuarios/me`);
    expect(primera.request.headers.get('Authorization')).toBe('Bearer viejo');
    primera.flush({ codigo: 'NO_AUTENTICADO' }, { status: 401, statusText: 'Unauthorized' });

    const refresh = http.expectOne(`${URL}/api/auth/refresh`);
    expect(refresh.request.body).toEqual({ refreshToken: 'r-viejo' });
    refresh.flush(sesionFalsa('nuevo'));

    const segunda = http.expectOne(`${URL}/api/usuarios/me`);
    expect(segunda.request.headers.get('Authorization')).toBe('Bearer nuevo');
    segunda.flush({ id: 'u1' });
    expect(respuesta).toEqual({ id: 'u1' });
  });

  it('miComercio crea el comercio si el usuario aún no tiene', () => {
    sesion.guardar(sesionFalsa('t'));
    let id = '';
    api.miComercio().subscribe((c) => (id = c.id));
    http.expectOne(`${URL}/api/comercios`).flush([]);
    const alta = http.expectOne((r) => r.method === 'POST' && r.url === `${URL}/api/comercios`);
    expect(alta.request.body.nombreComercial).toBe('María López');
    alta.flush({ id: 'c1', nombreComercial: 'María López', estado: 'ACTIVO', montoMaximoCobro: 8000 });
    expect(id).toBe('c1');
  });

  it('esperarCobro consulta hasta que el cobro queda PAGADO', () => {
    vi.useFakeTimers();
    sesion.guardar(sesionFalsa('t'));
    const estados: string[] = [];
    let terminado = false;
    api.esperarCobro('k1', 1000).subscribe({ next: (c) => estados.push(c.estado), complete: () => (terminado = true) });

    vi.advanceTimersByTime(0);
    http.expectOne(`${URL}/api/cobros/k1`).flush({ id: 'k1', estado: 'EN_PROCESO' });
    vi.advanceTimersByTime(1000);
    http.expectOne(`${URL}/api/cobros/k1`).flush({ id: 'k1', estado: 'PAGADO' });
    vi.advanceTimersByTime(5000);
    http.expectNone(`${URL}/api/cobros/k1`);

    expect(estados).toEqual(['EN_PROCESO', 'PAGADO']);
    expect(terminado).toBe(true);
    vi.useRealTimers();
  });

  it('mensajeError muestra el mensaje del backend', () => {
    sesion.guardar(sesionFalsa('t'));
    let msg = '';
    api.identificar('CODIGO_CORTO', '123456').subscribe({ error: (e) => (msg = mensajeError(e)) });
    http.expectOne((r) => r.url === `${URL}/api/cobros/identificar`)
      .flush({ codigo: 'COBRO_EXPIRADO', mensaje: 'El cobro ya expiró' }, { status: 409, statusText: 'Conflict' });
    expect(msg).toBe('El cobro ya expiró');
  });
});
