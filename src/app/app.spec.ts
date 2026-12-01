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

  it('pide el nombre antes de la planilla', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Escribe tu nombre');
    expect(compiled.querySelector('select')).toBeNull();
  });

  it('muestra la planilla si el nombre ya está guardado', async () => {
    localStorage.setItem('huevios.v1.nombre', 'Ana');
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Control de huevos');
    expect(compiled.textContent).toContain('Ana');
    expect(compiled.querySelector('select')?.value).toBe('18:00');
  });
});
