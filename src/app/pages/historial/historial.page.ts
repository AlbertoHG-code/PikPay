
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonContent,
  IonIcon,
  IonSegment,
  IonSegmentButton,
  IonLabel
} from '@ionic/angular';

import { addIcons } from 'ionicons';
import {
  arrowUpOutline,
  arrowDownOutline,
  timeOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
  receiptOutline,
  arrowBackOutline
} from 'ionicons/icons';

import { ApiService, mensajeError } from '../../core/api.service';
import type { MetodoIdentificacion, Transaccion } from '../../core/modelos';

interface Movimiento {
  id: string;
  nombre: string;
  concepto: string;
  fecha: string;
  importe: number;
  tipo: 'pago' | 'cobro';
  estado: 'Completado' | 'Pendiente' | 'Cancelado';
}

const METODO: Record<MetodoIdentificacion, string> = { QR: 'QR', CODIGO_CORTO: 'código', NFC: 'NFC' };

/** Convierte una transacción del backend en una fila del historial. */
export function aMovimiento(t: Transaccion): Movimiento {
  const estado: Movimiento['estado'] =
    t.estado === 'COMPLETADA' ? 'Completado'
      : ['INICIADA', 'EN_AUTORIZACION', 'AUTORIZADA'].includes(t.estado) ? 'Pendiente'
        : 'Cancelado';
  return {
    id: t.id,
    nombre: t.soyPagador ? t.nombreComercial : `Cobro por ${METODO[t.metodo]}`,
    concepto: `${t.concepto} · Folio ${t.folio}`,
    fecha: new Date(t.fechaFinalizacion ?? t.fechaInicio).toLocaleString('es-MX', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    }),
    importe: t.importe,
    tipo: t.soyPagador ? 'pago' : 'cobro',
    estado,
  };
}

@Component({
  selector: 'app-historial',
  templateUrl: './historial.page.html',
  styleUrls: ['./historial.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    IonSegment,
    IonSegmentButton,
    IonLabel
  ]
})
export class HistorialPage {

  private readonly api = inject(ApiService);

  filtro: string = 'todos';

  /** Signal: la app no usa zone.js, así que la pantalla se actualiza al llegar la respuesta del backend. */
  private readonly lista = signal<Movimiento[]>([]);
  readonly cargando = signal(false);

  get movimientos(): Movimiento[] {
    return this.lista();
  }

  constructor() {
    addIcons({
      arrowUpOutline,
      arrowDownOutline,
      timeOutline,
      checkmarkCircleOutline,
      closeCircleOutline,
      receiptOutline,
      arrowBackOutline
    });
  }

  /** Ionic lo llama cada vez que se muestra la pantalla. */
  ionViewWillEnter() {
    this.cargando.set(true);
    this.api.transacciones(100).subscribe({
      next: (ts) => {
        this.lista.set(ts.map(aMovimiento));
        this.cargando.set(false);
      },
      error: (e) => {
        this.cargando.set(false);
        alert(mensajeError(e));
      },
    });
  }

  get movimientosFiltrados(): Movimiento[] {
    if (this.filtro === 'todos') {
      return this.movimientos;
    }

    return this.movimientos.filter(
      movimiento => movimiento.tipo === this.filtro
    );
  }

  cambiarFiltro(event: CustomEvent<{ value?: string | number }>) {
    this.filtro = String(event.detail.value ?? 'todos');
  }

  porId(_: number, m: Movimiento): string {
    return m.id;
  }

  regresarInicio() {
    window.history.back();
  }
}
