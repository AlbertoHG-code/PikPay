
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';

import {
  IonContent,
  IonIcon,
  IonInput,
  IonButton,
  IonLabel
} from '@ionic/angular';

import { addIcons } from 'ionicons';
import {
  homeOutline,
  keypadOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-codigo',
  templateUrl: './codigo.page.html',
  styleUrls: ['./codigo.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonIcon,
    IonInput,
    IonButton,
    IonLabel
  ],
})
export class CodigoPage {

  modo: 'pagar' | 'cobrar' = 'pagar';

  digitos: string[] = ['', '', '', '', '', ''];

  importe: string = '';
  codigoGenerado: string = '';
  codigoIngresado: string = '';
  enfocado: boolean = false;
  importeGenerado: number = 0;

  constructor(
    private router: Router,
    private route: ActivatedRoute
  ) {
    addIcons({
      homeOutline,
      keypadOutline
    });

    this.route.queryParams.subscribe(params => {

      this.modo = params['modo'] === 'cobrar'
        ? 'cobrar'
        : 'pagar';

      this.digitos = ['', '', '', '', '', ''];
      this.codigoIngresado = '';

      if (this.modo === 'cobrar') {

        const datos = localStorage.getItem(
          'pikpay_solicitud_codigo'
        );

        if (datos) {
          const solicitud = JSON.parse(datos);

          this.codigoGenerado = solicitud.codigo;
          this.importeGenerado = solicitud.importe;
          this.importe = solicitud.importe.toString();
        }

      } else {
        this.importe = '';
      }

    });

  } // Cierre correcto del constructor

  actualizarCodigo(event: Event) {
    const input = event.target as HTMLInputElement;

    const codigo = input.value.replace(/\D/g, '').slice(0, 6);

    this.codigoIngresado = codigo;

    this.digitos = Array.from(
      { length: 6 },
      (_, i) => codigo[i] || ''
    );

    input.value = codigo;
  }

  generarCodigo() {
    const monto = Number(this.importe);

    if (!this.importe || !Number.isFinite(monto) || monto <= 0) {
      alert('Ingresa un importe válido.');
      return;
    }

    this.codigoGenerado = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    this.importeGenerado = monto;

    const ahora = Date.now();

    const solicitud = {
      codigo: this.codigoGenerado,
      importe: this.importeGenerado,
      destinatario: 'Comercio de prueba',
      concepto: 'Compra de prueba',
      fechaCreacion: ahora,
      fechaExpiracion: ahora + 60000
    };

    localStorage.setItem(
      'pikpay_solicitud_codigo',
      JSON.stringify(solicitud)
    );

    alert(
      'Código generado: ' + this.codigoGenerado +
      '\nImporte: $' + this.importeGenerado.toFixed(2) + ' MXN' + '\nVigencia: 1 minuto'
    );
  }

  buscarCodigo() {
    const codigo = this.codigoIngresado;

    if (codigo.length !== 6) {
      alert('Debes introducir los seis dígitos.');
      return;
    }

    const datosGuardados = localStorage.getItem(
      'pikpay_solicitud_codigo'
    );

    if (!datosGuardados) {
      alert('No se encontró ninguna solicitud de cobro.');
      return;
    }

    const solicitud = JSON.parse(datosGuardados);

    if (codigo !== solicitud.codigo){
      alert('El codigo no es valido.');
      return;
    }

    // Comprobar si le codigo ya vencio 
    if(
      !Number.isFinite(solicitud.fechaExpiracion) ||
      Date.now() >= solicitud.fechaExpiracion
    ){
      alert('Este codigo ha vencido. Solicita uno nuevo.');
      return;
    }

    // Comprobvar si el codigo fue utilizado
    const codigoUsados = JSON.parse(
      localStorage.getItem('pikpay_codigo_usados') || '[]'
    );
    if(
      Array.isArray(codigoUsados) &&
      codigoUsados.includes(solicitud.codigo)
    ){
      alert('Este codigo ya fue utilizado');
      return;
    }

    this.router.navigate(['/confirmacion'], {
      queryParams: {
        modo: this.modo,
        destinatario: solicitud.destinatario,
        concepto: solicitud.concepto,
        metodo: 'Código corto',
        importe: solicitud.importe,
        referencia: solicitud.codigo
      }
    });
  }

  regresarInicio() {
    this.router.navigate(['/inicio']);
  }

}
