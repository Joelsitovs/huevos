import { construirCsvNave, fechaPlanilla, horaPlanilla, nombreCsvNave } from './csv';
import { conteoVacio, diaVacio, navesPorDefecto } from './modelo';

describe('csv de la planilla', () => {
  it('sigue la hoja de cada nave, con punto y coma y BOM', () => {
    const dia = diaVacio('2026-12-02');
    dia.lote = '22';
    dia.periodo = '';
    dia.naves.nave1.horas['06:00'] = {
      ...conteoVacio(),
      suelo: 10,
      anadidos: 100,
      rotos: 5,
    };
    dia.naves.nave1.horas['19:00'] = { ...conteoVacio(), anadidos: 10 };
    dia.camara.horas['06:00'].naves.nave1.responsable = 'Ana';
    dia.camara.horas['07:00'].naves.nave1.responsable = 'Joel';
    dia.camara.horas['07:00'].naves.nave1.historial = [
      { nombre: 'Joel', accion: 'registro', en: '2026-12-02T07:12:00.000Z' },
      { nombre: 'María', accion: 'desbloqueo', en: '2026-12-02T09:05:00.000Z' },
    ];
    dia.naves.nave2.horas['06:00'] = { ...conteoVacio(), anadidos: 50 };

    const nave1 = navesPorDefecto()[0];
    const csv = construirCsvNave(dia, nave1);
    const filas = csv.replace(/^\uFEFF/, '').trim().split('\r\n');

    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(filas[0]).toBe('Puesta Procavi-Cañete');
    expect(filas[1]).toBe('Fecha:;2-12-26');
    expect(filas[2]).toBe('Nave:;Nave 1');
    expect(filas[3]).toBe('Lote;22');
    expect(filas[4]).toBe('Periodo:;');
    expect(filas[6]).toBe(
      'Horas;Huevos suelo;Huevos Totales;Huevos Buenos;Huevos Rotos;Huevos Sucios;Huevos Chicos;Huevos Grandes;H. deformados;Responsables',
    );
    expect(filas[7]).toBe('5:00;;;;;;;;;');
    expect(filas[8]).toBe('6:00;10;110;105;5;;;;;Ana');
    expect(filas[9]).toBe('7:00;;;;;;;;;Joel / María');
    expect(filas[21]).toBe('19:00;;10;10;;;;;;');
    expect(filas[22]).toBe('TOTALES;10;120;115;5;0;0;0;0;');
    expect(csv).not.toContain('50');
    expect(horaPlanilla('05:00')).toBe('5:00');
    expect(horaPlanilla('06:00')).toBe('6:00');
    expect(fechaPlanilla('2026-12-02')).toBe('2-12-26');
    expect(nombreCsvNave('2026-12-02', 'Nave 1')).toBe('puesta-procavi-canete-2026-12-02-nave-1.csv');
  });
});
