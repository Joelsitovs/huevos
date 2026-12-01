import { TestBed } from '@angular/core/testing';

import { ResponsableCampo } from './responsable-campo';

describe('ResponsableCampo', () => {
  async function montar(valor = '') {
    await TestBed.configureTestingModule({ imports: [ResponsableCampo] }).compileComponents();
    const fixture = TestBed.createComponent(ResponsableCampo);
    fixture.componentRef.setInput('valor', valor);
    fixture.componentRef.setInput('clave', 'nave1-10:00');
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  it('no fija el nombre hasta pulsar el botón', async () => {
    const fixture = await montar();
    const emitidos: string[] = [];
    fixture.componentInstance.fijado.subscribe((nombre) => emitidos.push(nombre));

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = 'Jo';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(emitidos).toEqual([]);
    expect(fixture.nativeElement.textContent).not.toContain('Bloqueado');

    const boton = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(boton.disabled).toBe(false);
    boton.click();
    fixture.detectChanges();

    expect(emitidos).toEqual(['Jo']);
  });

  it('muestra el nombre ya guardado como solo lectura', async () => {
    const fixture = await montar('Ana');

    expect(fixture.nativeElement.querySelector('input')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Ana');
    expect(fixture.nativeElement.textContent).toContain('Bloqueado');
  });
});
