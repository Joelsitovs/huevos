export const DURACION_MS = 300_000;

export interface TemporizadorDoc {
  active: boolean;
  startedAt: string;
  endsAt: string;
  durationMs: number;
  startedBy: string;
}

export type FaseTemporizador = 'reposo' | 'cuenta' | 'aviso';

export interface VistaTemporizador {
  fase: FaseTemporizador;
  restanteMs: number;
  pasadoMs: number;
  /** De 0 a 1. En aviso se queda en 1. */
  progreso: number;
  etiqueta: string;
  startedBy: string;
}

export function temporizadorEnReposo(): TemporizadorDoc {
  return { active: false, startedAt: '', endsAt: '', durationMs: DURACION_MS, startedBy: '' };
}

export function iniciarTemporizador(ahora: number, nombre: string): TemporizadorDoc {
  const startedAt = new Date(ahora).toISOString();
  const endsAt = new Date(ahora + DURACION_MS).toISOString();
  return {
    active: true,
    startedAt,
    endsAt,
    durationMs: DURACION_MS,
    startedBy: nombre.trim().slice(0, 40),
  };
}

export function desactivarTemporizador(): TemporizadorDoc {
  return temporizadorEnReposo();
}

export function normalizarTemporizador(raw: unknown): TemporizadorDoc {
  const vacio = temporizadorEnReposo();
  if (!raw || typeof raw !== 'object') return vacio;
  const data = raw as Record<string, unknown>;
  if (data['active'] !== true) return vacio;
  const startedAt = typeof data['startedAt'] === 'string' ? data['startedAt'] : '';
  const endsAt = typeof data['endsAt'] === 'string' ? data['endsAt'] : '';
  const inicio = Date.parse(startedAt);
  const fin = Date.parse(endsAt);
  if (!Number.isFinite(inicio) || !Number.isFinite(fin) || fin <= inicio) return vacio;
  const startedBy = typeof data['startedBy'] === 'string' ? data['startedBy'].trim().slice(0, 40) : '';
  return { active: true, startedAt, endsAt, durationMs: fin - inicio, startedBy };
}

export function textoCuenta(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutos = Math.floor(total / 60);
  const segundos = total % 60;
  return `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`;
}

export function vistaTemporizador(doc: TemporizadorDoc, ahora: number): VistaTemporizador {
  if (!doc.active) {
    return { fase: 'reposo', restanteMs: 0, pasadoMs: 0, progreso: 0, etiqueta: '05:00', startedBy: '' };
  }
  const inicio = Date.parse(doc.startedAt);
  const fin = Date.parse(doc.endsAt);
  const duracion = Math.max(1, fin - inicio);
  if (ahora >= fin) {
    const pasadoMs = ahora - fin;
    return {
      fase: 'aviso',
      restanteMs: 0,
      pasadoMs,
      progreso: 1,
      etiqueta: `+${textoCuenta(pasadoMs)}`,
      startedBy: doc.startedBy,
    };
  }
  const restanteMs = fin - ahora;
  const progreso = Math.min(1, Math.max(0, (ahora - inicio) / duracion));
  return {
    fase: 'cuenta',
    restanteMs,
    pasadoMs: 0,
    progreso,
    etiqueta: textoCuenta(restanteMs),
    startedBy: doc.startedBy,
  };
}

/** Aviso suave. Si el navegador bloquea el audio, el temporizador sigue en pantalla. */
export function avisarFin(): void {
  try {
    const Contexto =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Contexto) {
      const audio = new Contexto();
      const osc = audio.createOscillator();
      const volumen = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = 740;
      volumen.gain.setValueAtTime(0.0001, audio.currentTime);
      volumen.gain.exponentialRampToValueAtTime(0.06, audio.currentTime + 0.03);
      volumen.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.45);
      osc.connect(volumen);
      volumen.connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + 0.48);
      window.setTimeout(() => void audio.close(), 800);
    }
  } catch {
    // El navegador puede bloquear el audio hasta que haya un gesto.
  }
  try {
    navigator.vibrate?.([200, 90, 200]);
  } catch {
    // Vibrar no está en todos los navegadores.
  }
}
