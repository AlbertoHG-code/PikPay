import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';

import { PagoEnCursoService } from '../../core/pago-en-curso.service';

/** Comprobante de una operación confirmada por el backend (cobro en estado PAGADO). */
@Component({
  selector: 'app-pago-completado',
  templateUrl: './pago-completado.page.html',
  styleUrls: ['./pago-completado.page.scss'],
  imports: [CommonModule, IonContent],
})
export class PagoCompletadoPage {
  private readonly router = inject(Router);
  private readonly c = inject(PagoEnCursoService).comprobante;

  modo: 'pagar' | 'cobrar' = this.c?.modo ?? 'pagar';
  importe = this.c?.importe ?? 0;
  nombrePagador = this.c?.nombrePagador ?? '';
  nombreCobrador = this.c?.nombreCobrador ?? '';
  concepto = this.c?.concepto ?? '';
  metodo = this.c?.metodo ?? '';
  referencia = this.c?.referencia ?? '';
  fechaOperacion = this.c ? new Date(this.c.fecha).toLocaleString('es-MX') : '';

  ionViewWillEnter() {
    if (!this.c) this.router.navigate(['/inicio'], { replaceUrl: true });
  }

  regresarInicio() {
    this.router.navigate(['/inicio'], { replaceUrl: true });
  }
}
