import { environment } from '../../environments/environment';
import type { FirebaseWebConfig } from '../../environments/firebase-web-config';

const MARCA_PENDIENTE = /^(TU_|REEMPLAZAR|YOUR_|placeholder)/i;

/** True solo cuando la config web deja de ser el ejemplo del repositorio. */
export function firebaseConfigValida(cfg: FirebaseWebConfig = environment.firebase): boolean {
  if (cfg.projectId !== 'huevios-af440') return false;
  const credenciales = [cfg.apiKey, cfg.appId, cfg.messagingSenderId];
  const completas = credenciales.every((valor) => {
    const limpio = valor.trim();
    return limpio.length >= 6 && !MARCA_PENDIENTE.test(limpio);
  });
  return completas && cfg.apiKey.trim().length >= 20 && cfg.authDomain.trim().length > 0;
}
