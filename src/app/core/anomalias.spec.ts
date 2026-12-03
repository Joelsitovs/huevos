import { anomaliasDelDia, esAnomalia, textoAnomalia } from './anomalias';
import { conteoVacio, diaVacio, type NaveId } from './modelo';

const NOMBRES = [
  { id: 'nave1' as NaveId, nombre: 'Nave 1' },
  { id: 'nave2' as NaveId, nombre: 'Nave 2' },
  { id: 'nave3' as NaveId, nombre: 'Nave 3' },
  { id: 'nave5' as NaveId, nombre: 'Nave 5' },
];

function diaCon(hora: '09:00' | '14:00' | '06:00', valores: Partial<Record<NaveId, number>>) {
  const dia = diaVacio('2026-12-03');
  for (const [id, buenos] of Object.entries(valores) as Array<[NaveId, number]>) {
    dia.naves[id].horas[hora] = { ...conteoVacio(), anadidos: buenos };
  }
  return dia;
}

describe('anomalías entre naves', () => {
  it('marca la nave 3 a las 09:00 con 92 frente al resto', () => {
    const dia = diaCon('09:00', { nave1: 98, nave2: 124, nave3: 92, nave5: 136 });
    const avisos = anomaliasDelDia(dia, NOMBRES).filter((aviso) => aviso.id === 'nave3');

    expect(avisos).toHaveLength(1);
    expect(avisos[0]?.buenos).toBe(92);
    expect(avisos[0]?.mediana).toBe(124);
    expect(avisos[0]?.confirmada).toBe(false);
    expect(textoAnomalia(avisos[0]!)).toContain('92 huevos');
    expect(textoAnomalia(avisos[0]!)).toContain('Nave 1: 98');
    expect(textoAnomalia(avisos[0]!)).toContain('Nave 5: 136');
  });

  it('no avisa cuando las naves van parejas', () => {
    const dia = diaCon('14:00', { nave1: 103, nave2: 101, nave3: 102, nave5: 96 });
    expect(anomaliasDelDia(dia, NOMBRES)).toEqual([]);
  });

  it('no compara si hay menos de tres naves con datos', () => {
    const dia = diaCon('09:00', { nave1: 200, nave3: 40 });
    expect(anomaliasDelDia(dia, NOMBRES)).toEqual([]);
  });

  it('ignora diferencias pequeñas como 5 frente a 8', () => {
    expect(esAnomalia(5, 8)).toBe(false);
    const dia = diaCon('06:00', { nave1: 8, nave2: 6, nave3: 5, nave5: 7 });
    expect(anomaliasDelDia(dia, NOMBRES)).toEqual([]);
  });

  it('deja de avisar al confirmar y vuelve si cambia el número', () => {
    const dia = diaCon('09:00', { nave1: 98, nave2: 124, nave3: 92, nave5: 136 });
    dia.camara.horas['09:00'].naves.nave3.anomaliaOk = 92;

    const confirmada = anomaliasDelDia(dia, NOMBRES).find((aviso) => aviso.id === 'nave3');
    expect(confirmada?.confirmada).toBe(true);

    dia.naves.nave3.horas['09:00'] = { ...conteoVacio(), anadidos: 80 };
    const otraVez = anomaliasDelDia(dia, NOMBRES).find((aviso) => aviso.id === 'nave3');
    expect(otraVez?.confirmada).toBe(false);
    expect(otraVez?.buenos).toBe(80);
  });
});
