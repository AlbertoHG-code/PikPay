import { Component, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule} from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';

import {
  IonContent,
  IonIcon,
  IonButton,
  IonLabel,
  IonInput,
  IonSpinner
} from '@ionic/angular';

import { addIcons } from 'ionicons';
import {
  radioOutline,
  homeOutline,
  timeOutline,
  closeCircleOutline
} from 'ionicons/icons';

import { registerPlugin } from '@capacitor/core';
import type { Subscription } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiService, mensajeError, nuevaClave } from '../../core/api.service';
import type { Cobro } from '../../core/modelos';
import { PagoEnCursoService } from '../../core/pago-en-curso.service';
import { SesionService } from '../../core/sesion.service';
import { manejarErrorCobro } from '../codigo/codigo.page';

interface NfcPluginInterface {
  checkAvailability(): Promise<{
    available: boolean;
    enabled: boolean;
  }>;

  checkHceSupport(): Promise<{
    supported: boolean;
  }>;

  setHceReference(options: {
  reference: string;
}): Promise<{
  success: boolean;
}>;

  startReader(): Promise<{
    success: boolean;
    message: string;
    statusWord: string;
  }>;

  stopReader(): Promise<void>;
}

const Nfc = registerPlugin<NfcPluginInterface>('Nfc');

/**
 * Cobro y pago por NFC (Android, HCE).
 * - Cobrar: el backend crea el cobro y devuelve su token NFC; el teléfono lo emite por HCE.
 * - Pagar: el teléfono lee el token del otro dispositivo y el backend lo resuelve al cobro;
 *   después sigue el mismo flujo de confirmación que el código corto y el QR.
 * En el navegador no hay NFC: con environment.simulador se muestra el token para probar
 * el flujo copiándolo de una ventana a otra.
 */
@Component({
  selector: 'app-nfc',
  templateUrl: './nfc.page.html',
  styleUrls: ['./nfc.page.scss'],
  standalone: true,
  imports: [ CommonModule, FormsModule, IonContent, IonButton, IonIcon, IonLabel, IonInput, IonSpinner]
})
export class NfcPage implements OnDestroy {

  private readonly api = inject(ApiService);
  private readonly pagos = inject(PagoEnCursoService);
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private espera?: Subscription;

  readonly simulador = environment.simulador;

  modo: string = 'pagar';
  importe: string = '';
  concepto: string = '';

  // Signals: la app no usa zone.js; lo que cambia tras una espera (NFC, servidor, reloj) debe ser signal.
  readonly estadoNFC = signal('Listo para iniciar');
  readonly respuesta = signal('');
  readonly leyendoNFC = signal(false);
  readonly preparando = signal(false);
  readonly solicitudPreparada = signal(false);
  readonly solicitudExpirada = signal(false);
  readonly segundosRestantes = signal(0);
  readonly sinNfcEnEsteEquipo = signal(false);
  readonly cobro = signal<Cobro | null>(null);

  private temporizadorNFC: ReturnType<typeof setInterval> | undefined;

  constructor() {

    addIcons({
      radioOutline,
      homeOutline,
      timeOutline,
      closeCircleOutline
    });
    this.route.queryParams.subscribe(params => {
      this.modo = params['modo'] === 'cobrar' ? 'cobrar' : 'pagar';
    });
  }

  // ------------------------------------------------------------------ pagar

  async iniciarNFC() {

    this.leyendoNFC.set(true);
    this.estadoNFC.set('Buscando dispositivo NFC...');
    this.respuesta.set('');

    try {
      const disponibilidad = await Nfc.checkAvailability();

      if (!disponibilidad.available) {
        this.estadoNFC.set('NFC no disponible');
        alert('Este dispositivo no cuenta con NFC.');
        return;
      }

      if (!disponibilidad.enabled) {
        this.estadoNFC.set('NFC desactivado');
        alert('Activa el NFC del dispositivo.');
        return;
      }

      const resultado = await Nfc.startReader();

      if (resultado.success && resultado.message) {
        this.estadoNFC.set('Comunicación exitosa');
        this.respuesta.set(resultado.message);
        this.pagarConToken(resultado.message.trim());
      } else {
        this.estadoNFC.set('No se pudo completar la comunicación');
      }

    } catch (error) {
      console.error('Error NFC:', error);
      this.estadoNFC.set('NFC no disponible en este equipo');
      if (!this.simulador) alert('No se pudo realizar la lectura NFC.');
      this.sinNfcEnEsteEquipo.set(true);

    } finally {
      this.leyendoNFC.set(false);
    }
  }

  /** Solo desarrollo: en el navegador se pega el token que muestra la otra ventana. */
  pegarToken() {
    const token = prompt('Pega el token NFC que muestra la pantalla de cobro (nfc_…):');
    if (token?.trim()) this.pagarConToken(token.trim());
  }

  private pagarConToken(token: string) {
    this.api.identificar('NFC', token).subscribe({
      next: (identificacion) => {
        this.pagos.pago = { identificacion, metodo: 'NFC', valor: token, claveIdempotencia: nuevaClave() };
        this.router.navigate(['/confirmacion']);
      },
      error: (e) => {
        this.estadoNFC.set('Listo para iniciar');
        alert(mensajeError(e));
      },
    });
  }

  // ------------------------------------------------------------------ cobrar

  prepararCobroNFC() {

    const monto = Number(this.importe);

    if (!this.importe || !Number.isFinite(monto) || monto <= 0) {
      alert('Ingresa un importe válido.');
      return;
    }

    this.preparando.set(true);
    this.api.crearCobro(Math.round(monto * 100) / 100, this.concepto.trim() || 'Cobro NFC').subscribe({
      next: (c) => this.emitirToken(c),
      error: (e) => {
        this.preparando.set(false);
        manejarErrorCobro(e, this.router);
      },
    });
  }

  private async emitirToken(c: Cobro) {
    const token = c.tokenNfc ?? '';
    try {
      const resultado = await Nfc.setHceReference({ reference: token });
      if (!resultado.success) throw new Error('setHceReference sin éxito');
      this.sinNfcEnEsteEquipo.set(false);
    } catch (error) {
      if (!this.simulador) {
        console.error('Error al preparar NFC:', error);
        this.preparando.set(false);
        this.estadoNFC.set('Error al preparar el cobro');
        this.api.cancelarCobro(c.id).subscribe({ error: () => undefined });
        alert('No se pudo preparar la solicitud NFC en este teléfono.');
        return;
      }
      // Navegador: no hay HCE, pero el cobro existe y puede pagarse pegando el token.
      this.sinNfcEnEsteEquipo.set(true);
    }

    this.preparando.set(false);
    this.cobro.set(c);
    this.estadoNFC.set('Esperando conexión NFC');
    this.respuesta.set(token);
    this.solicitudPreparada.set(true);
    this.solicitudExpirada.set(false);
    this.iniciarTemporizadorNFC(c.fechaExpiracion);
    this.esperarPago(c);
  }

  private esperarPago(cobro: Cobro) {
    this.espera?.unsubscribe();
    this.espera = this.api.esperarCobro(cobro.id).subscribe({
      next: (c) => {
        if (c.estado === 'PAGADO') {
          const u = this.sesion.usuario();
          this.pagos.comprobante = {
            modo: 'cobrar',
            importe: c.importe,
            nombrePagador: 'Cliente PikPaY',
            nombreCobrador: u ? `${u.nombre} ${u.apellidos}` : c.nombreComercial,
            concepto: c.concepto,
            metodo: 'NFC',
            referencia: `Folio ${c.folio}`,
            fecha: c.fechaPago ?? new Date().toISOString(),
          };
          this.detener();
          this.router.navigate(['/pago-completado']);
        } else if (c.estado === 'EXPIRADO' || c.estado === 'CANCELADO') {
          this.marcarExpirada();
        }
      },
    });
  }

  private iniciarTemporizadorNFC(fechaExpiracion: string) {

    if (this.temporizadorNFC) {
      clearInterval(this.temporizadorNFC);
    }

    const calcular = () => Math.max(0, Math.round((Date.parse(fechaExpiracion) - Date.now()) / 1000));
    this.segundosRestantes.set(calcular());

    this.temporizadorNFC = setInterval(() => {
      this.segundosRestantes.set(calcular());
      if (this.segundosRestantes() <= 0) this.marcarExpirada();
    }, 1000);
  }

  private marcarExpirada() {
    this.detener();
    this.solicitudExpirada.set(true);
    this.estadoNFC.set('Solicitud expirada');
  }

  tiempoRestante(): string {
    const s = this.segundosRestantes();
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  cancelarCobro() {
    const c = this.cobro();
    if (c) this.api.cancelarCobro(c.id).subscribe({ error: (e) => alert(mensajeError(e)) });
  }

  /** Solo desarrollo: simula que el cliente pagó desde la app de su banco. */
  simularPago() {
    const c = this.cobro();
    if (c) this.api.simularPagoQr(c.id).subscribe({ error: (e) => alert(mensajeError(e)) });
  }

  async comprobarHCE() {
    try {
      const resultado = await Nfc.checkHceSupport();

      if (resultado.supported) {
        this.estadoNFC.set('HCE compatible');
        alert('¡Este dispositivo es compatible con HCE!');
      } else {
        this.estadoNFC.set('HCE no compatible');
        alert('Este dispositivo no es compatible con HCE.');
      }

    } catch (error) {
      console.error('Error HCE:', error);
      alert('No se pudo comprobar la compatibilidad HCE.');
    }
  }

  private detener() {
    if (this.temporizadorNFC) {
      clearInterval(this.temporizadorNFC);
      this.temporizadorNFC = undefined;
    }
    this.espera?.unsubscribe();
  }

  ionViewWillLeave() {
    this.detener();
  }

  async ngOnDestroy() {
    this.detener();

    try {
      await Nfc.stopReader();
    } catch {
      /* sin NFC (navegador) no hay lector que detener */
    }
  }

  regresarInicio() {
    this.router.navigate(['/inicio']);
  }
}
