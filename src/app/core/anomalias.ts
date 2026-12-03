import { calcularConteo, HORAS, NAVE_IDS, type DiaProduccion, type Hora, type NaveId } from './modelo';

/** Por debajo de esto, 5 frente a 8 no es un aviso. */
export const MIN_DIFERENCIA_ANOMALIA = 30;
/** Desvío mínimo frente a la mediana de todas las naves de esa hora. */
export const UMBRAL_ANOMALIA = 0.3;
/** Hace falta este mínimo de naves con huevos para comparar. */
export const MIN_NAVES_ANOMALIA = 3;

export interface PuntoNave {
  id: NaveId;
  nombre: string;
  buenos: number;
}

export interface Anomalia {
  id: NaveId;
  nombre: string;
  hora: Hora;
  buenos: number;
  mediana: number;
  otras: PuntoNave[];
  confirmada: boolean;
}

export function mediana(valores: readonly number[]): number {
  const orden = [...valores].sort((a, b) => a - b);
  const medio = Math.floor(orden.length / 2);
  if (orden.length % 2 === 1) return orden[medio] ?? 0;
  return ((orden[medio - 1] ?? 0) + (orden[medio] ?? 0)) / 2;
}

export function esAnomalia(valor: number, referencia: number): boolean {
  if (referencia <= 0) return false;
  const diferencia = Math.abs(valor - referencia);
  if (diferencia < MIN_DIFERENCIA_ANOMALIA) return false;
  return diferencia / referencia >= UMBRAL_ANOMALIA;
}

export function textoAnomalia(aviso: Anomalia): string {
  const otras = aviso.otras.map((nave) => `${nave.nombre}: ${nave.buenos}`).join(', ');
  return `Posible anomalía a las ${aviso.hora}: ${aviso.buenos} huevos frente a ~${Math.round(aviso.mediana)} del grupo (${otras}). Revisa si es correcto.`;
}

export function agruparPorHora(avisos: readonly Anomalia[]): Array<{ hora: Hora; avisos: Anomalia[] }> {
  return HORAS.flatMap((hora) => {
    const delHora = avisos
      .filter((aviso) => aviso.hora === hora)
      .sort((a, b) => NAVE_IDS.indexOf(a.id) - NAVE_IDS.indexOf(b.id));
    return delHora.length ? [{ hora, avisos: delHora }] : [];
  });
}

export function anomaliasDelDia(
  dia: DiaProduccion,
  nombres: ReadonlyArray<{ id: NaveId; nombre: string }>,
): Anomalia[] {
  const nombreDe = new Map(nombres.map((nave) => [nave.id, nave.nombre]));
  return HORAS.flatMap((hora) => anomaliasEnHora(dia, hora, nombreDe));
}

function anomaliasEnHora(
  dia: DiaProduccion,
  hora: Hora,
  nombreDe: Map<NaveId, string>,
): Anomalia[] {
  const presentes: PuntoNave[] = [];
  for (const id of NAVE_IDS) {
    const buenos = calcularConteo(dia.naves[id].horas[hora]).buenos;
    if (buenos == null || buenos <= 0) continue;
    presentes.push({ id, nombre: nombreDe.get(id) ?? id, buenos });
  }
  if (presentes.length < MIN_NAVES_ANOMALIA) return [];

  const referencia = mediana(presentes.map((nave) => nave.buenos));
  const candidatas = presentes.filter((nave) => esAnomalia(nave.buenos, referencia));
  const mayoria = candidatas.length * 2 > presentes.length;
  const elegidas = mayoria
    ? candidatas
        .sort(
          (a, b) =>
            Math.abs(b.buenos - referencia) / referencia - Math.abs(a.buenos - referencia) / referencia,
        )
        .slice(0, 1)
    : candidatas;

  return elegidas.map((nave) => {
    const guardado = dia.camara.horas[hora].naves[nave.id].anomaliaOk;
    return {
      ...nave,
      hora,
      mediana: referencia,
      otras: presentes.filter((item) => item.id !== nave.id),
      confirmada: guardado === nave.buenos,
    };
  });
}
