import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonInput,
  IonButton,
  IonLabel
} from '@ionic/angular';

import { Router } from '@angular/router';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    IonContent,
    IonInput,
    IonButton,
    IonLabel,
    FormsModule
  ],
})
export class HomePage {
  correo: string = '';
  contrasena: string = '';

  constructor(private router: Router) {}

  iniciarSesion() {
    if (this.correo.trim() === '' || this.contrasena.trim() === '') {
      alert('Por favor, completa todos los campos.');
      return;
    }

    this.router.navigate(['/inicio']);
  }
}