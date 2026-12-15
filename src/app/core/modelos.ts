// Tipos que reflejan el contrato de la API del backend (ver Swagger: /swagger-ui.html).

export type Rol = 'CLIENTE' | 'COMERCIANTE' | 'ADMINISTRADOR';
export type EstadoCobro = 'PENDIENTE' | 'EN_PROCESO' | 'PAGADO' | 'EXPIRADO' | 'CANCELADO';
export type MetodoIdentificacion = 'QR' | 'NFC' | 'CODIGO_CORTO';
export type EstadoTransaccion =
  | 'INICIADA' | 'EN_AUTORIZACION' | 'AUTORIZADA' | 'COMPLETADA'
  | 'RECHAZADA' | 'FALLIDA' | 'REVERTIDA' | 'DUPLICADA';

export interface Usuario {
  id: string;
  nombre: string;
  apellidos: string;
  email: string;
  telefono: string;
  rol: Rol;
  estado: string;
}

export interface Sesion {
  accessToken: string;
  tokenType: string;
  accessTokenExpira: string;
  refreshToken: string;
  usuario: Usuario;
}

export interface Comercio {
  id: string;
  nombreComercial: string;
  estado: string;
  montoMaximoCobro: number;
}

export interface Cuenta {
  id: string;
  banco: string;
  terminacion: string;
  titular: string;
  codiStatus: 'PENDING' | 'PROCESSING' | 'ACTIVE' | 'ERROR';
  codiError?: string;
  predeterminada: boolean;
}

export interface Cobro {
  id: string;
  folio: number;
  comercioId: string;
  nombreComercial: string;
  concepto: string;
  importe: number;
  estado: EstadoCobro;
  fechaCreacion: string;
  fechaExpiracion: string;
  fechaPago?: string;
  qr?: { imagenBase64: string; contenido: string };
  codigoCorto?: string;
  tokenNfc?: string;
}

export interface Identificacion {
  cobroId: string;
  folio: number;
  comercioId: string;
  nombreComercial: string;
  concepto: string;
  importe: number;
  metodo: MetodoIdentificacion;
  vence: string;
}

export interface PagoSolicitado {
  transaccionId: string;
  estado: EstadoTransaccion;
  mensaje: string;
  expira: string;
}

export interface Transaccion {
  id: string;
  cobroId: string;
  folio: number;
  concepto: string;
  nombreComercial: string;
  importe: number;
  metodo: MetodoIdentificacion;
  estado: EstadoTransaccion;
  claveRastreo?: string;
  fechaInicio: string;
  fechaFinalizacion?: string;
  soyPagador: boolean;
}

/** Formato de error del backend: {"codigo", "mensaje", "detalles"}. */
export interface ErrorApi {
  codigo: string;
  mensaje: string;
  detalles?: Record<string, unknown>;
}
