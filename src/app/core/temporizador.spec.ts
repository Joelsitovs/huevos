import {
  DURACION_MS,
  desactivarTemporizador,
  iniciarTemporizador,
  normalizarTemporizador,
  textoCuenta,
  vistaTemporizador,
} from './temporizador';

const AHORA = Date.parse('2026-12-02T16:00:00.000Z');

describe('temporizador de 5 minutos', () => {
  it('empieza una cuenta de 05:00 y la comparten el mismo documento', () => {
    const doc = iniciarTemporizador(AHORA, ' Joel ');
    const remoto = normalizarTemporizador(doc);
    const vista = vistaTemporizador(remoto, AHORA);

    expect(doc.durationMs).toBe(DURACION_MS);
    expect(Date.parse(doc.endsAt) - Date.parse(doc.startedAt)).toBe(DURACION_MS);
    expect(doc.startedBy).toBe('Joel');
    expect(vista.fase).toBe('cuenta');
    expect(vista.restanteMs).toBe(DURACION_MS);
    expect(vista.etiqueta).toBe('05:00');
    expect(vista.progreso).toBe(0);
    expect(textoCuenta(60_000)).toBe('01:00');
  });

  it('descuenta el tiempo y pasa a aviso al llegar a cero', () => {
    const doc = iniciarTemporizador(AHORA, 'Ana');
    const aMitad = vistaTemporizador(doc, AHORA + 60_000);
    const alFinal = vistaTemporizador(doc, AHORA + DURACION_MS);
    const pasado = vistaTemporizador(doc, AHORA + DURACION_MS + 12_000);

    expect(aMitad.fase).toBe('cuenta');
    expect(aMitad.etiqueta).toBe('04:00');
    expect(aMitad.progreso).toBeCloseTo(0.2, 5);

    expect(alFinal.fase).toBe('aviso');
    expect(alFinal.restanteMs).toBe(0);
    expect(alFinal.etiqueta).toBe('+00:00');

    expect(pasado.fase).toBe('aviso');
    expect(pasado.pasadoMs).toBe(12_000);
    expect(pasado.etiqueta).toBe('+00:12');
    expect(pasado.progreso).toBe(1);
  });

  it('desactivar y reiniciar vuelven a dejar el estado compartido', () => {
    const activo = iniciarTemporizador(AHORA, 'Ana');
    const parado = desactivarTemporizador();
    const reinicio = iniciarTemporizador(AHORA + 10_000, 'María');

    expect(vistaTemporizador(parado, AHORA).fase).toBe('reposo');
    expect(normalizarTemporizador({ active: false })).toEqual(parado);
    expect(normalizarTemporizador(null).active).toBe(false);
    expect(vistaTemporizador(activo, AHORA + DURACION_MS + 1000).fase).toBe('aviso');
    expect(vistaTemporizador(reinicio, AHORA + 10_000).fase).toBe('cuenta');
    expect(vistaTemporizador(reinicio, AHORA + 10_000).etiqueta).toBe('05:00');
    expect(reinicio.startedBy).toBe('María');
  });
});
