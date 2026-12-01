import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { resumenDia } from './core/calculos';
import { construirCsv, nombreCsv } from './core/csv';
import { fechaLarga, HORAS, ETIQUETA_ESTACION, type NaveId } from './core/modelo';
import { ProduccionService } from './core/produccion.service';
import { CamaraTabla } from './ui/camara-tabla';
import { ComoSeCalcula } from './ui/como-se-calcula';
import { NaveTabla } from './ui/nave-tabla';
import { ResumenDiaVista } from './ui/resumen-dia';

type Vista = NaveId | 'camara' | 'resumen';

@Component({
  selector: 'app-root',
  imports: [NaveTabla, CamaraTabla, ResumenDiaVista, ComoSeCalcula],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly svc = inject(ProduccionService);
  protected readonly horas = HORAS;
  protected readonly etiquetaEstacion = ETIQUETA_ESTACION;
  protected readonly vista = signal<Vista>('nave1');
  protected readonly fechaTexto = computed(() => fechaLarga(this.svc.fecha()));
  protected readonly resumen = computed(() => resumenDia(this.svc.dia()));
  private readonly cierreSelect = viewChild<ElementRef<HTMLSelectElement>>('cierre');

  constructor() {
    // El <select> se queda en la primera hora si el valor se aplica antes que las opciones.
    afterRenderEffect({
      write: () => {
        const select = this.cierreSelect()?.nativeElement;
        if (select) select.value = this.svc.dia().horaCierre;
      },
    });
  }

  protected cambiarFecha(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;
    this.svc.setFecha(valor);
  }

  protected cambiarCierre(event: Event): void {
    this.svc.setHoraCierre((event.target as HTMLSelectElement).value);
  }

  protected renombrar(id: NaveId, event: Event): void {
    const input = event.target as HTMLInputElement;
    const nombre = input.value;
    this.svc.renombrarNave(id, nombre);
    input.value = this.svc.naves().find((nave) => nave.id === id)?.nombre ?? '';
  }

  protected exportar(): void {
    const csv = construirCsv(this.svc.dia(), this.svc.naves());
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombreCsv(this.svc.fecha());
    enlace.click();
    URL.revokeObjectURL(url);
  }

  protected imprimir(): void {
    this.svc.flush();
    window.print();
  }
}
