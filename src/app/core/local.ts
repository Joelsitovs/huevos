import {
  actualizadoDe,
  normalizarDia,
  normalizarNaves,
  type ConfigNaves,
  type DiaProduccion,
} from './modelo';

const PREFIJO = 'huevios.v1';

export function claveDia(fecha: string): string {
  return `${PREFIJO}.dia.${fecha}`;
}

export function claveConfig(): string {
  return `${PREFIJO}.config`;
}

export function claveNombre(): string {
  return `${PREFIJO}.nombre`;
}

function leer(clave: string): unknown {
  try {
    const raw = localStorage.getItem(clave);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function guardar(clave: string, valor: unknown): void {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // El navegador puede rechazar el almacenamiento (modo privado, cuota).
  }
}

export function leerDiaLocal(fecha: string): DiaProduccion | null {
  const raw = leer(claveDia(fecha));
  if (!raw) return null;
  const dia = normalizarDia(fecha, raw);
  if (!dia.actualizadoEn) return null;
  return dia;
}

export function guardarDiaLocal(dia: DiaProduccion): void {
  guardar(claveDia(dia.fecha), dia);
}

export function leerConfigLocal(): ConfigNaves | null {
  const raw = leer(claveConfig());
  if (!raw) return null;
  const actualizadoEn = actualizadoDe(raw);
  if (!actualizadoEn) return null;
  return { naves: normalizarNaves(raw), actualizadoEn };
}

export function guardarConfigLocal(config: ConfigNaves): void {
  guardar(claveConfig(), config);
}

export function leerNombreLocal(): string {
  try {
    return (localStorage.getItem(claveNombre()) ?? '').trim().slice(0, 40);
  } catch {
    return '';
  }
}

export function guardarNombreLocal(nombre: string): void {
  try {
    localStorage.setItem(claveNombre(), nombre.trim().slice(0, 40));
  } catch {
    // El navegador puede rechazar el almacenamiento.
  }
}
