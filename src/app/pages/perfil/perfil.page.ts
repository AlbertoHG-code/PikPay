
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonContent,
  IonIcon,
  IonButton
  
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  personOutline,
  cardOutline,
  addCircleOutline,
  chevronForwardOutline,
  personCircleOutline,
  headsetOutline,
  informationCircleOutline,
  logOutOutline,
  homeOutline
} from 'ionicons/icons';

import { ApiService } from '../../core/api.service';
import type { Cuenta } from '../../core/modelos';
import { SesionService } from '../../core/sesion.service';


@Component({
  selector: 'app-perfil',
  templateUrl: './perfil.page.html',
  styleUrls: ['./perfil.page.scss'],
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    IonButton
  ],
})
export class PerfilPage {

  private readonly api = inject(ApiService);
  readonly sesion = inject(SesionService);
  readonly cuentas = signal<Cuenta[]>([]);
  readonly cargandoCuentas = signal(false);

  private readonly router = inject(Router);

  constructor() {
    addIcons({
      personOutline,
      cardOutline,
      addCircleOutline,
      chevronForwardOutline,
      personCircleOutline,
      headsetOutline,
      informationCircleOutline,
      logOutOutline,
      homeOutline
    });
  }

  ionViewWillEnter() {
    this.cargandoCuentas.set(true);
    this.api.cuentas().subscribe({
      next: (c) => {
        this.cuentas.set(c);
        this.cargandoCuentas.set(false);
      },
      error: () => this.cargandoCuentas.set(false),
    });
  }

  estadoCuenta(c: Cuenta): string {
    return { ACTIVE: 'Activa para CoDi', PENDING: 'En activación', PROCESSING: 'En activación', ERROR: 'Rechazada' }[c.codiStatus];
  }

  agregarCuenta() {
    this.router.navigate(['/cuenta']);
  }

  abrirInformacion() {
    alert('Próximamente podrás consultar tu información personal.');
  }

  abrirAtencion() {
    alert('Próximamente estará disponible la atención al cliente.');
  }

  abrirAcerca() {
    alert('Próximamente encontrarás información sobre PikPaY.');
  }
  regresarInicio() {
  this.router.navigate(['/inicio']);
}

  cerrarSesion() {
    this.api.logout().subscribe({ error: () => undefined });
    this.router.navigate(['/home'], { replaceUrl: true });
  }
}
