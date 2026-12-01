import { TestBed } from '@angular/core/testing';

import { conteoVacio, diaVacio, type NaveConfig, type NaveId } from '../core/modelo';
import { CamaraTabla } from './camara-tabla';

const NAVES: NaveConfig[] = [
  { id: 'nave1', nombre: 'Nave 1' },
  { id: 'nave2', nombre: 'Nave 2' },
  { id: 'nave3', nombre: 'Nave 3' },
  { id: 'nave5', nombre: 'Nave 5' },
];

function diaBase(recuento: number | null) {
  const dia = diaVacio('2026-12-01');
  for (const id of ['nave1', 'nave2', 'nave3', 'nave5'] as NaveId[]) {
    dia.naves[id].horas['06:00'] = { ...conteoVacio(), anadidos: 100 };
  }
  dia.camara.horas['06:00'].recuentoReal = recuento;
  return dia;
}

describe('CamaraTabla recuento', () => {
  async function montar(dia = diaBase(null)) {
    await TestBed.configureTestingModule({ imports: [CamaraTabla] }).compileComponents();
    const fixture = TestBed.createComponent(CamaraTabla);
    fixture.componentRef.setInput('dia', dia);
    fixture.componentRef.setInput('naves', NAVES);
    fixture.componentRef.setInput('fechaTexto', '1 de diciembre de 2026');
    fixture.componentRef.setInput('hora', '06:00');
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  it('resume el acumulado de cámara y lo que entra en esa hora', async () => {
    const fixture = await montar();
    const cifras = [...fixture.nativeElement.querySelectorAll('.camara-resumen .kpi strong')].map((nodo) =>
      (nodo as HTMLElement).textContent?.trim(),
    );

    expect(cifras).toEqual(['400', '400']);
    expect(fixture.nativeElement.querySelectorAll('.nave-camara')).toHaveLength(4);
    expect(fixture.nativeElement.textContent).toContain('Total de cámara');
  });

  it('muestra los tres indicadores y la pastilla gris si aún no hay recuento', async () => {
    const fixture = await montar();
    const texto = fixture.nativeElement.textContent as string;
    const pastilla = fixture.nativeElement.querySelector('.pastilla') as HTMLElement;

    expect(texto).toContain('Recuento de cámara');
    expect(texto).toContain('Esperado hoy');
    expect(texto).toContain('Físico');
    expect(texto).toContain('Huevos de ayer en cámara');
    expect(texto).toContain('Diferencia');
    expect(pastilla.textContent?.trim()).toBe('Sin recuento');
    expect(pastilla.dataset['estado']).toBe('vacio');
    expect(texto).not.toContain('Ajustar');
    expect(fixture.nativeElement.querySelectorAll('details[open]')).toHaveLength(0);
  });

  it('ofrece el ajuste en cada nave cuando el recuento no cuadra', async () => {
    const fixture = await montar(diaBase(405));
    const pastilla = fixture.nativeElement.querySelector('.pastilla') as HTMLElement;
    const botones = [...fixture.nativeElement.querySelectorAll('.btn-ajustar')] as HTMLButtonElement[];

    expect(pastilla.textContent?.trim()).toBe('Sobran');
    expect(pastilla.dataset['estado']).toBe('sobra');
    expect(botones).toHaveLength(4);
    expect(botones[0]?.textContent?.trim()).toBe('Ajustar +5');
    expect(botones[0]?.getAttribute('aria-label')).toBe('Ajustar +5 en Nave 1');
    expect(fixture.nativeElement.querySelectorAll('.tarjeta-cruce')).toHaveLength(4);
  });

  it('marca cuadra y deja el detalle de cada nave cerrado', async () => {
    const fixture = await montar(diaBase(400));
    const pastilla = fixture.nativeElement.querySelector('.pastilla') as HTMLElement;

    expect(pastilla.textContent?.trim()).toBe('Cuadra');
    expect(pastilla.dataset['estado']).toBe('ok');
    expect(fixture.nativeElement.querySelector('.btn-ajustar')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('details[open]')).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toContain('Ajuste manual');
  });

  it('enseña el desfase de la hora en la tarjeta cuando no cuadra', async () => {
    const dia = diaBase(null);
    dia.naves.nave1.horas['06:00'] = { ...conteoVacio(), suelo: 10, rotos: 20 };
    const fixture = await montar(dia);
    const nave1 = fixture.nativeElement.querySelector('.tarjeta-cruce') as HTMLElement;

    expect(nave1.classList.contains('alerta')).toBe(true);
    expect(nave1.textContent).toContain('Esta hora +10');
    expect(nave1.textContent).toContain('+10');
  });

  it('acepta un físico y el stock de ayer pegados con separadores de miles', async () => {
    const fixture = await montar();
    const fisicos: Array<number | null> = [];
    const ayer: Array<number | null> = [];
    fixture.componentInstance.recuento.subscribe((evento) => fisicos.push(evento.valor));
    fixture.componentInstance.stockAyer.subscribe((valor) => ayer.push(valor));

    const fisico = fixture.nativeElement.querySelector(
      '[aria-label="Recuento de cámara 06:00"]',
    ) as HTMLInputElement;
    const stock = fixture.nativeElement.querySelector(
      '[aria-label="Huevos de ayer en cámara"]',
    ) as HTMLInputElement;

    expect(fisico.type).toBe('text');
    expect(fisico.inputMode).toBe('numeric');
    expect(stock.type).toBe('text');
    expect(stock.inputMode).toBe('numeric');

    fisico.value = '12.368';
    fisico.dispatchEvent(new Event('input'));
    stock.value = '12 368';
    stock.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fisicos).toEqual([12368]);
    expect(ayer).toEqual([12368]);
  });
});
