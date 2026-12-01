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
    expect(texto).toContain('Hasta 06:00');
    expect(texto).toContain('Día completo');
    expect(texto).toContain('Rotos');
    expect(texto).toContain('Sucios');
    expect(texto).toContain('Chicos');
    expect(texto).toContain('Grandes');
    expect(texto).toContain('Deformados');
    expect(fixture.nativeElement.querySelector('.resumen-nave .cifra')?.textContent?.trim()).toBe('-10');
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
    expect(texto).toContain('83,3 %');
    expect(texto).toContain('16,7 %');
    expect(fixture.nativeElement.querySelector('.dato-bueno')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.resumen-nave .cifra')?.textContent?.trim()).toBe('5');
  });

  it('el día completo suma también las 19:00', async () => {
    await TestBed.configureTestingModule({ imports: [NaveTabla] }).compileComponents();
    const fixture = TestBed.createComponent(NaveTabla);
    const horas = horasConteoVacias();
    horas['06:00'] = { ...conteoVacio(), anadidos: 100 };
    horas['19:00'] = { ...conteoVacio(), anadidos: 10, rotos: 4, sucios: 1 };
    fixture.componentRef.setInput('naveId', 'nave3');
    fixture.componentRef.setInput('nombre', 'Nave 3');
    fixture.componentRef.setInput('fechaTexto', '1 de diciembre de 2026');
    fixture.componentRef.setInput('horaCierre', '18:00');
    fixture.componentRef.setInput('horas', horas);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.resumen-nave .cifra')?.textContent?.trim()).toBe('100');

    const dia = [...fixture.nativeElement.querySelectorAll('.alcance button')].find((boton) =>
      (boton as HTMLButtonElement).textContent?.includes('Día completo'),
    ) as HTMLButtonElement;
    dia.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const texto = (fixture.nativeElement.textContent as string).replace(/\s+/g, ' ');
    expect(fixture.nativeElement.querySelector('.resumen-nave .cifra')?.textContent?.trim()).toBe('105');
    expect(texto).toContain('110');
    expect(texto).toContain('3,6 %');
  });

  it('acumula hasta la hora seleccionada y deja el día completo aparte', async () => {
    await TestBed.configureTestingModule({ imports: [NaveTabla] }).compileComponents();
    const fixture = TestBed.createComponent(NaveTabla);
    const horas = horasConteoVacias();
    horas['06:00'] = { ...conteoVacio(), suelo: 10, anadidos: 90 };
    horas['09:00'] = { ...conteoVacio(), anadidos: 40, rotos: 5 };
    horas['14:00'] = { ...conteoVacio(), anadidos: 20 };
    horas['19:00'] = { ...conteoVacio(), anadidos: 10, rotos: 4 };
    fixture.componentRef.setInput('naveId', 'nave1');
    fixture.componentRef.setInput('nombre', 'Nave 1');
    fixture.componentRef.setInput('fechaTexto', '1 de diciembre de 2026');
    fixture.componentRef.setInput('horaCierre', '19:00');
    fixture.componentRef.setInput('hora', '09:00');
    fixture.componentRef.setInput('horas', horas);
    fixture.detectChanges();
    await fixture.whenStable();

    const raiz = fixture.nativeElement as HTMLElement;
    const texto = () => (raiz.querySelector('.resumen-nave')?.textContent ?? '').replace(/\s+/g, ' ');
    const pestana = () =>
      (raiz.querySelector('.alcance button.activa')?.textContent ?? '').replace(/\s+/g, ' ').trim();
    const buenos = () => raiz.querySelector('.resumen-nave .cifra')?.textContent?.trim();

    expect(pestana()).toBe('Hasta 09:00');
    expect(buenos()).toBe('135');
    expect(texto()).toContain('Totales 140');
    expect(texto()).toContain('96,4 %');
    expect(texto()).toContain('3,6 %');

    fixture.componentRef.setInput('hora', '14:00');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(pestana()).toBe('Hasta 14:00');
    expect(buenos()).toBe('155');
    expect(texto()).toContain('Totales 160');
    expect(texto()).toContain('96,9 %');

    const dia = [...raiz.querySelectorAll('.alcance button')].find((boton) =>
      boton.textContent?.includes('Día completo'),
    ) as HTMLButtonElement;
    dia.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(buenos()).toBe('161');
    expect(texto()).toContain('Totales 170');
    expect(texto()).toContain('94,7 %');
  });
});
