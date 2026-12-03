import { TestBed } from '@angular/core/testing';

import { CONECTAR_FIREBASE } from './produccion.service';
import { DURACION_MS, iniciarTemporizador } from './temporizador';
import { TemporizadorService } from './temporizador.service';

describe('TemporizadorService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: CONECTAR_FIREBASE, useValue: false }],
    });
  });

  it('sincroniza inicio, cuenta atrás, aviso y desactivación', () => {
    const svc = TestBed.inject(TemporizadorService);

    expect(svc.vista().fase).toBe('reposo');

    svc.iniciar('Joel');
    expect(svc.vista().fase).toBe('cuenta');
    expect(svc.vista().etiqueta).toBe('05:00');
    expect(svc.vista().startedBy).toBe('Joel');

    svc.aplicarRemoto(iniciarTemporizador(Date.now() - DURACION_MS - 12_000, 'Ana'));
    expect(svc.vista().fase).toBe('aviso');
    expect(svc.vista().pasadoMs).toBeGreaterThanOrEqual(12_000);
    expect(svc.vista().startedBy).toBe('Ana');

    svc.reiniciar('María');
    expect(svc.vista().fase).toBe('cuenta');
    expect(svc.vista().startedBy).toBe('María');
    expect(svc.vista().restanteMs).toBeGreaterThan(DURACION_MS - 2000);

    svc.desactivar();
    expect(svc.vista().fase).toBe('reposo');
  });
});
