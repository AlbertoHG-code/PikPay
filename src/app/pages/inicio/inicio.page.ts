
import { CommonModule } from '@angular/common';
import type { OnInit} from '@angular/core';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonIcon
} from '@ionic/angular';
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

import { ApiService } from '../../core/api.service';
import type { Transaccion } from '../../core/modelos';
import { SesionService } from '../../core/sesion.service';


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
  readonly movimientos = signal<Transaccion[]>([]);
  readonly cargandoHistorial = signal(false);

  private readonly api = inject(ApiService);
  readonly sesion = inject(SesionService);

  private readonly router = inject(Router);

  constructor() {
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

  /** Ionic lo llama cada vez que la pantalla se muestra: el historial queda al día tras pagar o cobrar. */
  ionViewWillEnter() {
    this.cargandoHistorial.set(true);
    this.api.transacciones(5).subscribe({
      next: (lista) => {
        this.movimientos.set(lista);
        this.cargandoHistorial.set(false);
      },
      error: () => this.cargandoHistorial.set(false),
    });
  }

  get nombre(): string {
    const u = this.sesion.usuario();
    return u ? `${u.nombre} ${u.apellidos}` : '';
  }

  titulo(t: Transaccion): string {
    const base = t.soyPagador ? 'Pago realizado' : 'Cobro recibido';
    switch (t.estado) {
      case 'COMPLETADA': return base;
      case 'EN_AUTORIZACION': return t.soyPagador ? 'Pago por autorizar' : 'Cobro en proceso';
      case 'DUPLICADA': return 'Pago duplicado (por devolver)';
      default: return t.soyPagador ? 'Pago no completado' : 'Cobro no completado';
    }
  }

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
    this.router.navigate(['/nfc'], {
      queryParams: { modo: this.modo }
    });
  }
}


 abrirHistorial() {
    this.router.navigate(['/historial']);
  }

 abrirPerfil() {
  this.router.navigate(['/perfil']);
}

}
