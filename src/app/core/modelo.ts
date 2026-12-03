export const HORAS = [
  '05:00',
  '06:00',
  '07:00',
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
] as const;

export type Hora = (typeof HORAS)[number];

export const HORA_FIN: Hora = '19:00';
export const HORA_CIERRE_DEFAULT: Hora = '18:00';

export const NAVE_IDS = ['nave1', 'nave2', 'nave3', 'nave5'] as const;
export type NaveId = (typeof NAVE_IDS)[number];

export const CAMPOS_CONTEO = [
  { clave: 'suelo', etiqueta: 'Huevos suelo', corto: 'Suelo' },
  { clave: 'anadidos', etiqueta: 'Huevos añadidos', corto: 'Añadidos' },
  { clave: 'totales', etiqueta: 'Huevos totales', corto: 'Totales' },
  { clave: 'rotos', etiqueta: 'Huevos rotos', corto: 'Rotos' },
  { clave: 'sucios', etiqueta: 'Huevos sucios', corto: 'Sucios' },
  { clave: 'chicos', etiqueta: 'Huevos chicos', corto: 'Chicos' },
  { clave: 'grandes', etiqueta: 'Huevos grandes', corto: 'Grandes' },
  { clave: 'deformados', etiqueta: 'H. deformados', corto: 'Deform.' },
  { clave: 'buenos', etiqueta: 'Huevos buenos', corto: 'Buenos' },
] as const;

export type CampoConteo = (typeof CAMPOS_CONTEO)[number]['clave'];

export const CAMPOS_ENTRADA = [
  'suelo',
  'anadidos',
  'rotos',
  'sucios',
  'chicos',
  'grandes',
  'deformados',
] as const satisfies readonly CampoConteo[];

export const DEFECTOS = ['rotos', 'sucios', 'chicos', 'grandes', 'deformados'] as const satisfies readonly CampoConteo[];

export const ETIQUETA_ESTACION: Record<NaveId, string> = {
  nave1: 'Estación NAVE1',
  nave2: 'Estación NAVE2',
  nave3: 'Estación NAVE3',
  nave5: 'Estación NAVE5',
};

export const NOMBRE_DEFAULT: Record<NaveId, string> = {
  nave1: 'Nave 1',
  nave2: 'Nave 2',
  nave3: 'Nave 3',
  nave5: 'Nave 5',
};

export interface ConteoHora {
  suelo: number | null;
  anadidos: number | null;
  totales: number | null;
  buenos: number | null;
  rotos: number | null;
  sucios: number | null;
  chicos: number | null;
  grandes: number | null;
  deformados: number | null;
}

export type AccionResponsable = 'registro' | 'desbloqueo' | 'edicion';

/** Quién tocó una hora, en orden. No se borra al responsable original. */
export interface EntradaResponsable {
  nombre: string;
  accion: AccionResponsable;
  /** ISO, o vacío si el dato es anterior a este historial. */
  en: string;
}

export interface CamaraCelda {
  cantidad: number | null;
  responsable: string;
  historial: EntradaResponsable[];
  /** Huevos buenos que ya se revisaron y se dieron por buenos. */
  anomaliaOk: number | null;
  /** Huevos sumados o restados en esta nave y hora para cuadrar el recuento. */
  ajuste: number | null;
}

export interface CamaraHora {
  naves: Record<NaveId, CamaraCelda>;
  responsableCamara: string;
  historial: EntradaResponsable[];
  /** Huevos contados físicamente en la cámara al cerrar esa hora. */
  recuentoReal: number | null;
}

export interface DiaProduccion {
  fecha: string;
  horaCierre: Hora;
  ajuste: number | null;
  actualizadoEn: string;
  nombre: string;
  /** Opcional. Sale en la cabecera de la planilla de cada nave. */
  lote: string;
  /** Opcional. Sale en la cabecera de la planilla de cada nave. */
  periodo: string;
  /**
   * Huevos que ya estaban en la cámara al empezar el día.
   * null: todavía no se ha copiado el cierre de ayer.
   */
  stockAyer: number | null;
  /** True solo si el usuario cambió el stock a mano. Si no, se vuelve a leer el cierre de ayer. */
  stockAyerManual: boolean;
  naves: Record<NaveId, { horas: Record<Hora, ConteoHora> }>;
  camara: { horas: Record<Hora, CamaraHora> };
}

export interface NaveConfig {
  id: NaveId;
  nombre: string;
}

export interface ConfigNaves {
  naves: NaveConfig[];
  actualizadoEn: string;
}

const LIMITE = 1_000_000;

export function esHora(valor: string): valor is Hora {
  return (HORAS as readonly string[]).includes(valor);
}

export function esNaveId(valor: string): valor is NaveId {
  return (NAVE_IDS as readonly string[]).includes(valor);
}

export function fechaAnterior(fecha: string): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (!partes) return fecha;
  const dia = new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]));
  dia.setDate(dia.getDate() - 1);
  return hoyISO(dia);
}

export function hoyISO(fecha = new Date()): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

/** La hora ya pasó: un día anterior, o una hora anterior a la actual en el día de hoy. */
export function horaBloqueada(fecha: string, hora: Hora, ahora = new Date()): boolean {
  const hoy = hoyISO(ahora);
  if (fecha < hoy) return true;
  if (fecha > hoy) return false;
  const enCurso = `${String(ahora.getHours()).padStart(2, '0')}:00`;
  return hora < enCurso;
}

/** Añade quién desbloqueó sin borrar al responsable que ya estaba. */
export function anotarResponsable(actual: string, nombre: string): string {
  const limpio = nombre.trim().slice(0, 40);
  if (!limpio) return actual.trim();
  const partes = actual
    .split('/')
    .map((parte) => parte.trim())
    .filter(Boolean);
  if (partes.at(-1) === limpio) return partes.join(' / ');
  const siguiente = partes.length ? `${partes.join(' / ')} / ${limpio}` : limpio;
  return siguiente.slice(0, 80);
}

const ACCIONES_RESPONSABLE = new Set<AccionResponsable>(['registro', 'desbloqueo', 'edicion']);

/** Reconstruye el historial de un texto antiguo `Joel / María`. */
export function historialDesdeTexto(texto: string): EntradaResponsable[] {
  return texto
    .split('/')
    .map((parte) => parte.trim().slice(0, 40))
    .filter(Boolean)
    .map((nombre, indice) => ({
      nombre,
      accion: (indice === 0 ? 'registro' : 'desbloqueo') as AccionResponsable,
      en: '',
    }));
}

/** Añade una entrada. Si la última es la misma persona y la misma acción, no duplica. */
export function anadirHistorial(
  historial: readonly EntradaResponsable[],
  nombre: string,
  accion: AccionResponsable,
  en = new Date().toISOString(),
): EntradaResponsable[] {
  const limpio = nombre.trim().slice(0, 40);
  if (!limpio) return [...historial];
  const ultimo = historial.at(-1);
  if (ultimo && ultimo.nombre === limpio && ultimo.accion === accion) return [...historial];
  return [...historial, { nombre: limpio, accion, en: en.slice(0, 40) }].slice(-30);
}

/** Nombres en el orden del historial, sin repetir el mismo nombre seguido. */
export function textoResponsables(historial: readonly EntradaResponsable[], respaldo = ''): string {
  const base = historial.length ? historial : historialDesdeTexto(respaldo);
  const partes: string[] = [];
  for (const entrada of base) {
    if (partes.at(-1) !== entrada.nombre) partes.push(entrada.nombre);
  }
  return partes.join(' / ');
}

/**
 * Acumula en el historial. Un registro no pisa a quien ya estaba.
 * Si no había nadie, la primera entrada es siempre un registro.
 */
export function registrarResponsable(
  historial: readonly EntradaResponsable[],
  respaldo: string,
  nombre: string,
  accion: AccionResponsable,
  en?: string,
): { historial: EntradaResponsable[]; responsable: string } | null {
  const base = historial.length ? [...historial] : historialDesdeTexto(respaldo);
  if (accion === 'registro' && base.length) return null;
  const tipo: AccionResponsable = base.length ? accion : 'registro';
  const siguiente = anadirHistorial(base, nombre, tipo, en);
  if (siguiente.length === base.length) return null;
  return { historial: siguiente, responsable: textoResponsables(siguiente).slice(0, 80) };
}

export function horaCorta(iso: string): string {
  if (!iso) return '';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  return `${String(fecha.getHours()).padStart(2, '0')}:${String(fecha.getMinutes()).padStart(2, '0')}`;
}

export function fechaLarga(iso: string): string {
  const partes = iso.split('-').map((parte) => Number(parte));
  const anio = partes[0] || 1970;
  const mes = (partes[1] || 1) - 1;
  const dia = partes[2] || 1;
  const fecha = new Date(anio, mes, dia);
  const texto = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(fecha);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function conteoVacio(): ConteoHora {
  return {
    suelo: null,
    anadidos: null,
    totales: null,
    buenos: null,
    rotos: null,
    sucios: null,
    chicos: null,
    grandes: null,
    deformados: null,
  };
}

/** Totales = suelo + añadidos. Buenos = totales − rotos − sucios − chicos − grandes − deformados. */
export function calcularConteo(fila: ConteoHora): ConteoHora {
  const hayDatos = CAMPOS_ENTRADA.some((campo) => fila[campo] != null);
  if (!hayDatos) return { ...fila, totales: null, buenos: null };
  const totales = (fila.suelo ?? 0) + (fila.anadidos ?? 0);
  const defectos = DEFECTOS.reduce((suma, campo) => suma + (fila[campo] ?? 0), 0);
  return { ...fila, totales, buenos: totales - defectos };
}

function mapaHoras<T>(crear: () => T): Record<Hora, T> {
  const mapa = {} as Record<Hora, T>;
  for (const hora of HORAS) mapa[hora] = crear();
  return mapa;
}

function mapaNaves<T>(crear: () => T): Record<NaveId, T> {
  const mapa = {} as Record<NaveId, T>;
  for (const id of NAVE_IDS) mapa[id] = crear();
  return mapa;
}

export function horasConteoVacias(): Record<Hora, ConteoHora> {
  return mapaHoras(() => conteoVacio());
}

export function navesPorDefecto(): NaveConfig[] {
  return NAVE_IDS.map((id) => ({ id, nombre: NOMBRE_DEFAULT[id] }));
}

export function diaVacio(fecha: string): DiaProduccion {
  return {
    fecha,
    horaCierre: HORA_CIERRE_DEFAULT,
    ajuste: null,
    actualizadoEn: '',
    nombre: '',
    lote: '',
    periodo: '',
    stockAyer: null,
    stockAyerManual: false,
    naves: mapaNaves(() => ({ horas: horasConteoVacias() })),
    camara: {
      horas: mapaHoras(() => ({
        responsableCamara: '',
        historial: [],
        recuentoReal: null,
        naves: mapaNaves(() => ({
          cantidad: null,
          responsable: '',
          historial: [],
          anomaliaOk: null,
          ajuste: null,
        })),
      })),
    },
  };
}

/**
 * Entero de un conteo. Acepta separadores de miles (`12.368`, `12 368`, `12,368`)
 * y, si hay decimales, se queda con la parte entera.
 */
export function parseConteo(raw: string): number | null | undefined {
  if (raw.trim() === '') return null;
  const texto = parteEntera(raw);
  if (texto == null) return undefined;
  const valor = Number(texto);
  if (valor > LIMITE) return undefined;
  return valor;
}

function parteEntera(raw: string): string | null {
  const texto = raw.trim().replace(/[\s\u00a0\u202f\u2009]/g, '');
  if (!/^[\d.,]+$/.test(texto)) return null;

  const ultimoPunto = texto.lastIndexOf('.');
  const ultimaComa = texto.lastIndexOf(',');
  if (ultimoPunto >= 0 && ultimaComa >= 0) {
    const decimalEsPunto = ultimoPunto > ultimaComa;
    const corte = decimalEsPunto ? ultimoPunto : ultimaComa;
    const miles = decimalEsPunto ? ',' : '.';
    const entero = texto.slice(0, corte).replaceAll(miles, '');
    return /^\d+$/.test(entero) ? entero : null;
  }

  const sep = ultimoPunto >= 0 ? '.' : ultimaComa >= 0 ? ',' : '';
  if (!sep) return texto;
  const partes = texto.split(sep);
  if (partes.some((parte) => parte === '')) return null;
  const esMiles = partes.slice(1).every((parte) => parte.length === 3);
  const entero = esMiles ? partes.join('') : partes[0]!;
  return /^\d+$/.test(entero) ? entero : null;
}

export function parseAjuste(raw: string): number | null | undefined {
  const texto = raw.trim();
  if (texto === '') return null;
  if (texto === '+' || texto === '-') return undefined;
  if (!/^[+-]?\d+$/.test(texto)) return undefined;
  const valor = Number(texto);
  if (Math.abs(valor) > LIMITE) return undefined;
  return valor;
}

function enteroONull(valor: unknown, permitirNegativo = false): number | null {
  if (valor == null || valor === '') return null;
  if (typeof valor !== 'number' || !Number.isInteger(valor) || Math.abs(valor) > LIMITE) {
    return null;
  }
  if (!permitirNegativo && valor < 0) return null;
  return valor;
}

function textoCorto(valor: unknown, max: number): string {
  if (typeof valor !== 'string') return '';
  return valor.slice(0, max);
}

function normalizarConteo(raw: unknown): ConteoHora {
  const conteo = conteoVacio();
  if (!raw || typeof raw !== 'object') return calcularConteo(conteo);
  const data = raw as Record<string, unknown>;
  for (const campo of CAMPOS_ENTRADA) {
    conteo[campo] = enteroONull(data[campo]);
  }
  if (!('anadidos' in data)) conteo.anadidos = enteroONull(data['totales']);
  return calcularConteo(conteo);
}

function leerHistorial(raw: unknown, respaldo: string): EntradaResponsable[] {
  if (Array.isArray(raw)) {
    const entradas = raw
      .map((item) => normalizarEntrada(item))
      .filter((entrada): entrada is EntradaResponsable => entrada != null);
    if (entradas.length) return entradas.slice(0, 30);
  }
  return historialDesdeTexto(respaldo);
}

function normalizarEntrada(raw: unknown): EntradaResponsable | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const nombre = textoCorto(data['nombre'], 40).trim();
  if (!nombre) return null;
  const accion = data['accion'];
  const tipo: AccionResponsable =
    typeof accion === 'string' && ACCIONES_RESPONSABLE.has(accion as AccionResponsable)
      ? (accion as AccionResponsable)
      : 'registro';
  return { nombre, accion: tipo, en: textoCorto(data['en'], 40) };
}

export function normalizarDia(fecha: string, raw: unknown): DiaProduccion {
  const dia = diaVacio(fecha);
  if (!raw || typeof raw !== 'object') return dia;
  const data = raw as Record<string, unknown>;
  if (typeof data['horaCierre'] === 'string' && esHora(data['horaCierre'])) {
    dia.horaCierre = data['horaCierre'];
  }
  dia.ajuste = enteroONull(data['ajuste'], true);
  dia.actualizadoEn = textoCorto(data['actualizadoEn'], 40);
  dia.nombre = textoCorto(data['nombre'], 40).trim();
  dia.lote = textoCorto(data['lote'], 40).trim();
  dia.periodo = textoCorto(data['periodo'], 40).trim();
  dia.stockAyer = 'stockAyer' in data ? enteroONull(data['stockAyer']) : null;
  dia.stockAyerManual = data['stockAyerManual'] === true;

  const navesRaw = data['naves'];
  if (navesRaw && typeof navesRaw === 'object') {
    const naves = navesRaw as Record<string, unknown>;
    for (const id of NAVE_IDS) {
      const nave = naves[id];
      if (!nave || typeof nave !== 'object') continue;
      const horasRaw = (nave as Record<string, unknown>)['horas'];
      if (!horasRaw || typeof horasRaw !== 'object') continue;
      const horas = horasRaw as Record<string, unknown>;
      for (const hora of HORAS) {
        dia.naves[id].horas[hora] = normalizarConteo(horas[hora]);
      }
    }
  }

  const camaraRaw = data['camara'];
  if (camaraRaw && typeof camaraRaw === 'object') {
    const horasRaw = (camaraRaw as Record<string, unknown>)['horas'];
    if (horasRaw && typeof horasRaw === 'object') {
      const horas = horasRaw as Record<string, unknown>;
      for (const hora of HORAS) {
        const fila = horas[hora];
        if (!fila || typeof fila !== 'object') continue;
        const filaData = fila as Record<string, unknown>;
        dia.camara.horas[hora].responsableCamara = textoCorto(filaData['responsableCamara'], 80);
        dia.camara.horas[hora].historial = leerHistorial(
          filaData['historial'],
          dia.camara.horas[hora].responsableCamara,
        );
        dia.camara.horas[hora].recuentoReal = enteroONull(filaData['recuentoReal']);
        const celdasRaw = filaData['naves'];
        if (!celdasRaw || typeof celdasRaw !== 'object') continue;
        const celdas = celdasRaw as Record<string, unknown>;
        for (const id of NAVE_IDS) {
          const celda = celdas[id];
          if (!celda || typeof celda !== 'object') continue;
          const celdaData = celda as Record<string, unknown>;
          const responsable = textoCorto(celdaData['responsable'], 80);
          dia.camara.horas[hora].naves[id] = {
            cantidad: enteroONull(celdaData['cantidad']),
            responsable,
            historial: leerHistorial(celdaData['historial'], responsable),
            anomaliaOk: enteroONull(celdaData['anomaliaOk']),
            ajuste: enteroONull(celdaData['ajuste'], true),
          };
        }
      }
    }
  }

  return dia;
}

export function normalizarNaves(raw: unknown): NaveConfig[] {
  const nombres = new Map<NaveId, string>();
  if (raw && typeof raw === 'object' && 'naves' in raw) {
    const lista = (raw as { naves?: unknown }).naves;
    if (Array.isArray(lista)) {
      for (const item of lista) {
        if (!item || typeof item !== 'object') continue;
        const id = 'id' in item ? String((item as { id: unknown }).id) : '';
        const nombre = 'nombre' in item ? String((item as { nombre: unknown }).nombre).trim() : '';
        if (esNaveId(id) && nombre) nombres.set(id, nombre.slice(0, 40));
      }
    }
  }
  return NAVE_IDS.map((id) => ({ id, nombre: nombres.get(id) || NOMBRE_DEFAULT[id] }));
}

export function actualizadoDe(raw: unknown): string {
  if (!raw || typeof raw !== 'object' || !('actualizadoEn' in raw)) return '';
  const valor = (raw as { actualizadoEn?: unknown }).actualizadoEn;
  return typeof valor === 'string' ? valor.slice(0, 40) : '';
}
