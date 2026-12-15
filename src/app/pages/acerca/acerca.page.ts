import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import {
  IonContent,
  IonIcon,
  IonAccordion,
  IonAccordionGroup,
  IonItem,
  IonLabel
} from '@ionic/angular';

import { addIcons } from 'ionicons';

import {
  arrowBackOutline,
  informationCircleOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-acerca',
  templateUrl: './acerca.page.html',
  styleUrls: ['./acerca.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonIcon,
    IonAccordion,
    IonAccordionGroup,
    IonItem,
    IonLabel
  ]
})
export class AcercaPage {

  constructor(private router: Router) {
    addIcons({
      arrowBackOutline,
      informationCircleOutline
    });
  }

  regresarPerfil() {
    this.router.navigate(['/perfil']);
  }

  preguntas = [
    {
      id: 'p1',
      pregunta: '¿Cómo puedo realizar un pago?',
      respuesta: 'En Inicio selecciona Pagar, elige el método que prefieras (QR, NFC o Código), sigue las instrucciones y revisa los datos del destinatario y el importe antes de confirmar.'
    },
    {
      id: 'p2',
      pregunta: '¿Cómo puedo recibir un pago?',
      respuesta: 'En Inicio selecciona Cobrar, elige QR, NFC o Código y prepara una solicitud de cobro para que la otra persona pueda realizar el pago.'
    },
    {
      id: 'p3',
      pregunta: '¿Cómo funciona el pago mediante QR?',
      respuesta: 'El receptor genera una solicitud QR y la persona que paga la escanea. Después podrá revisar los datos de la operación antes de continuar.'
    },
    {
      id: 'p4',
      pregunta: '¿Cómo funciona el pago mediante NFC?',
      respuesta: 'Los dispositivos compatibles intercambian una referencia de pago al acercarse. Es necesario tener activado el NFC y seguir las instrucciones de la aplicación.'
    },
    {
      id: 'p5',
      pregunta: '¿Cómo funciona el código corto?',
      respuesta: 'El receptor genera un código corto y lo comparte con quien realizará el pago. La otra persona lo introduce en PikPaY para consultar la solicitud.'
    },
    {
      id: 'p6',
      pregunta: '¿Cuánto tiempo dura una solicitud de pago?',
      respuesta: 'Las solicitudes QR, NFC y de código corto están diseñadas para tener una vigencia de 1 minuto. Después de vencer será necesario generar una nueva solicitud.'
    },
    {
      id: 'p7',
      pregunta: '¿Una solicitud puede utilizarse más de una vez?',
      respuesta: 'No. Cada referencia debe ser única y de un solo uso. El servidor deberá validar su vigencia y evitar que se procese nuevamente.'
    },
    {
      id: 'p8',
      pregunta: '¿Cuándo se considera confirmado un pago?',
      respuesta: 'El pago solamente debe mostrarse como completado cuando el servidor confirme que la operación se realizó correctamente. Escanear un QR o leer una referencia NFC no significa que el dinero ya se haya transferido.'
    },
    {
      id: 'p9',
      pregunta: '¿Dónde puedo consultar mis movimientos?',
      respuesta: 'En Inicio selecciona Ver todos, dentro de Historial de movimientos. Por el momento, los registros mostrados son ejemplos de demostración.'
    }
  ];

}