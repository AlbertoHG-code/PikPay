
import { Component } from '@angular/core';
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

interface Movimiento {
  nombre: string;
  concepto: string;
  fecha: string;
  importe: number;
  tipo: 'pago' | 'cobro';
  estado: 'Completado' | 'Pendiente' | 'Cancelado';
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

  filtro: string = 'todos';

  movimientos: Movimiento[] = [
    {
      nombre: 'Carlos Mendoza',
      concepto: 'Compra',
      fecha: '14 Dic 2026',
      importe: 250,
      tipo: 'pago',
      estado: 'Completado'
    },
    {
      nombre: 'María López',
      concepto: 'Comida',
      fecha: '13 Dic 2026',
      importe: 180,
      tipo: 'cobro',
      estado: 'Completado'
    },
    {
      nombre: 'Tienda de prueba',
      concepto: 'Accesorios',
      fecha: '12 Dic 2026',
      importe: 350,
      tipo: 'pago',
      estado: 'Pendiente'
    }
  ];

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

  get movimientosFiltrados(): Movimiento[] {
    if (this.filtro === 'todos') {
      return this.movimientos;
    }

    return this.movimientos.filter(
      movimiento => movimiento.tipo === this.filtro
    );
  }

  cambiarFiltro(event: any) {
    this.filtro = event.detail.value;
  }

  regresarInicio() {
    window.history.back();
  }
}
