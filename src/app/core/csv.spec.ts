import { construirCsv } from './csv';
import { diaVacio, navesPorDefecto } from './modelo';

describe('csv', () => {
  it('exporta el día con punto y coma y el total de la cámara', () => {
    const dia = diaVacio('2026-11-29');
    dia.naves.nave1.horas['06:00'] = { ...dia.naves.nave1.horas['06:00'], anadidos: 124 };
    dia.naves.nave2.horas['06:00'] = { ...dia.naves.nave2.horas['06:00'], anadidos: 120 };
    dia.naves.nave3.horas['06:00'] = { ...dia.naves.nave3.horas['06:00'], anadidos: 140 };
    dia.naves.nave5.horas['06:00'] = { ...dia.naves.nave5.horas['06:00'], anadidos: 116 };

    const csv = construirCsv(dia, navesPorDefecto());

    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('Fecha;2026-11-29');
    expect(csv).toContain('06:00;Nave 1;124;124;;;500');
    expect(csv).toContain('06:00;Nave 5;116;116;;;500');
    expect(csv).toContain('Huevos buenos');
  });
});
