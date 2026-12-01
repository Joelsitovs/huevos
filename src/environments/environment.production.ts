import type { FirebaseWebConfig } from './firebase-web-config';

/**
 * Mismos datos de la app web que en environment.ts.
 * `ng build` sustituye environment.ts por este archivo.
 * Pegue aquí también la configuración real antes de desplegar.
 */
export const environment: { production: boolean; firebase: FirebaseWebConfig } = {
  production: true,
  firebase: {
    apiKey: 'TU_API_KEY',
    authDomain: 'huevios-af440.firebaseapp.com',
    projectId: 'huevios-af440',
    storageBucket: 'huevios-af440.firebasestorage.app',
    messagingSenderId: 'TU_SENDER_ID',
    appId: 'TU_APP_ID',
  },
};
