
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import {
  IonContent,
  IonIcon
} from '@ionic/angular';

import { registerPlugin } from '@capacitor/core';
import { addIcons } from 'ionicons';

import {
  notificationsOutline,
  personOutline,
  qrCodeOutline,
  radioOutline,
  keypadOutline,
  bagOutline,
  arrowDownCircleOutline
} from 'ionicons/icons';

// Plugin NFC
interface NfcPluginInterface {
  checkAvailability(): Promise<{
    available: boolean;
    enabled: boolean;
  }>;

  checkHceSupport(): Promise<{
    supported: boolean;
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
  selector: 'app-inicio',
  templateUrl: './inicio.page.html',
  styleUrls: ['./inicio.page.scss'],
  imports: [
    IonContent,
    IonIcon,
    CommonModule,
    FormsModule
  ],
})
export class InicioPage implements OnInit {

  modo: string = 'pagar';

  constructor(private router: Router) {
    addIcons({
      notificationsOutline,
      personOutline,
      qrCodeOutline,
      radioOutline,
      keypadOutline,
      bagOutline,
      arrowDownCircleOutline
    });
  }

  ngOnInit() {}

  cambiarModo(nuevoModo: string) {
    this.modo = nuevoModo;
  }

  seleccionarMetodo(metodo: string) {

    if (metodo === 'Código') {
      this.router.navigate(['/codigo'], {
        queryParams: { modo: this.modo }
      });
      return;
    }

    if (metodo === 'QR') {
      this.router.navigate(['/qr'], {
        queryParams: { modo: this.modo }
      });
      return;
    }

    if (metodo === 'NFC') {
      this.router.navigate(['/nfc'],{
        queryParams: {modo: this.modo }
      });
      return;
    }

    alert('Seleccionaste ' + metodo + ' para ' + this.modo);
  }

  async comprobarNFC() {
    try {
      const resultado = await Nfc.checkAvailability();

      if (!resultado.available) {
        alert('Este dispositivo no cuenta con NFC.');
        return;
      }

      if (!resultado.enabled) {
        alert('El NFC está disponible, pero está desactivado.');
        return;
      }

      alert('¡NFC disponible y activado correctamente!');

    } catch (error) {
      console.error('Error al comprobar NFC:', error);
      alert('No se pudo comprobar el NFC.');
    }
  }

  async comprobarHCE() {
  try {
    const resultado = await Nfc.checkHceSupport();

    if (resultado.supported) {
      alert('¡Este dispositivo es compatible con HCE!');
    } else {
      alert('Este dispositivo no es compatible con HCE.');
    }

  } catch (error) {
    console.error('Error al comprobar HCE:', error);
    alert('No se pudo comprobar la compatibilidad HCE.');
  }
}

async iniciarLecturaNFC() {
  try {
    // Comprobar que el NFC esté disponible
    const disponibilidad = await Nfc.checkAvailability();

    if (!disponibilidad.available) {
      alert('Este dispositivo no cuenta con NFC.');
      return;
    }

    if (!disponibilidad.enabled) {
      alert('Activa el NFC del dispositivo.');
      return;
    }

    // Iniciar el lector
    alert('Acerca el teléfono al dispositivo que recibirá el pago.');

    const resultado = await Nfc.startReader();

    if (resultado.success) {
      alert(
        '¡Comunicación NFC exitosa!\n\nRespuesta: ' +
        resultado.message +
        '\nCódigo: ' +
        resultado.statusWord
      );
    } else {
      alert('No se pudo completar la comunicación NFC.');
    }

  } catch (error) {
    console.error('Error en la lectura NFC:', error);
    alert('No se pudo realizar la lectura NFC.');
  }
}


  abrirPerfil() {
    this.router.navigate(['/perfil']);
  }
  abrirHistorial() {
  this.router.navigate(['/historial']);
}

}
