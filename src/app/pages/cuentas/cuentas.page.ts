import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import {
  IonContent,
  IonIcon,
  IonSpinner
} from '@ionic/angular';

import { addIcons } from 'ionicons';

import {
  arrowBackOutline,
  cardOutline,
  personOutline,
  keyOutline,
  addCircleOutline,
  saveOutline,
  informationCircleOutline
} from 'ionicons/icons';

import { ApiService, mensajeError } from '../../core/api.service';
import type { Cuenta } from '../../core/modelos';
import { SesionService } from '../../core/sesion.service';

/**
 * Cuentas CLABE donde el usuario recibe los pagos CoDi. Las cuentas se registran en el
 * backend, que valida la CLABE (dígito verificador y banco) y la da de alta en el proveedor.
 */
@Component({
  selector: 'app-cuentas',
  templateUrl: './cuentas.page.html',
  styleUrls: ['./cuentas.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonIcon,
    IonSpinner
  ]
})
export class CuentasPage {

  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  nombreTitular: string = '';
  clabe: string = '';
  alias: string = '';

  // Signals: la app no usa zone.js; así la pantalla se actualiza al llegar la respuesta del backend.
  readonly cuentas = signal<Cuenta[]>([]);
  readonly cargando = signal(false);
  readonly guardando = signal(false);

  constructor() {
    addIcons({
      arrowBackOutline,
      cardOutline,
      personOutline,
      keyOutline,
      addCircleOutline,
      saveOutline,
      informationCircleOutline
    });
    const u = inject(SesionService).usuario();
    if (u) this.nombreTitular = `${u.nombre} ${u.apellidos}`;
  }

  ionViewWillEnter() {
    this.cargar();
  }

  private cargar() {
    this.cargando.set(true);
    this.api.cuentas().subscribe({
      next: (c) => {
        this.cuentas.set(c);
        this.cargando.set(false);
      },
      error: (e) => {
        this.cargando.set(false);
        alert(mensajeError(e));
      },
    });
  }

  estadoCuenta(c: Cuenta): string {
    return {
      ACTIVE: 'Activa para CoDi',
      PENDING: 'En activación',
      PROCESSING: 'En activación',
      ERROR: 'Rechazada'
    }[c.codiStatus];
  }

  regresarPerfil() {
    this.router.navigate(['/perfil']);
  }

  agregarCuenta() {

    const clabe = this.clabe.replace(/\D/g, '');

    if (!this.nombreTitular.trim()) {
      alert('Ingresa el nombre completo del titular.');
      return;
    }

    if (!/^\d{18}$/.test(clabe)) {
      alert('La CLABE debe contener exactamente 18 dígitos.');
      return;
    }

    this.guardando.set(true);
    this.api.agregarCuenta(clabe, this.nombreTitular.trim(), this.alias.trim()).subscribe({
      next: (c) => {
        this.guardando.set(false);
        this.cuentas.update((lista) => [...lista, c]);
        this.clabe = '';
        this.alias = '';
        alert(c.codiStatus === 'ACTIVE'
          ? `Cuenta ${c.banco} •••• ${c.terminacion} lista para recibir pagos.`
          : `Cuenta registrada. Tu banco la está activando para CoDi.`);
      },
      error: (e) => {
        this.guardando.set(false);
        alert(mensajeError(e));
      },
    });
  }
}
