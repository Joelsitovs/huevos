import { TestBed } from '@angular/core/testing';

import { App } from './app';
import { CONECTAR_FIREBASE } from './core/produccion.service';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [{ provide: CONECTAR_FIREBASE, useValue: false }],
    }).compileComponents();
  });

  it('muestra el título de la planilla', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Control de huevos');
    expect(compiled.textContent).not.toContain('Falta la configuración de Firebase');
    expect(compiled.querySelector('select')?.value).toBe('18:00');
  });
});
