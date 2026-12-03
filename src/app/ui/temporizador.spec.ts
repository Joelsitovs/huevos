import { TestBed } from '@angular/core/testing';

import { CONECTAR_FIREBASE } from '../core/produccion.service';
import { TemporizadorGadget } from './temporizador';

describe('TemporizadorGadget', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TemporizadorGadget],
      providers: [{ provide: CONECTAR_FIREBASE, useValue: false }],
    }).compileComponents();
  });

  it('arranca la cuenta y deja desactivarla', async () => {
    const fixture = TestBed.createComponent(TemporizadorGadget);
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;

    const poner = raiz.querySelector('[aria-label="Activar temporizador de 5 minutos"]') as HTMLButtonElement;
    expect(poner.textContent).toContain('5 min');
    poner.click();
    fixture.detectChanges();

    expect(raiz.textContent).toContain('05:00');
    expect(raiz.querySelector('.timer-progreso')).not.toBeNull();
    expect(document.body.classList.contains('timer-activo')).toBe(true);

    const cancelar = raiz.querySelector('[aria-label="Cancelar temporizador"]') as HTMLButtonElement;
    cancelar.click();
    fixture.detectChanges();

    expect(raiz.querySelector('[aria-label="Activar temporizador de 5 minutos"]')).not.toBeNull();
    expect(raiz.textContent).not.toContain('05:00');
    expect(document.body.classList.contains('timer-activo')).toBe(false);
  });
});
