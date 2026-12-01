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
  it('suma el suelo a lo añadido y resta los desperfectos de los buenos', () => {
    const horas = horasConteoVacias();
    horas['06:00'] = {
      ...conteoVacio(),
      suelo: 10,
      anadidos: 100,
      rotos: 4,
      sucios: 3,
      chicos: 2,
      grandes: 1,
    };
    const vista = vistaNave(horas, '18:00');

    expect(vista.filas[0]?.conteo.totales).toBe(110);
    expect(vista.filas[0]?.conteo.buenos).toBe(100);
    expect(vista.dia.suelo).toBe(10);
    expect(vista.dia.totales).toBe(110);
    expect(vista.dia.buenos).toBe(100);
    expect(vista.filas[0]?.diferencia).toBe(0);
    expect(formatoPorcentaje(100, 110)).toBe('90,9 %');
  });

  it('avisa cuando los desperfectos superan el total', () => {
    const horas = horasConteoVacias();
    horas['06:00'] = { ...conteoVacio(), suelo: 10, anadidos: 0, rotos: 20 };
    const vista = vistaNave(horas, '18:00');

    expect(vista.filas[0]?.conteo.totales).toBe(10);
    expect(vista.filas[0]?.conteo.buenos).toBe(-10);
    expect(vista.filas[0]?.diferencia).toBe(10);
    expect(textoDescuadre(10)).toBe('Superan el total por 10');
  });

  it('corta el acumulado en la hora de cierre y deja las 19:00 para el día', () => {
    const horas = horasConteoVacias();
    horas['06:00'] = { ...conteoVacio(), anadidos: 100, rotos: 15, sucios: 5 };
    horas['18:00'] = { ...conteoVacio(), anadidos: 50, rotos: 10 };
    horas['19:00'] = { ...conteoVacio(), anadidos: 10, rotos: 5 };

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
    dia.naves.nave1.horas['06:00'] = { ...conteoVacio(), anadidos: 400, rotos: 100 };
    dia.naves.nave2.horas['06:00'] = { ...conteoVacio(), anadidos: 50 };
    dia.ajuste = 10;

    const resumen = resumenDia(dia);

    expect(resumen.dia.buenos).toBe(350);
    expect(resumen.dia.totales).toBe(450);
    expect(resumen.camara.total).toBe(530);
    expect(resumen.diferenciaCamaraBuenos).toBe(180);
    expect(resumen.dia.diferencia).toBe(0);
  });
});
