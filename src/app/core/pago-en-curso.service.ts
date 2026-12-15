import { Injectable } from '@angular/core';

import type { Identificacion, MetodoIdentificacion } from './modelos';

/** Datos del pago que el cliente está confirmando (de Código/QR a Confirmación y Comprobante). */
export interface PagoEnCurso {
  identificacion: Identificacion;
  metodo: MetodoIdentificacion;
  valor: string;                 // código corto, token NFC o contenido del QR
  claveIdempotencia: string;
}

/** Resumen para la pantalla de comprobante. */
export interface Comprobante {
  modo: 'pagar' | 'cobrar';
  importe: number;
  nombrePagador: string;
  nombreCobrador: string;
  concepto: string;
  metodo: string;
  referencia: string;
  fecha: string;
}

@Injectable({ providedIn: 'root' })
export class PagoEnCursoService {
  pago: PagoEnCurso | null = null;
  comprobante: Comprobante | null = null;
}

export const NOMBRE_METODO: Record<MetodoIdentificacion, string> = {
  QR: 'Código QR',
  CODIGO_CORTO: 'Código corto',
  NFC: 'NFC',
};
