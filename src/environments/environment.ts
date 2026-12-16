// Configuración de desarrollo. `ng build` (producción) usa environment.prod.ts.
//
// apiUrl = dirección del backend Pago Express (Spring Boot):
//   - Navegador (ng serve / ionic serve):  http://localhost:8080
//   - Emulador de Android:                  http://10.0.2.2:8080
//   - Teléfono físico en la misma red Wi-Fi: http://<IP de la PC>:8080  (ipconfig en Windows)
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080',
  // Muestra botones para simular la aprobación del banco (perfil "simulado" del backend).
  simulador: true,
};
