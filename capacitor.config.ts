import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.ionic.starter',
  appName: 'pikpay',
  webDir: 'www',
  // SOLO DESARROLLO: el backend local es http://, y Android bloquea por defecto el tráfico sin cifrar.
  // Con androidScheme 'http' la app corre en http://localhost (origen ya permitido en el CORS del backend).
  // Quitar este bloque cuando el backend tenga una URL https.
  server: {
    androidScheme: 'http',
    cleartext: true,
  },
};

export default config;
