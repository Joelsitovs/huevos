import { TestBed } from '@angular/core/testing';

import { conteoVacio, horasConteoVacias } from '../core/modelo';
import { NaveTabla } from './nave-tabla';

describe('NaveTabla', () => {
  it('muestra la diferencia cuando la hora no cuadra', async () => {
    await TestBed.configureTestingModule({ imports: [NaveTabla] }).compileComponents();
    const fixture = TestBed.createComponent(NaveTabla);
    const horas = horasConteoVacias();
    horas['06:00'] = { ...conteoVacio(), suelo: 10, anadidos: 10, rotos: 30 };
    fixture.componentRef.setInput('naveId', 'nave1');
    fixture.componentRef.setInput('nombre', 'Nave 1');
    fixture.componentRef.setInput('fechaTexto', '29 de noviembre de 2026');
    fixture.componentRef.setInput('horaCierre', '18:00');
    fixture.componentRef.setInput('horas', horas);
    fixture.detectChanges();
    await fixture.whenStable();

    const texto = (fixture.nativeElement.textContent as string).replace(/\s+/g, ' ');
    const cifra = fixture.nativeElement.querySelector('.cifra') as HTMLElement;

    expect(texto).toContain('Superan el total por 10');
    expect(texto).toContain('Huevos añadidos');
    expect(cifra.textContent?.trim()).toBe('-10');
    expect(texto).toContain('Huevos buenos · totales 20');
    expect(texto).toContain('Hasta 18:00: -10 buenos');
    expect(texto.indexOf('-10 buenos')).toBeLessThan(texto.indexOf('20 totales'));
  });

  it('destaca los huevos buenos de la hora por encima de los totales', async () => {
    await TestBed.configureTestingModule({ imports: [NaveTabla] }).compileComponents();
    const fixture = TestBed.createComponent(NaveTabla);
    const horas = horasConteoVacias();
    horas['10:00'] = { ...conteoVacio(), suelo: 1, anadidos: 5, rotos: 1 };
    fixture.componentRef.setInput('naveId', 'nave1');
    fixture.componentRef.setInput('nombre', 'Nave 1');
    fixture.componentRef.setInput('fechaTexto', '1 de diciembre de 2026');
    fixture.componentRef.setInput('horaCierre', '18:00');
    fixture.componentRef.setInput('hora', '10:00');
    fixture.componentRef.setInput('horas', horas);
    fixture.detectChanges();
    await fixture.whenStable();

    const cifra = fixture.nativeElement.querySelector('.cifra') as HTMLElement;
    const texto = fixture.nativeElement.textContent as string;

    expect(cifra.textContent?.trim()).toBe('5');
    expect(texto).toContain('Huevos buenos · totales 6');
    expect(texto).toContain('Hasta 18:00: 5 buenos');
    expect(texto).toContain('6 totales');
    expect(fixture.nativeElement.querySelector('.dato-bueno')).not.toBeNull();
  });
});
