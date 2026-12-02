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
    const activa = compiled.querySelector('.horas-grid button.activa') as HTMLButtonElement;
    expect(activa?.getAttribute('aria-selected')).toBe('true');
    expect(compiled.textContent).not.toContain('Anterior');
    expect(compiled.querySelector('[aria-label="Hora anterior"]')).not.toBeNull();
    expect(compiled.querySelector('.horas-grid button')?.textContent?.trim()).toBe('05');
    expect(compiled.querySelectorAll('.horas-grid button')).toHaveLength(15);

    const otra = [...compiled.querySelectorAll('.horas-grid button')].find(
      (boton) => boton !== activa,
    ) as HTMLButtonElement;
    otra.click();
    fixture.detectChanges();
    expect(otra.classList.contains('activa')).toBe(true);
    expect(activa.classList.contains('activa')).toBe(false);
    expect(compiled.querySelector('.reloj-hora strong')?.textContent).toBe(otra.textContent?.trim() + ':00');

    expect(compiled.querySelectorAll('.secciones-naves button')).toHaveLength(4);
    expect(compiled.querySelector('.secciones')?.scrollWidth).toBe(compiled.querySelector('.secciones')?.clientWidth);
    const camara = [...compiled.querySelectorAll('.secciones button')].find((boton) =>
      boton.textContent?.includes('Cámara'),
    ) as HTMLButtonElement;
    camara.click();
    fixture.detectChanges();
    expect(camara.getAttribute('aria-selected')).toBe('true');
    expect(compiled.textContent).toContain('Herramientas');
    expect(compiled.textContent).toContain('CSV de esta nave');
    expect(compiled.textContent).toContain('CSV de las 4 naves');
    expect(compiled.textContent).toContain('Imprimir');
    expect(compiled.querySelector('[aria-label="Abrir calculadora"]')).not.toBeNull();
  });
});
