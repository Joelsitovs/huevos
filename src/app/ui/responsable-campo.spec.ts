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
    expect(fixture.nativeElement.querySelector('.historial')).toBeNull();
  });

  it('conserva al primero y despliega quién editó después', async () => {
    const fixture = await montar('Ana');
    fixture.componentRef.setInput('historial', [
      { nombre: 'Joel', accion: 'registro', en: '2026-12-01T07:12:00.000Z' },
      { nombre: 'María', accion: 'desbloqueo', en: '2026-12-01T09:05:00.000Z' },
    ]);
    fixture.detectChanges();

    const texto = (fixture.nativeElement.textContent as string).replace(/\s+/g, ' ');
    expect(texto).toContain('Joel');
    expect(texto).toContain('(+1 edición)');
    expect(fixture.nativeElement.querySelector('.historial')?.hasAttribute('open')).toBe(false);

    const resumen = fixture.nativeElement.querySelector('.historial summary') as HTMLElement;
    resumen.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.historial')?.hasAttribute('open')).toBe(true);

    const abierto = (fixture.nativeElement.textContent as string).replace(/\s+/g, ' ');
    expect(abierto).toContain('1. Joel');
    expect(abierto).toContain('(registro)');
    expect(abierto).toContain('2. María');
    expect(abierto).toContain('(desbloqueó)');
  });
});
