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
    svc.actualizarConteo('nave1', '06:00', 'anadidos', 124);
    svc.actualizarConteo('nave2', '06:00', 'anadidos', 120);
    svc.actualizarConteo('nave3', '06:00', 'anadidos', 140);
    svc.actualizarConteo('nave5', '06:00', 'anadidos', 116);
    svc.actualizarConteo('nave1', '08:00', 'anadidos', 180);

    const filas = filasCamara(svc.dia());
    expect(filas.find((fila) => fila.hora === '06:00')?.totales).toBe(500);
    expect(filas.find((fila) => fila.hora === '08:00')?.naves.nave1.subtotal).toBe(304);
    expect(localStorage.getItem(claveDia('2026-11-29'))).toContain('"cantidad":124');
    expect(svc.estado()).toBe('local');
  });

  it('aplica el desfase del recuento a una nave y se puede deshacer', () => {
    const svc = TestBed.inject(ProduccionService);
    svc.setFecha('2026-11-29');
    svc.actualizarConteo('nave1', '06:00', 'anadidos', 200);
    svc.actualizarConteo('nave2', '06:00', 'anadidos', 200);
    svc.actualizarConteo('nave3', '06:00', 'anadidos', 200);
    svc.actualizarConteo('nave5', '06:00', 'anadidos', 200);
    svc.setRecuentoReal('06:00', 805);

    const filaDe = (hora: '06:00') => filasCamara(svc.dia()).find((fila) => fila.hora === hora);
    expect(filaDe('06:00')?.diferenciaRecuento).toBe(5);
    svc.aplicarDesfase('nave1', '06:00');
    expect(filaDe('06:00')?.diferenciaRecuento).toBe(0);
    expect(svc.dia().camara.horas['06:00'].naves.nave1.ajuste).toBe(5);
    expect(svc.dia().naves.nave1.horas['06:00'].anadidos).toBe(205);
    expect(filaDe('06:00')?.naves.nave1.buenos).toBe(205);
    expect(filaDe('06:00')?.naves.nave1.cantidad).toBe(205);

    svc.fijarAjusteNave('nave1', '06:00', null);
    expect(svc.dia().naves.nave1.horas['06:00'].anadidos).toBe(200);
    expect(filaDe('06:00')?.naves.nave1.cantidad).toBe(200);
    expect(filaDe('06:00')?.diferenciaRecuento).toBe(5);
  });

  it('fija el responsable de cada hora y no deja cambiarlo', () => {
    const svc = TestBed.inject(ProduccionService);
    svc.setFecha('2026-12-01');
    svc.fijarNombre('Joel');
    svc.actualizarConteo('nave1', '10:00', 'anadidos', 10);
    svc.actualizarCantidad('nave1', '10:00', 10);

    expect(svc.dia().camara.horas['10:00'].naves.nave1.responsable).toBe('');
    expect(svc.dia().camara.horas['10:00'].responsableCamara).toBe('');

    svc.actualizarResponsableNave('nave1', '10:00', 'Ana');
    svc.actualizarResponsableNave('nave1', '10:00', 'Luis');
    svc.actualizarResponsableNave('nave2', '10:00', 'Marta');
    svc.actualizarResponsableCamara('10:00', 'Joel');
    svc.actualizarResponsableCamara('10:00', 'Otra');
    svc.actualizarResponsableNave('nave1', '11:00', 'Pedro');

    const aLas10 = svc.dia().camara.horas['10:00'];
    expect(aLas10.naves.nave1.responsable).toBe('Ana');
    expect(aLas10.naves.nave2.responsable).toBe('Marta');
    expect(aLas10.responsableCamara).toBe('Joel');
    expect(svc.dia().camara.horas['11:00'].naves.nave1.responsable).toBe('Pedro');
    expect(svc.dia().camara.horas['11:00'].responsableCamara).toBe('');

    expect(aLas10.naves.nave1.historial.map((entrada) => entrada.accion)).toEqual(['registro']);
    expect(aLas10.historial[0]?.nombre).toBe('Joel');

    svc.anotarDesbloqueoNave('nave1', '10:00', 'María');
    const trasMaria = svc.dia().camara.horas['10:00'].naves.nave1;
    expect(trasMaria.responsable).toBe('Ana / María');
    expect(trasMaria.historial.map((entrada) => entrada.nombre)).toEqual(['Ana', 'María']);
    expect(trasMaria.historial[0]?.accion).toBe('registro');
    expect(trasMaria.historial[1]?.accion).toBe('desbloqueo');
    expect(trasMaria.historial[0]?.en).not.toBe('');

    svc.anotarDesbloqueoCamara('11:00', 'Luis');
    const aLas11 = svc.dia().camara.horas['11:00'];
    expect(aLas11.naves.nave1.responsable).toBe('Pedro / Luis');
    expect(aLas11.naves.nave1.historial.map((entrada) => entrada.nombre)).toEqual(['Pedro', 'Luis']);
    expect(aLas11.responsableCamara).toBe('Luis');
    expect(aLas11.historial[0]?.accion).toBe('registro');
    expect(aLas11.naves.nave2.historial[0]?.nombre).toBe('Luis');
  });
});
