import { filasCamara, resumenDia, totalCamara, vistaNave } from './calculos';
import { ecuacionAjuste, formatoPorcentaje, textoDescuadre } from './formato';
import { conteoVacio, diaVacio, horasConteoVacias, type Hora, type NaveId } from './modelo';

function diaDeCamara(
  cantidades: Partial<Record<Hora, Partial<Record<NaveId, number>>>>,
  ajuste: number | null = null,
) {
  const dia = diaVacio('2026-11-29');
  dia.ajuste = ajuste;
  for (const [hora, fila] of Object.entries(cantidades) as Array<
    [Hora, Partial<Record<NaveId, number>>]
  >) {
    for (const [nave, cantidad] of Object.entries(fila) as Array<[NaveId, number]>) {
      dia.camara.horas[hora].naves[nave].cantidad = cantidad;
    }
  }
  return dia;
}

describe('cámara', () => {
  it('sigue la planilla de papel: 500 a las 6:00 y subtotal 304 a las 8:00', () => {
    const dia = diaDeCamara({
      '06:00': { nave1: 124, nave2: 120, nave3: 140, nave5: 116 },
      '08:00': { nave1: 180 },
    });
    const filas = filasCamara(dia);

    expect(filas[0]?.totales).toBe(500);
    expect(filas[0]?.naves.nave1.subtotal).toBe(124);
    expect(filas[1]?.naves.nave1.subtotal).toBe(124);
    expect(filas[1]?.totales).toBe(500);
    expect(filas[2]?.naves.nave1.subtotal).toBe(304);
    expect(filas[2]?.totales).toBe(680);
  });

  it('suma el ajuste manuscrito al total del día', () => {
    const dia = diaDeCamara({ '06:00': { nave1: 6475 } }, 60);
    const total = totalCamara(dia);

    expect(total.bruto).toBe(6475);
    expect(total.total).toBe(6535);
    expect(ecuacionAjuste(total.bruto, total.ajuste)).toBe('6475 + 60 = 6535');
  });
});

describe('naves', () => {
  it('deja los huevos de suelo fuera del cuadre', () => {
    const horas = horasConteoVacias();
    horas['06:00'] = { ...conteoVacio(), suelo: 50, totales: 10, buenos: 10 };
    const vista = vistaNave(horas, '18:00');

    expect(vista.filas[0]?.diferencia).toBe(0);
    expect(vista.dia.suelo).toBe(50);
    expect(vista.dia.diferencia).toBe(0);
    expect(textoDescuadre(0)).toBe('Cuadra');
  });

  it('avisa cuando la clasificación no llega al total', () => {
    const horas = horasConteoVacias();
    horas['06:00'] = { ...conteoVacio(), totales: 10, buenos: 4 };
    const vista = vistaNave(horas, '18:00');

    expect(vista.filas[0]?.diferencia).toBe(-6);
    expect(textoDescuadre(-6)).toBe('Faltan 6');
    expect(formatoPorcentaje(4, 10)).toBe('40,0 %');
  });

  it('corta el acumulado en la hora de cierre y deja las 19:00 para el día', () => {
    const horas = horasConteoVacias();
    horas['06:00'] = { ...conteoVacio(), totales: 100, buenos: 80, rotos: 15, sucios: 5 };
    horas['18:00'] = { ...conteoVacio(), totales: 50, buenos: 40, rotos: 10 };
    horas['19:00'] = { ...conteoVacio(), totales: 10, buenos: 5, rotos: 5 };

    const vista = vistaNave(horas, '18:00');

    expect(vista.hastaCierre.totales).toBe(150);
    expect(vista.hastaCierre.buenos).toBe(120);
    expect(vista.dia.totales).toBe(160);
    expect(vista.dia.buenos).toBe(125);
    expect(formatoPorcentaje(vista.hastaCierre.buenos, vista.hastaCierre.totales)).toBe('80,0 %');
    expect(vista.hastaCierre.diferencia).toBe(0);
    expect(vista.dia.diferencia).toBe(0);
  });
});

describe('resumen', () => {
  it('resta los huevos buenos del total de cámara', () => {
    const dia = diaDeCamara({ '06:00': { nave1: 500, nave2: 20 } });
    dia.naves.nave1.horas['06:00'] = {
      ...conteoVacio(),
      totales: 400,
      buenos: 300,
      rotos: 100,
    };
    dia.naves.nave2.horas['06:00'] = { ...conteoVacio(), totales: 50, buenos: 50 };
    dia.ajuste = 10;

    const resumen = resumenDia(dia);

    expect(resumen.dia.buenos).toBe(350);
    expect(resumen.dia.totales).toBe(450);
    expect(resumen.camara.total).toBe(530);
    expect(resumen.diferenciaCamaraBuenos).toBe(180);
    expect(resumen.dia.diferencia).toBe(0);
  });
});
