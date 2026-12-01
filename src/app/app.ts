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
import {
  fechaLarga,
  HORAS,
  CAMPOS_ENTRADA,
  ETIQUETA_ESTACION,
  calcularConteo,
  NAVE_IDS,
  esHora,
  type Hora,
  type NaveId,
} from './core/modelo';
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
  protected readonly hora = signal<Hora>(horaSugerida());
  protected readonly fechaTexto = computed(() => fechaLarga(this.svc.fecha()));
  protected readonly horasConDatos = computed(() => horasMarcadas(this.vista(), this.svc.dia()));
  protected readonly resumen = computed(() => resumenDia(this.svc.dia()));
  private readonly cierreSelect = viewChild<ElementRef<HTMLSelectElement>>('cierre');
  private readonly horaSelect = viewChild<ElementRef<HTMLSelectElement>>('horaSelect');

  constructor() {
    // El <select> se queda en la primera opción si el valor se aplica antes que las opciones.
    afterRenderEffect({
      write: () => {
        const cierre = this.cierreSelect()?.nativeElement;
        if (cierre) cierre.value = this.svc.dia().horaCierre;
        const hora = this.horaSelect()?.nativeElement;
        if (hora) hora.value = this.hora();
      },
    });
  }

  protected entrar(event: Event): void {
    event.preventDefault();
    const datos = new FormData(event.target as HTMLFormElement);
    this.svc.fijarNombre(String(datos.get('nombre') ?? ''));
  }

  protected cambiarNombre(): void {
    this.svc.olvidarNombre();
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

  protected fijarHora(event: Event): void {
    const valor = (event.target as HTMLSelectElement).value;
    if (esHora(valor)) this.hora.set(valor);
  }

  protected moverHora(delta: number): void {
    const indice = HORAS.indexOf(this.hora());
    const siguiente = HORAS[indice + delta];
    if (siguiente) this.hora.set(siguiente);
  }

  protected esPrimera(): boolean {
    return this.hora() === HORAS[0];
  }

  protected esUltima(): boolean {
    return this.hora() === HORAS[HORAS.length - 1];
  }
}

function horaSugerida(): Hora {
  const marca = `${String(new Date().getHours()).padStart(2, '0')}:00`;
  if (esHora(marca)) return marca;
  return new Date().getHours() < 6 ? '06:00' : '19:00';
}

function horasMarcadas(vista: Vista, dia: ReturnType<ProduccionService['dia']>): ReadonlySet<Hora> {
  const marcas = new Set<Hora>();
  if (vista === 'camara') {
    for (const hora of HORAS) {
      const fila = dia.camara.horas[hora];
      const hayNave = NAVE_IDS.some(
        (id) =>
          calcularConteo(dia.naves[id].horas[hora]).buenos != null ||
          fila.naves[id].responsable.trim() !== '',
      );
      if (hayNave || fila.responsableCamara.trim() !== '') marcas.add(hora);
    }
    return marcas;
  }
  if (vista === 'resumen') return marcas;
  const horas = dia.naves[vista].horas;
  for (const hora of HORAS) {
    if (CAMPOS_ENTRADA.some((campo) => horas[hora][campo] != null)) marcas.add(hora);
  }
  return marcas;
}
