import { TestBed } from '@angular/core/testing';

import { filasCamara } from './calculos';
import { claveDia } from './local';
import { CONECTAR_FIREBASE, ProduccionService } from './produccion.service';

describe('ProduccionService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: CONECTAR_FIREBASE, useValue: false }],
    });
  });

  it('guarda la planilla del día en el dispositivo', () => {
    const svc = TestBed.inject(ProduccionService);
    svc.setFecha('2026-11-29');
    svc.actualizarCantidad('nave1', '06:00', 124);
    svc.actualizarCantidad('nave2', '06:00', 120);
    svc.actualizarCantidad('nave3', '06:00', 140);
    svc.actualizarCantidad('nave5', '06:00', 116);
    svc.actualizarCantidad('nave1', '08:00', 180);

    const filas = filasCamara(svc.dia());
    expect(filas[0]?.totales).toBe(500);
    expect(filas[2]?.naves.nave1.subtotal).toBe(304);
    expect(localStorage.getItem(claveDia('2026-11-29'))).toContain('"cantidad":124');
    expect(svc.estado()).toBe('local');
  });
});
