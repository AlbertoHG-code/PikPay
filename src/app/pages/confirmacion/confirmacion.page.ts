import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent, IonButton, IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { arrowForwardOutline, personCircleOutline } from 'ionicons/icons';
import type { Subscription } from 'rxjs';


import { environment } from '../../../environments/environment';
import { ApiService, mensajeError } from '../../core/api.service';
import type { PagoEnCurso} from '../../core/pago-en-curso.service';
import { NOMBRE_METODO, PagoEnCursoService } from '../../core/pago-en-curso.service';
import { SesionService } from '../../core/sesion.service';

/**
 * El cliente revisa el cobro y confirma. Con CoDi el pago no termina aquí: el backend envía
 * un cobro push a su celular y el cliente lo autoriza en la app de su banco. Mientras tanto
 * la pantalla consulta el estado del cobro hasta que queda PAGADO.
 */
@Component({
  selector: 'app-confirmacion',
  templateUrl: './confirmacion.page.html',
  styleUrls: ['./confirmacion.page.scss'],
  imports: [CommonModule, IonContent, IonButton, IonIcon, IonSpinner],
})
export class ConfirmacionPage {
  private readonly api = inject(ApiService);
  private readonly pagos = inject(PagoEnCursoService);
  private readonly sesion = inject(SesionService);
  private espera?: Subscription;

  readonly simulador = environment.simulador;
  modo: 'pagar' | 'cobrar' = 'pagar';

  pago: PagoEnCurso | null = this.pagos.pago;
  readonly enviando = signal(false);
  readonly esperando = signal(false);

  nombreUsuario = '';
  otraPersona = '';
  concepto = '';
  metodo = '';
  importe = 0;

  private readonly router = inject(Router);

  constructor() {
    addIcons({ arrowForwardOutline, personCircleOutline });
    const u = this.sesion.usuario();
    this.nombreUsuario = u ? `${u.nombre} ${u.apellidos}` : '';
    if (this.pago) {
      const i = this.pago.identificacion;
      this.otraPersona = i.nombreComercial;
      this.concepto = i.concepto;
      this.metodo = NOMBRE_METODO[this.pago.metodo];
      this.importe = i.importe;
    }
  }

  ionViewWillEnter() {
    if (!this.pago) this.router.navigate(['/inicio'], { replaceUrl: true });
  }

  ionViewWillLeave() {
    this.espera?.unsubscribe();
  }

  cancelarPago() {
    this.espera?.unsubscribe();
    this.pagos.pago = null;
    this.router.navigate(['/inicio']);
  }

  confirmarPago() {
    if (!this.pago) return;
    const p = this.pago;
    this.enviando.set(true);
    this.api.solicitarPago(p.identificacion.cobroId, p.metodo, p.valor, p.claveIdempotencia).subscribe({
      next: () => {
        this.enviando.set(false);
        this.esperando.set(true);
        this.esperarAutorizacion(p);
      },
      error: (e) => {
        this.enviando.set(false);
        alert(mensajeError(e));
      },
    });
  }

  private esperarAutorizacion(p: PagoEnCurso) {
    let vioEnProceso = false;
    this.espera?.unsubscribe();
    this.espera = this.api.esperarCobro(p.identificacion.cobroId).subscribe({
      next: (c) => {
        if (c.estado === 'EN_PROCESO') vioEnProceso = true;
        if (c.estado === 'PAGADO') {
          this.pagos.pago = null;
          this.pagos.comprobante = {
            modo: 'pagar',
            importe: c.importe,
            nombrePagador: this.nombreUsuario,
            nombreCobrador: c.nombreComercial,
            concepto: c.concepto,
            metodo: this.metodo,
            referencia: `Folio ${c.folio}`,
            fecha: c.fechaPago ?? new Date().toISOString(),
          };
          this.router.navigate(['/pago-completado'], { replaceUrl: true });
        } else if (c.estado === 'PENDIENTE' && vioEnProceso) {
          // El cobro push venció o se rechazó: el cobro vuelve a estar pendiente.
          this.espera?.unsubscribe();
          this.esperando.set(false);
          alert('El pago no se autorizó a tiempo en tu banco. Puedes intentarlo de nuevo.');
        } else if (c.estado === 'EXPIRADO' || c.estado === 'CANCELADO') {
          this.esperando.set(false);
          alert(c.estado === 'EXPIRADO' ? 'El cobro venció.' : 'El comercio canceló el cobro.');
          this.router.navigate(['/inicio']);
        }
      },
      error: (e) => alert(mensajeError(e)),
    });
  }

  simularAprobacion() {
    if (this.pago) {
      this.api.simularAprobacionPush(this.pago.identificacion.cobroId).subscribe({ error: (e) => alert(mensajeError(e)) });
    }
  }
}
