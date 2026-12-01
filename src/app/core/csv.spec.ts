import { construirCsv } from './csv';
import { diaVacio, navesPorDefecto } from './modelo';

describe('csv', () => {
  it('exporta el día con punto y coma y el total de la cámara', () => {
    const dia = diaVacio('2026-11-29');
    dia.camara.horas['06:00'].naves.nave1.cantidad = 124;
    dia.camara.horas['06:00'].naves.nave2.cantidad = 120;
    dia.camara.horas['06:00'].naves.nave3.cantidad = 140;
    dia.camara.horas['06:00'].naves.nave5.cantidad = 116;

    const csv = construirCsv(dia, navesPorDefecto());

    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('Fecha;2026-11-29');
    expect(csv).toContain('06:00;Nave 1;124;124;;;500');
    expect(csv).toContain('06:00;Nave 5;116;116;;;500');
    expect(csv).toContain('Huevos buenos');
  });
});
