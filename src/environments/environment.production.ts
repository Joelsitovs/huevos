import type { FirebaseWebConfig } from './firebase-web-config';

/** Misma app web que environment.ts. `ng build` sustituye el archivo de desarrollo por este. */
export const environment: { production: boolean; firebase: FirebaseWebConfig } = {
  production: true,
  firebase: {
    apiKey: 'AIzaSyBzu_AFssbcu-ct46kz_WsQI3eGmnhJ_2Y',
    authDomain: 'huevios-af440.firebaseapp.com',
    projectId: 'huevios-af440',
    storageBucket: 'huevios-af440.firebasestorage.app',
    messagingSenderId: '352276254888',
    appId: '1:352276254888:web:c278d8b831b08c1301b29d',
    measurementId: 'G-V5ECSRW8HB',
  },
};
