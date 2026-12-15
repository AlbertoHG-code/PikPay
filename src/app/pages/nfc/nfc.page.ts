import { Component, OnDestroy } from '@angular/core';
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

@Component({
  selector: 'app-nfc',
  templateUrl: './nfc.page.html',
  styleUrls: ['./nfc.page.scss'],
  standalone: true,
  imports: [ CommonModule, FormsModule, IonContent, IonButton, IonIcon, IonLabel, IonInput, IonSpinner]
})
export class NfcPage implements OnDestroy {

  modo: string = 'pagar';
  estadoNFC: string = 'Listo para iniciar';
  respuesta: string = '';

  importe: string = '';
  leyendoNFC: boolean = false;
  solicitudPreparada: boolean = false;
  solicitudExpirada: boolean = false;
  segundosRestantes: number = 60;

private temporizadorNFC: ReturnType<typeof setInterval> | undefined;

  constructor(
    private router: Router,
    private route: ActivatedRoute
  ) {

    addIcons({
      radioOutline,
      homeOutline,
      timeOutline,
      closeCircleOutline
    });
    this.route.queryParams.subscribe(params => {
      this.modo = params['modo'] || 'pagar';
    });
  }

  async iniciarNFC() {

  this.leyendoNFC = true;
  this.estadoNFC = 'Buscando dispositivo NFC...';
  this.respuesta = '';

  try {
    const disponibilidad = await Nfc.checkAvailability();

    if (!disponibilidad.available) {
      this.estadoNFC = 'NFC no disponible';
      alert('Este dispositivo no cuenta con NFC.');
      return;
    }

    if (!disponibilidad.enabled) {
      this.estadoNFC = 'NFC desactivado';
      alert('Activa el NFC del dispositivo.');
      return;
    }

    const resultado = await Nfc.startReader();

    if (resultado.success) {
      this.estadoNFC = 'Comunicación exitosa';
      this.respuesta = resultado.message;

     this.router.navigate(['/confirmacion'],{
      queryParams: {
        modo: 'pagar ',
        destinatario: 'Comercio de prueba',
        concepto: 'Compra',
        metodo: 'NFC',
        importe: 150,
        referencia: resultado.message
      }
     });

    } else {
      this.estadoNFC = 'No se pudo completar la comunicación';
    }

  } catch (error) {
    console.error('Error NFC:', error);
    this.estadoNFC = 'Error en la comunicación';
    alert('No se pudo realizar la lectura NFC.');

  } finally {
    this.leyendoNFC = false;
  }
}

  async prepararCobroNFC() {

  const monto = Number(this.importe);

  if (!this.importe || !Number.isFinite(monto) || monto <= 0) {
    alert('Ingresa un importe válido.');
    return;
  }

  try {
    const referencia =
      'NFC-' + Date.now() + '-' +
      Math.random().toString(36).substring(2, 8).toUpperCase();

    const resultado = await Nfc.setHceReference({
      reference: referencia
    });

    if (resultado.success) {
      this.estadoNFC = 'Esperando conexión NFC';
      this.respuesta = referencia;

      this.solicitudPreparada = true;
      this.solicitudExpirada = false;
      this.segundosRestantes = 60;

      this.iniciarTemporizadorNFC();
    }

  } catch (error) {
    console.error('Error al preparar NFC:', error);
    this.estadoNFC = 'Error al preparar el cobro';
    alert('No se pudo preparar la solicitud NFC.');
  }
}
iniciarTemporizadorNFC() {

  if (this.temporizadorNFC) {
    clearInterval(this.temporizadorNFC);
  }

  this.temporizadorNFC = setInterval(() => {

    if (this.segundosRestantes > 0) {
      this.segundosRestantes--;
    }

    if (this.segundosRestantes <= 0) {

      clearInterval(this.temporizadorNFC);
      this.temporizadorNFC = undefined;

      this.solicitudExpirada = true;
      this.estadoNFC = 'Solicitud expirada';

    }

  }, 1000);
}
  async comprobarHCE() {
    try {
      const resultado = await Nfc.checkHceSupport();

      if (resultado.supported) {
        this.estadoNFC = 'HCE compatible';
        alert('¡Este dispositivo es compatible con HCE!');
      } else {
        this.estadoNFC = 'HCE no compatible';
        alert('Este dispositivo no es compatible con HCE.');
      }

    } catch (error) {
      console.error('Error HCE:', error);
      alert('No se pudo comprobar la compatibilidad HCE.');
    }
  }

  async ngOnDestroy() {
    if (this.temporizadorNFC) {
    clearInterval(this.temporizadorNFC);
    this.temporizadorNFC = undefined;
    }
     
    try {
      await Nfc.stopReader();
    } catch (error) {
      console.error('Error al detener NFC:', error);
    }
  }

  regresarInicio() {
    this.router.navigate(['/inicio']);
  }
}
