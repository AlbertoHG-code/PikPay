
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

import {
  IonContent,
  IonButton,
  IonIcon
} from '@ionic/angular';

import { addIcons } from 'ionicons';
import {
  arrowForwardOutline,
  atCircleSharp,
  cogSharp,
  personCircleOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-confirmacion',
  templateUrl: './confirmacion.page.html',
  styleUrls: ['./confirmacion.page.scss'],
  imports: [
    CommonModule,
    IonContent,
    IonButton,
    IonIcon
  ],
})
export class ConfirmacionPage {

  modo: 'pagar' | 'cobrar' = 'pagar';

  nombreUsuario: string = 'Anonimo A. B.';
  otraPersona: string = 'Comercio de prueba';

  concepto: string = 'Compra';
  metodo: string = 'Código corto';
  importe: number = 0;
  referencia: string = '';

  constructor(
    private router: Router,
    private route: ActivatedRoute
  ) {
    addIcons({
      arrowForwardOutline,
      personCircleOutline
    });

    this.route.queryParams.subscribe(params => {

      this.modo = params['modo'] === 'cobrar'
        ? 'cobrar'
        : 'pagar';

      this.otraPersona = params['destinatario'] ||
        (this.modo === 'pagar'
          ? 'Comercio de prueba'
          : 'Persona que paga');

      this.concepto = params['concepto'] || 'Compra';
      this.metodo = params['metodo'] || 'Código corto';
      this.importe = Number(params['importe']) || 0;
      this.referencia = params ['referencia'] || '';

    });
  }

  cancelarPago() {
    this.router.navigate(['/inicio']);
  }

  confirmarPago() {

    // Marcar el codigo como utilizado
    if (this.modo === 'pagar' && this.referencia) {

        let clave = '';

        if (this.metodo === 'Código QR'){
          clave = 'pikpay_qr_usados';

        }else if (this.metodo === 'Código corto'){
          clave = 'pikpay_codigo_usados';

        }else if (this.metodo === 'NFC'){
          clave = 'pikpay_nfc_usados';
        }
        
        if (clave) {
          const usados = JSON.parse(
            localStorage.getItem(clave) || '[]'
          );

        if (
          Array.isArray(usados)  &&
          !usados.includes(this.referencia)
        ){
          usados.push(this.referencia);

          localStorage.setItem(clave, JSON.stringify(usados)
        );
        }
      }
  }

      // Identificar quien paga y quien cobra
      const nombrePagador = this.modo === 'pagar'
      ? this.nombreUsuario
      : this.otraPersona;

      const nombreCobrador = this.modo === 'pagar'
      ? this.otraPersona
      : this.nombreUsuario;

      // Abrir el comprobante
      this.router.navigate(['/pago-completado'], {
        queryParams: {
          modo: this.modo,
          importe: this.importe,
          nombrePagador: nombrePagador,
          nombreCobrador: nombreCobrador,
          concepto: this.concepto,
          metodo: this.metodo,
          referencia: this.referencia
        }
  });
}

}