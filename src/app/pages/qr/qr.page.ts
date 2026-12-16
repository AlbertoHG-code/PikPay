import { CommonModule } from '@angular/common';
import { Component, inject, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { CapacitorBarcodeScanner, CapacitorBarcodeScannerTypeHint } from '@capacitor/barcode-scanner';
import { IonContent, IonIcon, IonButton, IonInput, IonLabel, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { homeOutline, qrCodeOutline } from 'ionicons/icons';
import type { Subscription } from 'rxjs';


import { environment } from '../../../environments/environment';
import { ApiService, mensajeError, nuevaClave } from '../../core/api.service';
import type { Cobro } from '../../core/modelos';
import { PagoEnCursoService } from '../../core/pago-en-curso.service';
import { SesionService } from '../../core/sesion.service';
import { manejarErrorCobro } from '../codigo/codigo.page';

/**
 * Cobrar: el backend crea el cobro y devuelve un QR CoDi. Se puede pagar escaneándolo con
 * PikPaY (cobro push al celular del cliente) o directamente con la app de cualquier banco.
 * Pagar: se escanea el QR y se busca el cobro en el backend.
 */
@Component({
  selector: 'app-qr',
  templateUrl: './qr.page.html',
  styleUrls: ['./qr.page.scss'],
  imports: [CommonModule, FormsModule, IonContent, IonIcon, IonButton, IonInput, IonLabel, IonSpinner],
})
export class QrPage {
  private readonly api = inject(ApiService);
  private readonly pagos = inject(PagoEnCursoService);
  private readonly sesion = inject(SesionService);
  private espera?: Subscription;

  readonly simulador = environment.simulador;

  modo: 'pagar' | 'cobrar' = 'pagar';
  importe = '';
  concepto = '';
  readonly cobro = signal<Cobro | null>(null);
  readonly cargando = signal(false);

  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  constructor() {
    addIcons({ homeOutline, qrCodeOutline });
    this.route.queryParams.subscribe((params) => {
      this.modo = params['modo'] === 'cobrar' ? 'cobrar' : 'pagar';
    });
  }

  ionViewWillLeave() {
    this.espera?.unsubscribe();
  }

  readonly qrImagen = computed(() => {
    const qr = this.cobro()?.qr;
    return qr ? `data:image/png;base64,${qr.imagenBase64}` : '';
  });

  // ------------------------------------------------------------------ cobrar

  generarQR() {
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
            nombrePagador: 'Cliente',
            nombreCobrador: u ? `${u.nombre} ${u.apellidos}` : c.nombreComercial,
            concepto: c.concepto,
            metodo: 'Código QR',
            referencia: `Folio ${c.folio}`,
            fecha: c.fechaPago ?? new Date().toISOString(),
          };
          this.router.navigate(['/pago-completado']);
        } else if (c.estado === 'EXPIRADO' || c.estado === 'CANCELADO') {
          alert(c.estado === 'EXPIRADO' ? 'El QR venció sin pago.' : 'Cobro cancelado.');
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

  async escanearQR() {
    let contenido: string | undefined;
    try {
      const resultado = await CapacitorBarcodeScanner.scanBarcode({ hint: CapacitorBarcodeScannerTypeHint.QR_CODE });
      contenido = resultado.ScanResult;
    } catch (error) {
      console.error('Error al escanear QR:', error);
      alert('No se pudo abrir el escáner QR.');
      return;
    }
    if (!contenido) {
      alert('No se detectó ningún código QR.');
      return;
    }
    this.pagarConContenido(contenido);
  }

  /** Busca en el backend el cobro de un QR (también lo usa el modo de prueba en el navegador). */
  pagarConContenido(contenido: string) {
    this.cargando.set(true);
    this.api.identificar('QR', contenido).subscribe({
      next: (identificacion) => {
        this.cargando.set(false);
        this.pagos.pago = { identificacion, metodo: 'QR', valor: contenido, claveIdempotencia: nuevaClave() };
        this.router.navigate(['/confirmacion']);
      },
      error: (e) => {
        this.cargando.set(false);
        alert(mensajeError(e));
      },
    });
  }

  /** En el navegador no hay cámara: permite pegar el contenido del QR para probar. */
  pegarContenido() {
    const contenido = prompt('Pega el contenido del QR (lo muestra el backend en "qr.contenido"):');
    if (contenido) this.pagarConContenido(contenido.trim());
  }

  regresarInicio() {
    this.espera?.unsubscribe();
    this.router.navigate(['/inicio']);
  }
}
