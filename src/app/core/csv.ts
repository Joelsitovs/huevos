import { vistaNave } from './calculos';
import { HORAS, textoResponsables, type DiaProduccion, type Hora, type NaveConfig } from './modelo';

const COLUMNAS = [
  'Horas',
  'Huevos suelo',
  'Huevos Totales',
  'Huevos Buenos',
  'Huevos Rotos',
  'Huevos Sucios',
  'Huevos Chicos',
  'Huevos Grandes',
  'H. deformados',
  'Responsables',
] as const;

function celda(valor: string | number | null | undefined): string {
  if (valor == null || valor === '') return '';
  const texto = String(valor);
  if (/[;"\n\r]/.test(texto)) return `"${texto.replaceAll('"', '""')}"`;
  return texto;
}

function linea(valores: Array<string | number | null | undefined>): string {
  return valores.map((valor) => celda(valor)).join(';');
}

/** La planilla de papel escribe 6:00, no 06:00. */
export function horaPlanilla(hora: Hora): string {
  const [horas, minutos] = hora.split(':');
  return `${Number(horas)}:${minutos}`;
}

/** 2026-12-02 → 2-12-26, como en la hoja. */
export function fechaPlanilla(fecha: string): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (!partes) return fecha;
  const [, anio, mes, dia] = partes;
  return `${Number(dia)}-${Number(mes)}-${anio.slice(2)}`;
}

export function slugNave(nombre: string): string {
  const limpio = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return limpio || 'nave';
}

export function nombreCsvNave(fecha: string, nave: string): string {
  return `puesta-procavi-canete-${fecha}-${slugNave(nave)}.csv`;
}

/** Una planilla Puesta Procavi-Cañete, con las 14 horas y la fila TOTALES. */
export function construirCsvNave(dia: DiaProduccion, nave: NaveConfig): string {
  const vista = vistaNave(dia.naves[nave.id].horas, dia.horaCierre);
  const lineas: string[] = [
    'Puesta Procavi-Cañete',
    linea(['Fecha:', fechaPlanilla(dia.fecha)]),
    linea(['Nave:', nave.nombre]),
    linea(['Lote', dia.lote]),
    linea(['Periodo:', dia.periodo]),
    '',
    linea([...COLUMNAS]),
  ];

  for (const hora of HORAS) {
    const fila = vista.filas.find((item) => item.hora === hora);
    const conteo = fila?.conteo;
    lineas.push(
      linea([
        horaPlanilla(hora),
        conteo?.suelo,
        conteo?.totales,
        conteo?.buenos,
        conteo?.rotos,
        conteo?.sucios,
        conteo?.chicos,
        conteo?.grandes,
        conteo?.deformados,
        textoResponsables(
          dia.camara.horas[hora].naves[nave.id].historial,
          dia.camara.horas[hora].naves[nave.id].responsable,
        ),
      ]),
    );
  }

  const diaCompleto = vista.dia;
  lineas.push(
    linea([
      'TOTALES',
      diaCompleto.suelo,
      diaCompleto.totales,
      diaCompleto.buenos,
      diaCompleto.rotos,
      diaCompleto.sucios,
      diaCompleto.chicos,
      diaCompleto.grandes,
      diaCompleto.deformados,
      '',
    ]),
  );

  return `\uFEFF${lineas.join('\r\n')}\r\n`;
}
