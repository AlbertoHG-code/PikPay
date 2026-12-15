
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonContent,
  IonIcon,
  IonButton
  
} from '@ionic/angular';

import { Router } from '@angular/router';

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

  constructor(private router: Router) {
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

 agregarCuenta() {
  this.router.navigate(['/cuentas']);
}

  abrirInformacion() {
  this.router.navigate(['/informacion-personal']);
}

  abrirAtencion() {
  this.router.navigate(['/atencion-cliente']);
}

 abrirAcerca() {
  this.router.navigate(['/acerca']);
}

  regresarInicio() {
  this.router.navigate(['/inicio']);
}

  cerrarSesion() {
    this.router.navigate(['/home']);
  }
}
