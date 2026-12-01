import { TestBed } from '@angular/core/testing';

import { CalculadoraFlotante } from './calculadora';

describe('CalculadoraFlotante', () => {
  async function montar() {
    await TestBed.configureTestingModule({ imports: [CalculadoraFlotante] }).compileComponents();
    const fixture = TestBed.createComponent(CalculadoraFlotante);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  function pulsar(raiz: HTMLElement, etiqueta: string): void {
    const boton = [...raiz.querySelectorAll('button')].find((item) =>
      item.textContent?.includes(etiqueta) || item.getAttribute('aria-label') === etiqueta,
    ) as HTMLButtonElement;
    boton.click();
  }

  it('abre el panel y calcula sin salir de la página', async () => {
    const fixture = await montar();
    const raiz = fixture.nativeElement as HTMLElement;
    expect(raiz.querySelector('#calculadora')).toBeNull();

    pulsar(raiz, 'Abrir calculadora');
    fixture.detectChanges();

    const panel = raiz.querySelector('#calculadora');
    expect(panel).not.toBeNull();
    expect(panel?.getAttribute('role')).toBe('dialog');

    for (const tecla of ['1', 'Sumar', '2', 'Multiplicar', '3', 'Igual']) pulsar(raiz, tecla);
    fixture.detectChanges();

    expect(raiz.querySelector('.calc-res')?.textContent).toBe('7');
    expect(raiz.querySelector('.calc-expr')?.textContent).toBe('7');

    pulsar(raiz, 'Cerrar');
    fixture.detectChanges();
    expect(raiz.querySelector('#calculadora')).toBeNull();
    expect(raiz.querySelector('[aria-label="Abrir calculadora"]')).not.toBeNull();
  });

  it('copia el resultado y borra el último dígito', async () => {
    const escrito: string[] = [];
    Object.assign(navigator, {
      clipboard: { writeText: (texto: string) => (escrito.push(texto), Promise.resolve()) },
    });
    const fixture = await montar();
    const raiz = fixture.nativeElement as HTMLElement;

    pulsar(raiz, 'Abrir calculadora');
    fixture.detectChanges();
    for (const tecla of ['1', '2', 'Punto decimal', '5']) pulsar(raiz, tecla);
    fixture.detectChanges();
    expect(raiz.querySelector('.calc-res')?.textContent).toBe('12.5');

    const copiar = [...raiz.querySelectorAll('button')].find((item) =>
      item.textContent?.includes('Copiar resultado'),
    ) as HTMLButtonElement;
    copiar.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(escrito).toEqual(['12.5']);
    expect(raiz.textContent).toContain('Copiado');

    pulsar(raiz, 'Borrar último dígito');
    fixture.detectChanges();
    expect(raiz.querySelector('.calc-res')?.textContent).toBe('12');

    pulsar(raiz, 'Borrar todo');
    fixture.detectChanges();
    expect(raiz.querySelector('.calc-res')?.textContent).toBe('0');
    expect(raiz.querySelector('.calc-copiar')?.hasAttribute('disabled')).toBe(true);
  });
});
