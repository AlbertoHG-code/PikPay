import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { IonContent, IonIcon, IonInput, IonButton, IonLabel, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { homeOutline, keypadOutline } from 'ionicons/icons';
import type { Subscription } from 'rxjs';


import { environment } from '../../../environments/environment';
import { ApiService, codigoError, mensajeError, nuevaClave } from '../../core/api.service';
import type { Cobro } from '../../core/modelos';
import { PagoEnCursoService } from '../../core/pago-en-curso.service';
import { SesionService } from '../../core/sesion.service';

@Component({
  selector: 'app-codigo',
  templateUrl: './codigo.page.html',
  styleUrls: ['./codigo.page.scss'],
  imports: [CommonModule, FormsModule, IonContent, IonIcon, IonInput, IonButton, IonLabel, IonSpinner],
})
export class CodigoPage {
  private readonly api = inject(ApiService);
  private readonly pagos = inject(PagoEnCursoService);
  private readonly sesion = inject(SesionService);
  private espera?: Subscription;

  readonly simulador = environment.simulador;

  modo: 'pagar' | 'cobrar' = 'pagar';
  digitos: string[] = ['', '', '', '', '', ''];
  codigoIngresado = '';
  enfocado = false;
  readonly cargando = signal(false);

  // Cobrar
  importe = '';
  concepto = '';
  readonly cobro = signal<Cobro | null>(null);

  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  constructor() {
    addIcons({ homeOutline, keypadOutline });

    this.route.queryParams.subscribe((params) => {
      this.modo = params['modo'] === 'cobrar' ? 'cobrar' : 'pagar';
      this.digitos = ['', '', '', '', '', ''];
      this.codigoIngresado = '';
    });
  }

  ionViewWillLeave() {
    this.espera?.unsubscribe();
  }

  actualizarCodigo(event: Event) {
    const input = event.target as HTMLInputElement;
    const codigo = input.value.replace(/\D/g, '').slice(0, 6);
    this.codigoIngresado = codigo;
    this.digitos = Array.from({ length: 6 }, (_, i) => codigo[i] || '');
    input.value = codigo;
  }

  // ------------------------------------------------------------------ cobrar

  generarCodigo() {
    const monto = Number(this.importe);
    if (!this.importe || !Number.isFinite(monto) || monto <= 0) {
      alert('Ingresa un importe válido.');
      return;
    }
    this.cargando.set(true);
    this.api.crearCobro(Math.round(monto * 100) / 100, this.concepto.trim() || 'Cobro PikPaY').subscribe({
      next: (c) => {
        this.cargando.set(false);
        this.cobro.set(c);
        this.esperarPago(c.id);
      },
      error: (e) => {
        this.cargando.set(false);
        manejarErrorCobro(e, this.router);
      },
    });
  }

  private esperarPago(id: string) {
    this.espera?.unsubscribe();
    this.espera = this.api.esperarCobro(id).subscribe({
      next: (c) => {
        this.cobro.update((actual) => (actual ? { ...actual, estado: c.estado, fechaPago: c.fechaPago } : actual));
        if (c.estado === 'PAGADO') {
          const u = this.sesion.usuario();
          this.pagos.comprobante = {
            modo: 'cobrar',
            importe: c.importe,
            nombrePagador: 'Cliente PikPaY',
            nombreCobrador: u ? `${u.nombre} ${u.apellidos}` : c.nombreComercial,
            concepto: c.concepto,
            metodo: 'Código corto',
            referencia: `Folio ${c.folio}`,
            fecha: c.fechaPago ?? new Date().toISOString(),
          };
          this.router.navigate(['/pago-completado']);
        } else if (c.estado === 'EXPIRADO' || c.estado === 'CANCELADO') {
          alert(c.estado === 'EXPIRADO' ? 'El código venció sin pago.' : 'Cobro cancelado.');
          this.cobro.set(null);
        }
      },
    });
  }

  cancelarCobro() {
    const cobro = this.cobro();
    if (!cobro) return;
    this.api.cancelarCobro(cobro.id).subscribe({ error: (e) => alert(mensajeError(e)) });
  }

  simularPago() {
    const cobro = this.cobro();
    if (cobro) this.api.simularPagoQr(cobro.id).subscribe({ error: (e) => alert(mensajeError(e)) });
  }

  // ------------------------------------------------------------------ pagar

  buscarCodigo() {
    const codigo = this.codigoIngresado;
    if (codigo.length !== 6) {
      alert('Debes introducir los seis dígitos.');
      return;
    }
    this.cargando.set(true);
    this.api.identificar('CODIGO_CORTO', codigo).subscribe({
      next: (identificacion) => {
        this.cargando.set(false);
        this.pagos.pago = { identificacion, metodo: 'CODIGO_CORTO', valor: codigo, claveIdempotencia: nuevaClave() };
        this.router.navigate(['/confirmacion']);
      },
      error: (e) => {
        this.cargando.set(false);
        alert(mensajeError(e));
      },
    });
  }

  regresarInicio() {
    this.espera?.unsubscribe();
    this.router.navigate(['/inicio']);
  }
}

/** Errores al crear un cobro: si falta la cuenta CLABE, ofrece ir a vincularla. */
export function manejarErrorCobro(e: unknown, router: Router) {
  const codigo = codigoError(e);
  if (codigo === 'SIN_CUENTA' || codigo === 'CUENTA_NO_ACTIVA') {
    if (confirm(mensajeError(e) + '\n\n¿Quieres vincular tu cuenta ahora?')) router.navigate(['/cuentas']);
    return;
  }
  alert(mensajeError(e));
}
