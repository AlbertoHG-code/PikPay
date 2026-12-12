
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';

import {
  IonContent,
  IonIcon,
  IonButton,
  IonInput,
  IonLabel
} from '@ionic/angular';

import { addIcons } from 'ionicons';
import {
  homeOutline,
  qrCodeOutline
} from 'ionicons/icons';

import * as QRCode from 'qrcode';
import {
  CapacitorBarcodeScanner,
  CapacitorBarcodeScannerTypeHint
} from '@capacitor/barcode-scanner';
@Component({
  selector: 'app-qr',
  templateUrl: './qr.page.html',
  styleUrls: ['./qr.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonIcon,
    IonButton,
    IonInput,
    IonLabel
  ],
})
export class QrPage {

  modo: 'pagar' | 'cobrar' = 'pagar';

  importe: string = '';
  qrImagen: string = '';
  referencia: string = '';

  constructor(
    private router: Router,
    private route: ActivatedRoute
  ) {
    addIcons({
      homeOutline,
      qrCodeOutline
    });

    this.route.queryParams.subscribe(params => {
      this.modo = params['modo'] === 'cobrar'
        ? 'cobrar'
        : 'pagar';
    });
  }

  async generarQR() {

    const monto = Number(this.importe);

    if (!this.importe || !Number.isFinite(monto) || monto <= 0) {
      alert('Ingresa un importe válido.');
      return;
    }

    this.referencia = 'QR' + Date.now().toString();
    const ahora = Date.now();

    const solicitud = {
      tipo: 'PikPaY',
      referencia: this.referencia,
      importe: monto,
      destinatario: 'Comercio de prueba',
      concepto: 'Compra de prueba',
      fechaCreacion: ahora,
      fechaExpiracion: ahora + (60 * 1000)
    };

    try {

      const contenidoQR = JSON.stringify(solicitud);

      this.qrImagen = await QRCode.toDataURL(contenidoQR, {
        width: 280,
        margin: 2,
        errorCorrectionLevel: 'M'
      });

      localStorage.setItem(
        'pikpay_solicitud_qr',
        JSON.stringify(solicitud)
      );

    } catch (error) {
      console.error('Error al generar QR:', error);
      alert('No se pudo generar el código QR.');
    }
  }
  async escanearQR() {
  try {
    const resultado = await CapacitorBarcodeScanner.scanBarcode({
      hint: CapacitorBarcodeScannerTypeHint.QR_CODE
    });

    const contenido = resultado.ScanResult;

    if (!contenido) {
      alert('No se detectó ningún código QR.');
      return;
    }

    let solicitud: any;

    try {
      solicitud = JSON.parse(contenido);
    } catch {
      alert('El código QR no pertenece a una solicitud válida de PikPaY.');
      return;
    }

    if (
      solicitud.tipo !== 'PikPaY' ||
      !solicitud.referencia ||
      !Number.isFinite(Number(solicitud.importe)) ||
      Number(solicitud.importe) <= 0 ||
      !Number.isFinite(solicitud.fechaExpiracion) ||
      !Number.isFinite(solicitud.fechaCreacion)
    ) {
      alert('Los datos del código QR no son válidos.');
      return;
    }

    //Comprobar que el QR no haya vencido 
    if (Date.now() > solicitud.fechaExpiracion){
      alert('Este codigo ha vencido. Solicita uno nuevo.');
      return;
    }
    
    //Comprobar que el QR tenga un avigencia maxima de un minuto 
    if (
      solicitud.fechaExpiracion - solicitud.fechaCreacion !== 60000
    ) {
      alert('La vigencia del codigo QR no es valida. ');
      return;
    }

    //Comprobar si el QR y afue utilizado
    const codigoUsado = JSON.parse(
      localStorage.getItem('pikpay_qr_usados') || '[]'
    );

    if( 
      Array.isArray(codigoUsado) &&
      codigoUsado.includes(solicitud.referencia)
    ){
      alert('Este codigo QR ya fue utilizado.');
      return;
    }


    this.router.navigate(['/confirmacion'], {
      queryParams: {
        modo: 'pagar',
        destinatario: solicitud.destinatario,
        concepto: solicitud.concepto,
        metodo: 'Código QR',
        importe: solicitud.importe,
        referencia: solicitud.referencia
      }
    });

  } catch (error) {
    console.error('Error al escanear QR:', error);
    alert('No se pudo abrir el escáner QR.');
  }
}
  regresarInicio() {
    this.router.navigate(['/inicio']);
  }

}
