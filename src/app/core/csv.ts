import { filasCamara, resumenDia, vistaNave } from './calculos';
import { ecuacionAjuste } from './formato';
import { CAMPOS_CONTEO, type DiaProduccion, type NaveConfig } from './modelo';

function celda(valor: string | number | null | undefined): string {
  if (valor == null) return '';
  const texto = String(valor);
  if (/[;"\n\r]/.test(texto)) return `"${texto.replaceAll('"', '""')}"`;
  return texto;
}

function linea(valores: Array<string | number | null | undefined>): string {
  return valores.map((valor) => celda(valor)).join(';');
}

export function construirCsv(dia: DiaProduccion, naves: NaveConfig[]): string {
  const resumen = resumenDia(dia);
  const filas = filasCamara(dia);
  const lineas: string[] = [
    linea(['Fecha', dia.fecha]),
    linea(['Nombre', dia.nombre]),
    linea(['Hora de cierre', dia.horaCierre]),
    linea(['Ajuste cámara', dia.ajuste]),
    '',
  ];

  lineas.push(
    linea([
      'Nave',
      'Hora',
      ...CAMPOS_CONTEO.map((campo) => campo.etiqueta),
      'Diferencia clasificación',
    ]),
  );
  for (const nave of naves) {
    const vista = vistaNave(dia.naves[nave.id].horas, dia.horaCierre);
    for (const fila of vista.filas) {
      lineas.push(
        linea([
          nave.nombre,
          fila.hora,
          ...CAMPOS_CONTEO.map((campo) => fila.conteo[campo.clave]),
          fila.diferencia,
        ]),
      );
    }
    lineas.push(
      linea([
        nave.nombre,
        `Hasta ${dia.horaCierre}`,
        ...CAMPOS_CONTEO.map((campo) => vista.hastaCierre[campo.clave]),
        vista.hastaCierre.tieneDatos ? vista.hastaCierre.diferencia : '',
      ]),
    );
    lineas.push(
      linea([
        nave.nombre,
        'Día completo',
        ...CAMPOS_CONTEO.map((campo) => vista.dia[campo.clave]),
        vista.dia.tieneDatos ? vista.dia.diferencia : '',
      ]),
    );
  }

  lineas.push(
    '',
    'Cámara',
    linea(['Hora', 'Nave', 'Cantidad', 'Subtotal', 'Responsable', 'Responsable cámara', 'TOTALES']),
  );
  for (const fila of filas) {
    for (const nave of naves) {
      const celdaNave = fila.naves[nave.id];
      lineas.push(
        linea([
          fila.hora,
          nave.nombre,
          celdaNave.cantidad,
          celdaNave.subtotal,
          celdaNave.responsable,
          fila.responsableCamara,
          fila.totales,
        ]),
      );
    }
  }
  if (resumen.camara.tieneAjuste) {
    lineas.push(linea(['Ecuación', ecuacionAjuste(resumen.camara.bruto, resumen.camara.ajuste)]));
  }
  lineas.push(
    '',
    'Recuento de cámara a cada hora',
    linea(['Hora', 'Total naves hasta la hora', 'Huevos en cámara', 'Diferencia']),
  );
  for (const hora of resumen.recuento.horas) {
    if (hora.contado == null && hora.esperado === 0) continue;
    lineas.push(linea([hora.hora, hora.esperado, hora.contado, hora.diferencia]));
  }
  lineas.push(
    linea([
      'Último recuento',
      resumen.recuento.esperado,
      resumen.recuento.horasContadas ? resumen.recuento.contado : '',
      resumen.recuento.diferencia,
    ]),
  );

  lineas.push('', 'Resumen', linea(['Concepto', 'Hasta el cierre', 'Día completo']));
  for (const campo of CAMPOS_CONTEO) {
    lineas.push(
      linea([campo.etiqueta, resumen.hastaCierre[campo.clave], resumen.dia[campo.clave]]),
    );
  }
  lineas.push(
    linea(['Total cámara sin ajuste', resumen.camara.bruto]),
    linea(['Ajuste', resumen.camara.ajuste]),
    linea(['Total cámara', resumen.camara.total]),
    linea(['Huevos buenos del día', resumen.dia.buenos]),
    linea(['Diferencia cámara menos buenos', resumen.diferenciaCamaraBuenos]),
  );

  // El BOM ayuda a Excel a abrir los acentos. El separador es punto y coma,
  // que es el que espera Excel en español.
  return `\uFEFF${lineas.join('\r\n')}\r\n`;
}

export function nombreCsv(fecha: string): string {
  return `produccion-${fecha}.csv`;
}
