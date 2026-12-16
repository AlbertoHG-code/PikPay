// Configuración para el emulador de Android: `npm run build:android`.
// Dentro del emulador, 10.0.2.2 es la PC donde corre el backend (localhost sería el propio emulador).
// Para un teléfono físico en la misma Wi-Fi, cambie la IP por la de la PC (ipconfig → IPv4).
export const environment = {
  production: false,
  apiUrl: 'http://10.0.2.2:8080',
  // Muestra botones para simular la aprobación del banco (perfil "simulado" del backend).
  simulador: true,
};
