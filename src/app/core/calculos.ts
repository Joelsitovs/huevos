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

/** Huevos buenos de la nave, más el ajuste de cámara de esa hora. */
export function cantidadCamara(dia: DiaProduccion, naveId: NaveId, hora: Hora): number | null {
  const buenos = calcularConteo(dia.naves[naveId].horas[hora]).buenos;
  const ajuste = dia.camara.horas[hora].naves[naveId].ajuste ?? 0;
  if (buenos == null && ajuste === 0) return null;
  return Math.max(0, buenos ?? 0) + ajuste;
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
  diferenciaRecuento: number | null;
  responsableCamara: string;
}

export interface CruceNave {
  id: NaveId;
  buenos: number | null;
  cantidad: number | null;
  /** Cantidad guardada en cámara menos los huevos buenos de la hoja. */
  diferencia: number | null;
  /** Buenos + rotos + sucios + chicos + grandes + deformados − totales. */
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
  bruto: number;
  ajuste: number;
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
    return {
      hora,
      naves,
      totales,
      esperado: totales,
      recuentoReal,
      diferenciaRecuento: recuentoReal == null ? null : recuentoReal - totales,
      responsableCamara: origen.responsableCamara,
    };
  });
}

export function cruceCamara(dia: DiaProduccion, hora: Hora): CruceHora {
  const filas = filasCamara(dia);
  const indice = HORAS.indexOf(hora);
  const hasta = filas.slice(0, indice + 1);
  const actual = hasta[hasta.length - 1];
  const naves = NAVE_IDS.map((id) => cruceNave(dia, hora, id, actual?.diferenciaRecuento ?? null));
  const algunaNave = naves.some(
    (nave) => (nave.diferencia != null && nave.diferencia !== 0) || (nave.descuadreInterno != null && nave.descuadreInterno !== 0),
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
  diferenciaRecuento: number | null,
): CruceNave {
  const conteo = calcularConteo(dia.naves[id].horas[hora]);
  const derivada = cantidadCamara(dia, id, hora);
  const guardada = dia.camara.horas[hora].naves[id].cantidad;
  const cantidad = guardada ?? derivada;
  const hay = conteo.buenos != null || cantidad != null;
  const diferencia = hay ? (cantidad ?? 0) - (conteo.buenos ?? 0) : null;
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
  return {
    id,
    buenos: conteo.buenos,
    cantidad,
    diferencia,
    descuadreInterno,
    coincideConRecuento:
      diferenciaRecuento != null &&
      diferenciaRecuento !== 0 &&
      diferencia != null &&
      diferencia !== 0 &&
      Math.abs(diferencia) === Math.abs(diferenciaRecuento),
  };
}

export function totalCamara(dia: DiaProduccion): TotalCamara {
  const filas = filasCamara(dia);
  const bruto = filas[filas.length - 1]?.totales ?? 0;
  const ajuste = dia.ajuste ?? 0;
  return {
    bruto,
    ajuste,
    total: bruto + ajuste,
    tieneAjuste: dia.ajuste != null && dia.ajuste !== 0,
  };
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
    diferenciaCamaraBuenos: camara.total - diaCompleto.buenos,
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
  return {
    esperado: ultimo?.esperado ?? 0,
    contado: ultimo?.contado ?? 0,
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
