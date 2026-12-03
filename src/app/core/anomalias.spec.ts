import { agruparPorHora, anomaliasDelDia, esAnomalia, textoAnomalia } from './anomalias';
import { conteoVacio, diaVacio, type Hora, type NaveId } from './modelo';

const NOMBRES = [
  { id: 'nave1' as NaveId, nombre: 'Nave 1' },
  { id: 'nave2' as NaveId, nombre: 'Nave 2' },
  { id: 'nave3' as NaveId, nombre: 'Nave 3' },
  { id: 'nave5' as NaveId, nombre: 'Nave 5' },
];

function diaCon(hora: Hora, valores: Partial<Record<NaveId, number>>) {
  const dia = diaVacio('2026-12-03');
  for (const [id, buenos] of Object.entries(valores) as Array<[NaveId, number]>) {
    dia.naves[id].horas[hora] = { ...conteoVacio(), anadidos: buenos };
  }
  return dia;
}

describe('anomalías entre naves', () => {
  it('no marca tres naves cuando el 09:00 va de 92 a 136', () => {
    const dia = diaCon('09:00', { nave1: 98, nave2: 124, nave3: 92, nave5: 136 });
    expect(anomaliasDelDia(dia, NOMBRES)).toEqual([]);
  });

  it('marca solo la nave que se sale del grupo', () => {
    const dia = diaCon('08:00', { nave1: 216, nave2: 192, nave3: 198, nave5: 123 });
    const avisos = anomaliasDelDia(dia, NOMBRES);

    expect(avisos.map((aviso) => aviso.id)).toEqual(['nave5']);
    expect(avisos[0]?.buenos).toBe(123);
    expect(avisos[0]?.mediana).toBe(195);
    expect(textoAnomalia(avisos[0]!)).toContain('123 huevos');
    expect(textoAnomalia(avisos[0]!)).toContain('frente a ~195');

    const rara = diaCon('10:00', { nave1: 160, nave2: 189, nave3: 92, nave5: 216 });
    expect(anomaliasDelDia(rara, NOMBRES).map((aviso) => aviso.id)).toEqual(['nave3']);
  });

  it('si casi todas se desvían, se queda con la más extrema', () => {
    const dia = diaCon('13:00', { nave1: 50, nave2: 55, nave3: 200, nave5: 210 });
    const avisos = anomaliasDelDia(dia, NOMBRES);
    expect(avisos).toHaveLength(1);
    expect(avisos[0]?.id).toBe('nave5');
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
    const dia = diaCon('08:00', { nave1: 216, nave2: 192, nave3: 198, nave5: 123 });
    dia.camara.horas['08:00'].naves.nave5.anomaliaOk = 123;

    expect(anomaliasDelDia(dia, NOMBRES).find((aviso) => aviso.id === 'nave5')?.confirmada).toBe(true);

    dia.naves.nave5.horas['08:00'] = { ...conteoVacio(), anadidos: 80 };
    const otraVez = anomaliasDelDia(dia, NOMBRES).find((aviso) => aviso.id === 'nave5');
    expect(otraVez?.confirmada).toBe(false);
    expect(otraVez?.buenos).toBe(80);
  });

  it('agrupa los avisos por hora y ordena las naves', () => {
    const grupos = agruparPorHora([
      aviso('nave5', '09:00', 136),
      aviso('nave3', '09:00', 92),
      aviso('nave3', '10:00', 92),
    ]);

    expect(grupos.map((grupo) => grupo.hora)).toEqual(['09:00', '10:00']);
    expect(grupos[0]?.avisos.map((item) => item.id)).toEqual(['nave3', 'nave5']);
  });
});

function aviso(id: NaveId, hora: Hora, buenos: number) {
  return {
    id,
    nombre: NOMBRES.find((nave) => nave.id === id)?.nombre ?? id,
    hora,
    buenos,
    mediana: 100,
    otras: [],
    confirmada: false,
  };
}
