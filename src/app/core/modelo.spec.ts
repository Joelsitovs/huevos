import { firebaseConfigValida } from './firebase-config';
import { mensajeError } from './mensaje-error';
import { environment } from '../../environments/environment';
import {
  anotarResponsable,
  fechaAnterior,
  historialDesdeTexto,
  HORAS,
  horaBloqueada,
  hoyISO,
  normalizarDia,
  normalizarNaves,
  parseAjuste,
  parseConteo,
  registrarResponsable,
  textoResponsables,
} from './modelo';

describe('entradas', () => {
  it('acepta enteros y rechaza texto a medias', () => {
    expect(parseConteo('')).toBeNull();
    expect(parseConteo('0')).toBe(0);
    expect(parseConteo('124')).toBe(124);
    expect(parseConteo('12a')).toBeUndefined();
    expect(parseConteo('-1')).toBeUndefined();
    expect(parseConteo('12.368')).toBe(12368);
    expect(parseConteo('12 368')).toBe(12368);
    expect(parseConteo('12,368')).toBe(12368);
    expect(parseConteo('12368')).toBe(12368);
    expect(parseConteo('123.456')).toBe(123456);
    expect(parseConteo('12.368,50')).toBe(12368);
    expect(parseAjuste('+60')).toBe(60);
    expect(parseAjuste('-60')).toBe(-60);
    expect(parseAjuste('-')).toBeUndefined();
    expect(parseAjuste('')).toBeNull();
  });

  it('formatea la fecha local', () => {
    expect(hoyISO(new Date(2026, 10, 29))).toBe('2026-11-29');
  });

  it('resta un día al cambiar de mes sin usar UTC', () => {
    expect(fechaAnterior('2026-12-01')).toBe('2026-11-30');
    expect(fechaAnterior('2026-01-01')).toBe('2025-12-31');
    expect(fechaAnterior('2026-03-01')).toBe('2026-02-28');
  });

  it('bloquea las horas ya pasadas y deja editable la hora en curso', () => {
    const ahora = new Date(2026, 11, 1, 8, 15);
    expect(horaBloqueada('2026-11-30', '19:00', ahora)).toBe(true);
    expect(horaBloqueada('2026-12-01', '05:00', ahora)).toBe(true);
    expect(horaBloqueada('2026-12-01', '07:00', ahora)).toBe(true);
    expect(horaBloqueada('2026-12-01', '05:00', new Date(2026, 11, 1, 5, 10))).toBe(false);
    expect(horaBloqueada('2026-12-01', '08:00', ahora)).toBe(false);
    expect(horaBloqueada('2026-12-01', '14:00', ahora)).toBe(false);
    expect(horaBloqueada('2026-12-02', '06:00', ahora)).toBe(false);
    expect(anotarResponsable('Joel', 'María')).toBe('Joel / María');
    expect(anotarResponsable('Joel / María', 'María')).toBe('Joel / María');
    expect(anotarResponsable('', 'María')).toBe('María');
  });

  it('acumula el historial y no pisa al responsable original', () => {
    const primero = registrarResponsable([], '', 'Joel', 'registro', '2026-12-01T07:12:00.000Z');
    expect(primero?.responsable).toBe('Joel');
    expect(primero?.historial).toEqual([
      { nombre: 'Joel', accion: 'registro', en: '2026-12-01T07:12:00.000Z' },
    ]);

    const repetido = registrarResponsable(primero!.historial, primero!.responsable, 'Luis', 'registro');
    expect(repetido).toBeNull();

    const despues = registrarResponsable(
      primero!.historial,
      primero!.responsable,
      'María',
      'desbloqueo',
      '2026-12-01T09:05:00.000Z',
    );
    expect(despues?.responsable).toBe('Joel / María');
    expect(despues?.historial.map((entrada) => entrada.nombre)).toEqual(['Joel', 'María']);
    expect(despues?.historial[0]).toEqual(primero?.historial[0]);
    expect(despues?.historial[1]?.accion).toBe('desbloqueo');
    expect(textoResponsables(despues!.historial)).toBe('Joel / María');
    expect(historialDesdeTexto('Joel / María').map((entrada) => entrada.accion)).toEqual([
      'registro',
      'desbloqueo',
    ]);
  });
});

describe('normalizar', () => {
  it('completa un documento a medias y descarta números imposibles', () => {
    const dia = normalizarDia('2026-11-29', {
      horaCierre: '25:00',
      ajuste: 1.5,
      naves: {
        nave1: { horas: { '06:00': { totales: 10, buenos: -3, suelo: 'no' } } },
      },
    });

    expect(dia.fecha).toBe('2026-11-29');
    expect(dia.horaCierre).toBe('18:00');
    expect(dia.ajuste).toBeNull();
    expect(dia.naves.nave1.horas['06:00'].anadidos).toBe(10);
    expect(dia.naves.nave1.horas['06:00'].totales).toBe(10);
    expect(dia.naves.nave1.horas['06:00'].buenos).toBe(10);
    expect(dia.naves.nave1.horas['06:00'].suelo).toBeNull();
    expect(dia.naves.nave5.horas['19:00'].totales).toBeNull();
    expect(dia.camara.horas['19:00'].naves.nave1.cantidad).toBeNull();
  });

  it('recupera el historial antiguo y el guardado en la lista', () => {
    const dia = normalizarDia('2026-12-01', {
      camara: {
        horas: {
          '06:00': {
            responsableCamara: 'Ana / Luis',
            naves: {
              nave1: {
                responsable: 'Joel',
                historial: [{ nombre: 'Joel', accion: 'registro', en: '2026-12-01T07:12:00.000Z' }],
              },
            },
          },
        },
      },
    });

    expect(dia.camara.horas['06:00'].historial.map((entrada) => entrada.nombre)).toEqual(['Ana', 'Luis']);
    expect(dia.camara.horas['06:00'].naves.nave1.historial).toEqual([
      { nombre: 'Joel', accion: 'registro', en: '2026-12-01T07:12:00.000Z' },
    ]);
    expect(dia.camara.horas['07:00'].naves.nave1.historial).toEqual([]);
  });

  it('deja las 05:00 vacías si el día guardado no tiene esa hora', () => {
    expect(HORAS[0]).toBe('05:00');
    expect(HORAS.at(-1)).toBe('19:00');
    const dia = normalizarDia('2026-12-01', {
      naves: { nave1: { horas: { '06:00': { anadidos: 10 } } } },
    });

    expect(dia.naves.nave1.horas['05:00'].anadidos).toBeNull();
    expect(dia.naves.nave1.horas['05:00'].totales).toBeNull();
    expect(dia.naves.nave1.horas['06:00'].anadidos).toBe(10);
    expect(dia.camara.horas['05:00'].recuentoReal).toBeNull();
    expect(dia.camara.horas['05:00'].naves.nave1.cantidad).toBeNull();
    expect(dia.camara.horas['05:00'].naves.nave1.responsable).toBe('');
  });

  it('conserva los nombres editados y repone los que faltan', () => {
    expect(normalizarNaves({ naves: [{ id: 'nave5', nombre: 'Galpón norte' }] })).toEqual([
      { id: 'nave1', nombre: 'Nave 1' },
      { id: 'nave2', nombre: 'Nave 2' },
      { id: 'nave3', nombre: 'Nave 3' },
      { id: 'nave5', nombre: 'Galpón norte' },
    ]);
  });
});

describe('firebase', () => {
  it('usa la app web de huevios-af440', () => {
    expect(environment.firebase.projectId).toBe('huevios-af440');
    expect(environment.firebase.appId).toBe('1:352276254888:web:c278d8b831b08c1301b29d');
    expect(firebaseConfigValida(environment.firebase)).toBe(true);
  });

  it('rechaza marcadores de posición', () => {
    expect(
      firebaseConfigValida({
        ...environment.firebase,
        apiKey: 'TU_API_KEY',
        appId: 'TU_APP_ID',
        messagingSenderId: 'TU_SENDER_ID',
      }),
    ).toBe(false);
  });

  it('explica cómo activar Authentication si el proyecto aún no lo tiene', () => {
    expect(mensajeError({ code: 'auth/configuration-not-found' })).toContain('Anónimo');
  });

  it('acepta una clave real del mismo proyecto', () => {
    expect(
      firebaseConfigValida({
        ...environment.firebase,
        apiKey: 'AIzaSyA1234567890abcdefghij',
        appId: '1:555:web:abc123',
        messagingSenderId: '123456789012',
      }),
    ).toBe(true);
  });
});
