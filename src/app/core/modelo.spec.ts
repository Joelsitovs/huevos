import { firebaseConfigValida } from './firebase-config';
import { environment } from '../../environments/environment';
import { hoyISO, normalizarDia, normalizarNaves, parseAjuste, parseConteo } from './modelo';

describe('entradas', () => {
  it('acepta enteros y rechaza texto a medias', () => {
    expect(parseConteo('')).toBeNull();
    expect(parseConteo('0')).toBe(0);
    expect(parseConteo('124')).toBe(124);
    expect(parseConteo('12a')).toBeUndefined();
    expect(parseConteo('-1')).toBeUndefined();
    expect(parseAjuste('+60')).toBe(60);
    expect(parseAjuste('-60')).toBe(-60);
    expect(parseAjuste('-')).toBeUndefined();
    expect(parseAjuste('')).toBeNull();
  });

  it('formatea la fecha local', () => {
    expect(hoyISO(new Date(2026, 10, 29))).toBe('2026-11-29');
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
    expect(dia.naves.nave1.horas['06:00'].totales).toBe(10);
    expect(dia.naves.nave1.horas['06:00'].buenos).toBeNull();
    expect(dia.naves.nave1.horas['06:00'].suelo).toBeNull();
    expect(dia.naves.nave5.horas['19:00'].totales).toBeNull();
    expect(dia.camara.horas['19:00'].naves.nave1.cantidad).toBeNull();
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
  it('no da por válida la configuración de ejemplo', () => {
    expect(firebaseConfigValida(environment.firebase)).toBe(false);
    expect(environment.firebase.projectId).toBe('huevios-af440');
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
