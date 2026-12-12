
import { Component, OnInit } from '@angular/core';
import { CommonModule, ɵnormalizeQueryParams } from '@angular/common';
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

  constructor(private router: Router) {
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

  alert('Seleccionaste ' + metodo + ' para ' + this.modo);
}


 abrirPerfil() {
  this.router.navigate(['/perfil']);
}

}
