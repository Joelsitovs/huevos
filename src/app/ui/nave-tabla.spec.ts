import { TestBed } from '@angular/core/testing';

import { conteoVacio, horasConteoVacias } from '../core/modelo';
import { NaveTabla } from './nave-tabla';

describe('NaveTabla', () => {
  it('muestra la diferencia cuando la hora no cuadra', async () => {
    await TestBed.configureTestingModule({ imports: [NaveTabla] }).compileComponents();
    const fixture = TestBed.createComponent(NaveTabla);
    const horas = horasConteoVacias();
    horas['06:00'] = { ...conteoVacio(), totales: 10, buenos: 4 };
    fixture.componentRef.setInput('naveId', 'nave1');
    fixture.componentRef.setInput('nombre', 'Nave 1');
    fixture.componentRef.setInput('fechaTexto', '29 de noviembre de 2026');
    fixture.componentRef.setInput('horaCierre', '18:00');
    fixture.componentRef.setInput('horas', horas);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Faltan 6');
    expect(fixture.nativeElement.textContent).toContain('Huevos suelo');
  });
});
