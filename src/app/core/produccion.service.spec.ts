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
    expect(filas[0]?.totales).toBe(500);
    expect(filas[2]?.naves.nave1.subtotal).toBe(304);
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

    expect(filasCamara(svc.dia())[0]?.diferenciaRecuento).toBe(5);
    svc.aplicarDesfase('nave1', '06:00');
    expect(filasCamara(svc.dia())[0]?.diferenciaRecuento).toBe(0);
    expect(svc.dia().camara.horas['06:00'].naves.nave1.ajuste).toBe(5);
    expect(svc.dia().naves.nave1.horas['06:00'].anadidos).toBe(205);
    expect(filasCamara(svc.dia())[0]?.naves.nave1.buenos).toBe(205);
    expect(filasCamara(svc.dia())[0]?.naves.nave1.cantidad).toBe(205);

    svc.fijarAjusteNave('nave1', '06:00', null);
    expect(svc.dia().naves.nave1.horas['06:00'].anadidos).toBe(200);
    expect(filasCamara(svc.dia())[0]?.naves.nave1.cantidad).toBe(200);
    expect(filasCamara(svc.dia())[0]?.diferenciaRecuento).toBe(5);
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

    svc.anotarDesbloqueoNave('nave1', '10:00', 'María');
    expect(svc.dia().camara.horas['10:00'].naves.nave1.responsable).toBe('Ana / María');
    svc.anotarDesbloqueoCamara('11:00', 'Luis');
    expect(svc.dia().camara.horas['11:00'].naves.nave1.responsable).toBe('Pedro / Luis');
    expect(svc.dia().camara.horas['11:00'].responsableCamara).toBe('Luis');
  });
});
