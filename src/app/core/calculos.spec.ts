import { cruceCamara, filasCamara, resumenDia, stockInicial, stockQueQueda, sumarHoras, totalCamara, vistaNave } from './calculos';
import { ecuacionAjuste, formatoPorcentaje, textoCierreCamara, textoDescuadre } from './formato';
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
      dia.naves[nave].horas[hora] = { ...conteoVacio(), anadidos: cantidad };
    }
  }
  return dia;
}

describe('cámara', () => {
  it('copia los huevos buenos y acumula el subtotal', () => {
    const dia = diaDeCamara({
      '06:00': { nave1: 124, nave2: 120, nave3: 140, nave5: 116 },
      '08:00': { nave1: 180 },
    });
    const filas = filasCamara(dia);

    expect(filas[0]?.hora).toBe('05:00');
    expect(filas[0]?.totales).toBe(0);
    expect(filas[1]?.totales).toBe(500);
    expect(filas[1]?.naves.nave1.subtotal).toBe(124);
    expect(filas[2]?.naves.nave1.subtotal).toBe(124);
    expect(filas[2]?.totales).toBe(500);
    expect(filas[3]?.naves.nave1.subtotal).toBe(304);
    expect(filas[3]?.totales).toBe(680);
  });

  it('incluye las 05:00 en el subtotal de la hora siguiente', () => {
    const dia = diaDeCamara({
      '05:00': { nave1: 10 },
      '06:00': { nave1: 20 },
    });
    const filas = filasCamara(dia);

    expect(filas[0]?.naves.nave1.subtotal).toBe(10);
    expect(filas[0]?.totales).toBe(10);
    expect(filas[1]?.naves.nave1.subtotal).toBe(30);
    expect(filas[1]?.totales).toBe(30);
  });

  it('suma el ajuste manuscrito al total del día', () => {
    const dia = diaDeCamara({ '06:00': { nave1: 6475 } }, 60);
    const total = totalCamara(dia);

    expect(total.bruto).toBe(6475);
    expect(total.total).toBe(6535);
    expect(ecuacionAjuste(total.bruto, total.ajuste)).toBe('6475 + 60 = 6535');
  });

  it('el cierre de cámara suma los huevos de ayer a lo de hoy', () => {
    const dia = diaDeCamara({ '06:00': { nave1: 5575 } });
    dia.stockAyer = 12898;
    const total = totalCamara(dia);

    expect(total.ayer).toBe(12898);
    expect(total.bruto).toBe(5575);
    expect(total.total).toBe(18473);
    expect(stockQueQueda(dia)).toBe(total.total);
    expect(textoCierreCamara(12898, 5575, 0)).toBe('Ayer 12.898 + hoy 5575');

    dia.ajuste = 10;
    const conAjuste = totalCamara(dia);
    expect(conAjuste.total).toBe(18483);
    expect(stockQueQueda(dia)).toBe(conAjuste.total);
    expect(textoCierreCamara(12898, 5575, 10)).toBe('Ayer 12.898 + hoy 5575 + 10');
  });

  it('compara el recuento físico con lo esperado y señala la nave que coincide', () => {
    const dia = diaDeCamara({
      '06:00': { nave1: 100, nave2: 100, nave3: 100, nave5: 100 },
    });
    dia.camara.horas['06:00'].recuentoReal = 405;
    dia.camara.horas['06:00'].naves.nave1.cantidad = 95;
    dia.camara.horas['06:00'].naves.nave1.ajuste = -5;

    const cruce = cruceCamara(dia, '06:00');
    const fila = filasCamara(dia).find((item) => item.hora === '06:00');

    expect(fila?.naves.nave1.buenos).toBe(100);
    expect(fila?.naves.nave1.cantidad).toBe(100);
    expect(cruce.esperado).toBe(400);
    expect(cruce.diferencia).toBe(5);
    expect(cruce.naves.every((nave) => nave.diferencia === 0)).toBe(true);
    expect(cruce.desfaseFisico).toBe(true);
  });

  it('compara el recuento con el total acumulado de las naves, no con la hora sola', () => {
    const dia = diaDeCamara({
      '06:00': { nave1: 200, nave2: 200, nave3: 200, nave5: 200 },
      '08:00': { nave1: 50 },
    });
    dia.camara.horas['08:00'].recuentoReal = 855;
    dia.naves.nave1.horas['09:00'] = { ...conteoVacio(), suelo: 10, anadidos: 100 };
    dia.camara.horas['09:00'].naves.nave1.ajuste = -5;
    dia.camara.horas['09:00'].naves.nave1.cantidad = 105;

    const aLas8 = cruceCamara(dia, '08:00');
    expect(aLas8.esperado).toBe(850);
    expect(aLas8.diferencia).toBe(5);

    const aLas9 = filasCamara(dia).find((fila) => fila.hora === '09:00');
    expect(aLas9?.naves.nave1.buenos).toBe(110);
    expect(aLas9?.naves.nave1.cantidad).toBe(110);
  });

  it('compara acumulado con subtotal y la hora solo con esa hora', () => {
    const dia = diaVacio('2026-12-01');
    dia.naves.nave1.horas['06:00'] = { ...conteoVacio(), suelo: 10, anadidos: 100, rotos: 5 };
    dia.naves.nave2.horas['06:00'] = { ...conteoVacio(), suelo: 5, anadidos: 100, rotos: 5 };
    dia.naves.nave3.horas['06:00'] = { ...conteoVacio(), suelo: 4, anadidos: 25, rotos: 2 };
    dia.naves.nave5.horas['06:00'] = { ...conteoVacio(), suelo: 4, anadidos: 2, rotos: 5 };
    dia.naves.nave1.horas['07:00'] = { ...conteoVacio(), suelo: 5, anadidos: 100 };
    dia.naves.nave1.horas['08:00'] = { ...conteoVacio(), suelo: 25, anadidos: 37, rotos: 1 };
    dia.naves.nave1.horas['09:00'] = { ...conteoVacio(), suelo: 10, anadidos: 100, rotos: 5 };
    dia.camara.horas['09:00'].naves.nave1.cantidad = 500;
    dia.camara.horas['09:00'].recuentoReal = 502;

    const fila = filasCamara(dia).find((item) => item.hora === '09:00');
    const cruce = cruceCamara(dia, '09:00');
    const nave1 = cruce.naves.find((nave) => nave.id === 'nave1');
    const nave2 = cruce.naves.find((nave) => nave.id === 'nave2');
    const nave3 = cruce.naves.find((nave) => nave.id === 'nave3');
    const nave5 = cruce.naves.find((nave) => nave.id === 'nave5');

    expect(fila?.naves.nave1.buenos).toBe(105);
    expect(fila?.naves.nave1.cantidad).toBe(105);
    expect(fila?.naves.nave1.subtotal).toBe(376);

    expect(nave1?.buenosHora).toBe(105);
    expect(nave1?.cantidadHora).toBe(105);
    expect(nave1?.diferenciaHora).toBe(0);
    expect(nave1?.anadidosHora).toBe(100);
    expect(nave1?.buenos).toBe(376);
    expect(nave1?.cantidad).toBe(376);
    expect(nave1?.anadidos).toBe(337);
    expect(nave1?.diferencia).toBe(0);

    expect(nave2?.buenosHora).toBeNull();
    expect(nave2?.cantidadHora).toBeNull();
    expect(nave2?.diferenciaHora).toBeNull();
    expect(nave2?.anadidosHora).toBeNull();
    expect(nave2?.anadidos).toBe(100);
    expect(nave2?.buenos).toBe(100);
    expect(nave2?.cantidad).toBe(100);
    expect(nave2?.diferencia).toBe(0);

    expect(nave3?.buenos).toBe(27);
    expect(nave3?.cantidad).toBe(27);
    expect(nave3?.anadidos).toBe(25);
    expect(nave5?.buenos).toBe(1);
    expect(nave5?.cantidad).toBe(1);
    expect(nave5?.anadidos).toBe(2);

    expect(cruce.esperado).toBe(504);
    expect(cruce.diferencia).toBe(-2);
    expect(cruce.naves.every((nave) => nave.diferencia === 0 && nave.diferenciaHora !== 395)).toBe(true);
    expect(cruce.desfaseFisico).toBe(true);
  });

  it('resta el stock de ayer del recuento físico antes de compararlo con lo de hoy', () => {
    const dia = diaDeCamara({
      '06:00': { nave1: 2000, nave2: 1500, nave3: 1000, nave5: 500 },
    });
    dia.stockAyer = 6000;
    dia.camara.horas['06:00'].recuentoReal = 11000;

    const cruce = cruceCamara(dia, '06:00');
    const fila = filasCamara(dia).find((item) => item.hora === '06:00');

    expect(fila?.netoHoy).toBe(5000);
    expect(cruce.esperado).toBe(5000);
    expect(cruce.diferencia).toBe(0);
    expect(cruce.desfaseFisico).toBe(false);
  });

  it('suma el stock, lo producido y el ajuste aunque haya un recuento a media tarde', () => {
    const dia = diaDeCamara({ '06:00': { nave1: 100 } });
    dia.stockAyer = 6000;
    dia.camara.horas['08:00'].recuentoReal = 11000;
    expect(stockQueQueda(dia)).toBe(6100);

    const sinRecuento = diaDeCamara({ '06:00': { nave1: 2000 } });
    sinRecuento.stockAyer = 6000;
    sinRecuento.ajuste = 10;
    expect(stockQueQueda(sinRecuento)).toBe(8010);
  });

  it('arrastra 6480 del 30 de noviembre y 6418 del 1 de diciembre sin que un recuento de 5000 pise el cierre', () => {
    const lunes = diaVacio('2026-11-30');
    lunes.stockAyer = 0;
    lunes.ajuste = 6480;
    expect(stockQueQueda(lunes)).toBe(6480);

    const martes = diaVacio('2026-12-01');
    martes.stockAyer = stockQueQueda(lunes);
    martes.naves.nave1.horas['14:00'] = { ...conteoVacio(), anadidos: 4000 };
    martes.camara.horas['14:00'].recuentoReal = 5000;
    martes.naves.nave1.horas['18:00'] = { ...conteoVacio(), anadidos: 2000 };
    martes.ajuste = 418;

    expect(stockQueQueda(martes)).toBe(12898);

    const miercoles = diaVacio('2026-12-02');
    miercoles.stockAyerManual = false;
    expect(stockInicial(miercoles, martes)).toBe(12898);
  });

  it('al pasar de noviembre a diciembre copia el cierre de ayer si hoy no se editó a mano', () => {
    const ayer = diaVacio('2026-11-30');
    ayer.ajuste = 6480;
    ayer.stockAyer = 0;
    ayer.stockAyerManual = false;

    const hoy = diaVacio('2026-12-01');
    hoy.stockAyer = 0;
    hoy.stockAyerManual = false;

    expect(stockQueQueda(ayer)).toBe(6480);
    expect(stockInicial(hoy, ayer)).toBe(6480);

    hoy.stockAyer = 0;
    hoy.stockAyerManual = true;
    expect(stockInicial(hoy, ayer)).toBe(0);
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

    const aLasSeis = vista.filas.find((fila) => fila.hora === '06:00');
    expect(aLasSeis?.conteo.totales).toBe(110);
    expect(aLasSeis?.conteo.buenos).toBe(100);
    expect(vista.dia.suelo).toBe(10);
    expect(vista.dia.totales).toBe(110);
    expect(vista.dia.buenos).toBe(100);
    expect(aLasSeis?.diferencia).toBe(0);
    expect(formatoPorcentaje(100, 110)).toBe('90,9 %');
  });

  it('avisa cuando los desperfectos superan el total', () => {
    const horas = horasConteoVacias();
    horas['06:00'] = { ...conteoVacio(), suelo: 10, anadidos: 0, rotos: 20 };
    const vista = vistaNave(horas, '18:00');

    const aLasSeis = vista.filas.find((fila) => fila.hora === '06:00');
    expect(aLasSeis?.conteo.totales).toBe(10);
    expect(aLasSeis?.conteo.buenos).toBe(-10);
    expect(aLasSeis?.diferencia).toBe(10);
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

  it('suma el día desde las 05:00', () => {
    const horas = horasConteoVacias();
    horas['05:00'] = { ...conteoVacio(), anadidos: 8 };
    horas['06:00'] = { ...conteoVacio(), anadidos: 10 };

    expect(sumarHoras(horas, '05:00').totales).toBe(8);
    expect(sumarHoras(horas, '06:00').totales).toBe(18);
    expect(vistaNave(horas, '18:00').dia.totales).toBe(18);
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
    expect(resumen.camara.total).toBe(360);
    expect(resumen.diferenciaCamaraBuenos).toBe(10);
    expect(resumen.dia.diferencia).toBe(0);
  });
});
