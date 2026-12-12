
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent } from '@ionic/angular';

@Component({
  selector: 'app-pago-completado',
  templateUrl: './pago-completado.page.html',
  styleUrls: ['./pago-completado.page.scss'],
  imports: [
    CommonModule,
    IonContent
  ],
})
export class PagoCompletadoPage {

  modo: 'pagar' | 'cobrar' = 'pagar';

  importe: number = 0;
  nombrePagador: string = 'Persona que paga';
  nombreCobrador: string = 'Comercio de prueba';
  concepto: string = 'Compra';
  metodo: string = 'Código QR';
  referencia: string = '';
  fechaOperacion: string = '';

  constructor(
    private router: Router,
    private route: ActivatedRoute
  ) {

    this.route.queryParams.subscribe(params => {

      this.modo = params['modo'] === 'cobrar'
        ? 'cobrar'
        : 'pagar';

      this.importe = Number(params['importe']) || 0;
      this.nombrePagador = params['nombrePagador'] || 'Persona que paga';
      this.nombreCobrador = params['nombreCobrador'] || 'Comercio de prueba';
      this.concepto = params['concepto'] || 'Compra';
      this.metodo = params['metodo'] || 'Código QR';
      this.referencia = params['referencia'] || '';

      this.fechaOperacion = new Date().toLocaleString('es-MX');
    });

  }

  regresarInicio() {
    this.router.navigate(['/inicio']);
  }

}
