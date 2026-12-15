import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import {
  IonContent,
  IonIcon,
  IonButton
} from '@ionic/angular';

import { addIcons } from 'ionicons';

import {
  arrowBackOutline,
  callOutline,
  mailOutline,
  timeOutline,
  chatbubbleEllipsesOutline,
  headsetOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-atencion-cliente',
  templateUrl: './atencion-cliente.page.html',
  styleUrls: ['./atencion-cliente.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    IonButton
  ]
})
export class AtencionClientePage {

  telefonoContacto: string = 'Por definir';
  correoContacto: string = 'Por definir';
  horarioAtencion: string = 'Por definir';

  constructor(private router: Router) {
    addIcons({
      arrowBackOutline,
      callOutline,
      mailOutline,
      timeOutline,
      chatbubbleEllipsesOutline,
      headsetOutline
    });
  }

  regresarPerfil() {
    this.router.navigate(['/perfil']);
  }

  llamarSoporte() {
    if (this.telefonoContacto === 'Por definir') {
      alert('El número de atención al cliente todavía no está configurado.');
      return;
    }

    window.location.href = 'tel:' + this.telefonoContacto;
  }

  enviarCorreo() {
    if (this.correoContacto === 'Por definir') {
      alert('El correo de soporte todavía no está configurado.');
      return;
    }

    window.location.href = 'mailto:' + this.correoContacto;
  }
}