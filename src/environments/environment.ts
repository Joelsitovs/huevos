import type { FirebaseWebConfig } from './firebase-web-config';

/**
 * Configuración de la app web de Firebase.
 * Consola → proyecto huevios-af440 → Configuración del proyecto → Tus apps.
 * Pegue aquí los valores reales. Mientras apiKey, appId o messagingSenderId
 * sigan con el prefijo TU_, la planilla no intenta conectar y no se cae.
 */

export const environment: { production: boolean; firebase: FirebaseWebConfig } = {
  production: false,
  firebase: {
    apiKey: 'TU_API_KEY',
    authDomain: 'huevios-af440.firebaseapp.com',
    projectId: 'huevios-af440',
    storageBucket: 'huevios-af440.firebasestorage.app',
    messagingSenderId: 'TU_SENDER_ID',
    appId: 'TU_APP_ID',
  },
};
