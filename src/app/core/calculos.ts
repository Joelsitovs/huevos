import {
  CAMPOS_ENTRADA,
  HORA_FIN,
  HORAS,
  NAVE_IDS,
  calcularConteo,
  type CampoConteo,
  type ConteoHora,
  type DiaProduccion,
  type Hora,
  type NaveId,
} from './modelo';

/** La cantidad de cámara de esa nave y hora es exactamente sus huevos buenos. */
export function cantidadCamara(dia: DiaProduccion, naveId: NaveId, hora: Hora): number | null {
  const buenos = calcularConteo(dia.naves[naveId].horas[hora]).buenos;
  if (buenos == null) return null;
  return Math.max(0, buenos);
}

export interface SumasConteo {
  suelo: number;
  anadidos: number;
  totales: number;
  buenos: number;
  rotos: number;
  sucios: number;
  chicos: number;
  grandes: number;
  deformados: number;
  clasificacion: number;
  diferencia: number;
  tieneDatos: boolean;
}

export interface FilaNave {
  hora: Hora;
  conteo: ConteoHora;
  diferencia: number | null;
}

export interface VistaNave {
  filas: FilaNave[];
  hastaCierre: SumasConteo;
  dia: SumasConteo;
}

export interface CeldaCamaraVista {
  cantidad: number | null;
  responsable: string;
  subtotal: number;
  ajuste: number;
  buenos: number | null;
}

export interface FilaCamara {
  hora: Hora;
  naves: Record<NaveId, CeldaCamaraVista>;
  totales: number;
  esperado: number;
  recuentoReal: number | null;
  /** Huevos físicos de esta hora menos el stock que ya estaba de ayer. */
  netoHoy: number | null;
  diferenciaRecuento: number | null;
  responsableCamara: string;
}

export interface CruceNave {
  id: NaveId;
  /** Huevos buenos sumados desde las 05:00 hasta esta hora. */
  buenos: number | null;
  /** Subtotal de cámara de esa nave desde las 05:00 hasta esta hora. */
  cantidad: number | null;
  /** Subtotal de cámara − huevos buenos acumulados. Las dos cifras son acumuladas. */
  diferencia: number | null;
  /** Huevos añadidos sumados desde las 05:00 hasta esta hora. */
  anadidos: number | null;
  /** Huevos buenos solo de esta hora. */
  buenosHora: number | null;
  /** Cantidad de cámara solo de esta hora. */
  cantidadHora: number | null;
  /** Cantidad de esta hora − huevos buenos de esta hora. Nunca mezcla con el acumulado. */
  diferenciaHora: number | null;
  /** Huevos añadidos solo de esta hora. */
  anadidosHora: number | null;
  /** Buenos + rotos + sucios + chicos + grandes + deformados − totales, solo de esta hora. */
  descuadreInterno: number | null;
  coincideConRecuento: boolean;
}

export interface CruceHora {
  hora: Hora;
  esperado: number;
  recuento: number | null;
  diferencia: number | null;
  naves: CruceNave[];
  /** Las naves cuadran y el desfase está en el recuento físico. */
  desfaseFisico: boolean;
}

export interface TotalCamara {
  /** Huevos que ya estaban en la cámara al abrir el día. */
  ayer: number;
  /** Huevos buenos de hoy, sumados en las cuatro naves. */
  bruto: number;
  ajuste: number;
  /** Cierre del día: ayer + hoy + ajuste. Es el stock de mañana. */
  total: number;
  tieneAjuste: boolean;
}

export interface ResumenNave {
  hastaCierre: SumasConteo;
  dia: SumasConteo;
}

export interface ResumenDia {
  hastaCierre: SumasConteo;
  dia: SumasConteo;
  porNave: Record<NaveId, ResumenNave>;
  camara: TotalCamara;
  diferenciaCamaraBuenos: number;
  recuento: ResumenRecuento;
}

export interface ResumenRecuento {
  esperado: number;
  contado: number;
  neto: number | null;
  stockAyer: number;
  diferencia: number | null;
  horasContadas: number;
  horas: Array<{
    hora: Hora;
    esperado: number;
    contado: number | null;
    diferencia: number | null;
  }>;
}

const CAMPOS: CampoConteo[] = [
  'suelo',
  'anadidos',
  'totales',
  'buenos',
  'rotos',
  'sucios',
  'chicos',
  'grandes',
  'deformados',
];

export function diferenciaFila(fila: ConteoHora): number | null {
  const calculado = calcularConteo(fila);
  if (calculado.totales == null) return null;
  if ((calculado.buenos ?? 0) < 0) return -(calculado.buenos ?? 0);
  return 0;
}

export function sumarHoras(horas: Record<Hora, ConteoHora>, hasta: Hora): SumasConteo {
  const sumas = sumasVacias();
  for (const hora of HORAS) {
    if (hora > hasta) break;
    const fila = calcularConteo(horas[hora]);
    for (const campo of CAMPOS) {
      const valor = fila[campo];
      if (valor == null) continue;
      sumas[campo] += valor;
    }
    if (CAMPOS_ENTRADA.some((campo) => horas[hora][campo] != null)) sumas.tieneDatos = true;
  }
  return cerrarSumas(sumas);
}

export function vistaNave(horas: Record<Hora, ConteoHora>, horaCierre: Hora): VistaNave {
  return {
    filas: HORAS.map((hora) => {
      const conteo = calcularConteo(horas[hora]);
      return { hora, conteo, diferencia: diferenciaFila(conteo) };
    }),
    hastaCierre: sumarHoras(horas, horaCierre),
    dia: sumarHoras(horas, HORA_FIN),
  };
}

export function filasCamara(dia: DiaProduccion): FilaCamara[] {
  const acumulado: Record<NaveId, number> = {
    nave1: 0,
    nave2: 0,
    nave3: 0,
    nave5: 0,
  };
  return HORAS.map((hora) => {
    const origen = dia.camara.horas[hora];
    const naves = {} as Record<NaveId, CeldaCamaraVista>;
    for (const id of NAVE_IDS) {
      const celda = origen.naves[id];
      const cantidad = cantidadCamara(dia, id, hora);
      acumulado[id] += cantidad ?? 0;
      naves[id] = {
        cantidad,
        responsable: celda.responsable,
        subtotal: acumulado[id],
        ajuste: celda.ajuste ?? 0,
        buenos: calcularConteo(dia.naves[id].horas[hora]).buenos,
      };
    }
    const totales = NAVE_IDS.reduce((suma, id) => suma + naves[id].subtotal, 0);
    const recuentoReal = origen.recuentoReal;
    const stock = dia.stockAyer ?? 0;
    const netoHoy = recuentoReal == null ? null : recuentoReal - stock;
    return {
      hora,
      naves,
      totales,
      esperado: totales,
      recuentoReal,
      netoHoy,
      diferenciaRecuento: netoHoy == null ? null : netoHoy - totales,
      responsableCamara: origen.responsableCamara,
    };
  });
}

export function cruceCamara(dia: DiaProduccion, hora: Hora): CruceHora {
  const filas = filasCamara(dia);
  const indice = HORAS.indexOf(hora);
  const actual = indice >= 0 ? filas[indice] : undefined;
  const naves = NAVE_IDS.map((id) => cruceNave(dia, hora, id, actual));
  const algunaNave = naves.some(
    (nave) =>
      (nave.diferencia != null && nave.diferencia !== 0) ||
      (nave.diferenciaHora != null && nave.diferenciaHora !== 0) ||
      (nave.descuadreInterno != null && nave.descuadreInterno !== 0),
  );
  return {
    hora,
    esperado: actual?.totales ?? 0,
    recuento: actual?.recuentoReal ?? null,
    diferencia: actual?.diferenciaRecuento ?? null,
    naves,
    desfaseFisico: actual?.diferenciaRecuento != null && actual.diferenciaRecuento !== 0 && !algunaNave,
  };
}

function cruceNave(
  dia: DiaProduccion,
  hora: Hora,
  id: NaveId,
  fila: FilaCamara | undefined,
): CruceNave {
  const celda = fila?.naves[id];
  const conteo = calcularConteo(dia.naves[id].horas[hora]);
  const buenosHora = celda?.buenos ?? null;
  const cantidadHora = celda?.cantidad ?? null;
  const hayHora = buenosHora != null || cantidadHora != null;
  const diferenciaHora = hayHora ? (cantidadHora ?? 0) - (buenosHora ?? 0) : null;
  const acumulado = sumarHoras(dia.naves[id].horas, hora);
  const buenos = acumulado.tieneDatos ? acumulado.buenos : null;
  const anadidos = acumulado.tieneDatos ? acumulado.anadidos : null;
  const cantidad = acumulado.tieneDatos ? (celda?.subtotal ?? 0) : null;
  const diferencia = buenos == null || cantidad == null ? null : cantidad - buenos;
  const descuadreInterno =
    conteo.totales == null
      ? null
      : (conteo.buenos ?? 0) +
        (conteo.rotos ?? 0) +
        (conteo.sucios ?? 0) +
        (conteo.chicos ?? 0) +
        (conteo.grandes ?? 0) +
        (conteo.deformados ?? 0) -
        conteo.totales;
  const diferenciaRecuento = fila?.diferenciaRecuento ?? null;
  return {
    id,
    buenos,
    cantidad,
    diferencia,
    anadidos,
    buenosHora,
    cantidadHora,
    diferenciaHora,
    anadidosHora: conteo.anadidos,
    descuadreInterno,
    coincideConRecuento:
      diferenciaRecuento != null &&
      diferenciaRecuento !== 0 &&
      diferencia != null &&
      diferencia !== 0 &&
      Math.abs(diferencia) === Math.abs(diferenciaRecuento),
  };
}

/**
 * Stock con el que debe abrir un día.
 * Si el usuario no lo cambió a mano, es el cierre de ayer; si no hay ayer, 0.
 */
export function stockInicial(hoy: DiaProduccion, ayer: DiaProduccion | null): number {
  if (hoy.stockAyerManual) return hoy.stockAyer ?? 0;
  return ayer ? stockQueQueda(ayer) : 0;
}

/**
 * Cierre visible del día y stock que pasa a mañana:
 * huevos de ayer + huevos buenos de hoy + ajuste.
 * Un recuento físico a una hora no sustituye lo que entra después.
 */
export function totalCamara(dia: DiaProduccion): TotalCamara {
  const filas = filasCamara(dia);
  const bruto = filas[filas.length - 1]?.totales ?? 0;
  const ajuste = dia.ajuste ?? 0;
  const ayer = dia.stockAyer ?? 0;
  return {
    ayer,
    bruto,
    ajuste,
    total: ayer + bruto + ajuste,
    tieneAjuste: dia.ajuste != null && dia.ajuste !== 0,
  };
}

export function stockQueQueda(dia: DiaProduccion): number {
  return totalCamara(dia).total;
}

export function resumenDia(dia: DiaProduccion): ResumenDia {
  const porNave = {} as Record<NaveId, ResumenNave>;
  for (const id of NAVE_IDS) {
    porNave[id] = {
      hastaCierre: sumarHoras(dia.naves[id].horas, dia.horaCierre),
      dia: sumarHoras(dia.naves[id].horas, HORA_FIN),
    };
  }
  const hastaCierre = sumarSumas(NAVE_IDS.map((id) => porNave[id].hastaCierre));
  const diaCompleto = sumarSumas(NAVE_IDS.map((id) => porNave[id].dia));
  const camara = totalCamara(dia);
  return {
    porNave,
    hastaCierre,
    dia: diaCompleto,
    camara,
    diferenciaCamaraBuenos: camara.bruto + camara.ajuste - diaCompleto.buenos,
    recuento: resumenRecuento(dia),
  };
}

export function resumenRecuento(dia: DiaProduccion): ResumenRecuento {
  const filas = filasCamara(dia);
  const horas = filas.map((fila) => ({
    hora: fila.hora,
    esperado: fila.esperado,
    contado: fila.recuentoReal,
    diferencia: fila.diferenciaRecuento,
  }));
  const conRecuento = horas.filter((fila) => fila.contado != null);
  const ultimo = conRecuento[conRecuento.length - 1];
  const stockAyer = dia.stockAyer ?? 0;
  return {
    esperado: ultimo?.esperado ?? 0,
    contado: ultimo?.contado ?? 0,
    neto: ultimo?.contado == null ? null : ultimo.contado - stockAyer,
    stockAyer,
    diferencia: ultimo?.diferencia ?? null,
    horasContadas: conRecuento.length,
    horas,
  };
}

export function estadoCuadre(sumas: SumasConteo): 'vacio' | 'ok' | 'error' {
  if (!sumas.tieneDatos) return 'vacio';
  return sumas.diferencia === 0 ? 'ok' : 'error';
}

function sumasVacias(): SumasConteo {
  return {
    suelo: 0,
    anadidos: 0,
    totales: 0,
    buenos: 0,
    rotos: 0,
    sucios: 0,
    chicos: 0,
    grandes: 0,
    deformados: 0,
    clasificacion: 0,
    diferencia: 0,
    tieneDatos: false,
  };
}

function cerrarSumas(sumas: SumasConteo): SumasConteo {
  const totales = sumas.suelo + sumas.anadidos;
  const defectos = sumas.rotos + sumas.sucios + sumas.chicos + sumas.grandes + sumas.deformados;
  const buenos = sumas.tieneDatos ? totales - defectos : 0;
  return {
    ...sumas,
    totales: sumas.tieneDatos ? totales : 0,
    buenos,
    clasificacion: sumas.tieneDatos ? buenos + defectos : 0,
    diferencia: sumas.tieneDatos && buenos < 0 ? -buenos : 0,
  };
}

function sumarSumas(lista: SumasConteo[]): SumasConteo {
  const total = sumasVacias();
  for (const sumas of lista) {
    for (const campo of CAMPOS) total[campo] += sumas[campo];
    if (sumas.tieneDatos) total.tieneDatos = true;
  }
  return cerrarSumas(total);
}
