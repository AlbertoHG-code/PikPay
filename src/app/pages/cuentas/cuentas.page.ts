import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import {
  IonContent,
  IonIcon
} from '@ionic/angular';

import { addIcons } from 'ionicons';

import {
  arrowBackOutline,
  cardOutline,
  personOutline,
  keyOutline,
  addCircleOutline,
  trashOutline,
  saveOutline,
  informationCircleOutline
} from 'ionicons/icons';

interface CuentaVinculada {
  id: number;
  titular: string;
  clabe: string;
  alias: string;
}

@Component({
  selector: 'app-cuentas',
  templateUrl: './cuentas.page.html',
  styleUrls: ['./cuentas.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonIcon
  ]
})
export class CuentasPage {

  nombreTitular: string = '';
  clabe: string = '';
  alias: string = '';

  cuentas: CuentaVinculada[] = [];

  private siguienteId = 1;

  constructor(private router: Router) {
    addIcons({
      arrowBackOutline,
      cardOutline,
      personOutline,
      keyOutline,
      addCircleOutline,
      trashOutline,
      saveOutline,
      informationCircleOutline
    });
  }

  regresarPerfil() {
    this.router.navigate(['/perfil']);
  }

  agregarCuenta() {

    if (!this.nombreTitular.trim()) {
      alert('Ingresa el nombre completo del titular.');
      return;
    }

    if (!/^\d{18}$/.test(this.clabe)) {
      alert('La CLABE debe contener exactamente 18 dígitos.');
      return;
    }

    if (this.cuentas.some(cuenta => cuenta.clabe === this.clabe)) {
      alert('Esta cuenta ya está registrada.');
      return;
    }

    const nuevaCuenta: CuentaVinculada = {
      id: this.siguienteId++,
      titular: this.nombreTitular.trim(),
      clabe: this.clabe,
      alias: this.alias.trim()
    };

    this.cuentas.push(nuevaCuenta);

    this.nombreTitular = '';
    this.clabe = '';
    this.alias = '';

    alert(
      'Cuenta agregada a esta sesión. ' +
      'El registro definitivo estará disponible al conectar el backend.'
    );
  }

  eliminarCuenta(id: number) {

    const confirmar = window.confirm(
      '¿Estás seguro de eliminar esta cuenta?'
    );

    if (!confirmar) {
      return;
    }

    this.cuentas = this.cuentas.filter(
      cuenta => cuenta.id !== id
    );
  }
}