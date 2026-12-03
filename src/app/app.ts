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

import { agruparPorHora, anomaliasDelDia } from './core/anomalias';
import { resumenDia } from './core/calculos';
import { construirCsvNave, nombreCsvNave } from './core/csv';
import {
  fechaLarga,
  HORAS,
  CAMPOS_ENTRADA,
  ETIQUETA_ESTACION,
  calcularConteo,
  NAVE_IDS,
  esHora,
  horaBloqueada,
  type Hora,
  type NaveId,
} from './core/modelo';
import { ProduccionService } from './core/produccion.service';
import {
  LucideCamera,
  LucideChevronDown,
  LucideChevronLeft,
  LucideChevronRight,
  LucideDownload,
  LucideLock,
  LucideLockOpen,
  LucidePrinter,
  LucideTriangleAlert,
  LucideWrench,
} from '@lucide/angular';
import { CalculadoraFlotante } from './ui/calculadora';
import { TemporizadorGadget } from './ui/temporizador';
import { CamaraTabla } from './ui/camara-tabla';
import { ComoSeCalcula } from './ui/como-se-calcula';
import { NaveTabla } from './ui/nave-tabla';
import { ResumenDiaVista } from './ui/resumen-dia';

type Vista = NaveId | 'camara' | 'resumen';

@Component({
  selector: 'app-root',
  imports: [
    NaveTabla,
    CamaraTabla,
    ResumenDiaVista,
    ComoSeCalcula,
    CalculadoraFlotante,
    TemporizadorGadget,
    LucideChevronDown,
    LucideChevronLeft,
    LucideChevronRight,
    LucideLock,
    LucideLockOpen,
    LucideDownload,
    LucidePrinter,
    LucideTriangleAlert,
    LucideWrench,
    LucideCamera,
  ],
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
  protected readonly avisos = computed(() =>
    anomaliasDelDia(this.svc.dia(), this.svc.naves()).filter((aviso) => !aviso.confirmada),
  );
  protected readonly gruposAviso = computed(() => agruparPorHora(this.avisos()));
  protected readonly horasAlerta = computed(() => new Set(this.avisos().map((aviso) => aviso.hora)));
  protected readonly navesAlerta = computed(() => new Set(this.avisos().map((aviso) => aviso.id)));
  protected readonly resumen = computed(() => resumenDia(this.svc.dia()));
  protected readonly pidiendoClave = signal<string | null>(null);
  protected readonly nombreDesbloqueo = signal('');
  protected readonly claveDesbloqueo = signal<string | null>(null);
  private readonly cierreSelect = viewChild<ElementRef<HTMLSelectElement>>('cierre');

  constructor() {
    // El <select> se queda en la primera opción si el valor se aplica antes que las opciones.
    afterRenderEffect({
      write: () => {
        const cierre = this.cierreSelect()?.nativeElement;
        if (cierre) cierre.value = this.svc.dia().horaCierre;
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

  protected redondeo(valor: number): number {
    return Math.round(valor);
  }

  protected avisoDe(id: NaveId) {
    return this.avisos().find((aviso) => aviso.id === id && aviso.hora === this.hora()) ?? null;
  }

  protected irAnomalia(id: NaveId, hora: Hora): void {
    this.vista.set(id);
    this.hora.set(hora);
  }

  protected naveAbierta(): NaveId | null {
    const vista = this.vista();
    return vista === 'camara' || vista === 'resumen' ? null : vista;
  }

  protected ponerLote(event: Event): void {
    this.svc.setLote((event.target as HTMLInputElement).value);
  }

  protected ponerPeriodo(event: Event): void {
    this.svc.setPeriodo((event.target as HTMLInputElement).value);
  }

  protected exportarNave(): void {
    const id = this.naveAbierta();
    const nave = this.svc.naves().find((item) => item.id === id);
    if (!nave) return;
    this.descargarCsv(construirCsvNave(this.svc.dia(), nave), nombreCsvNave(this.svc.fecha(), nave.nombre));
  }

  protected exportarNaves(): void {
    for (const nave of this.svc.naves()) {
      this.descargarCsv(construirCsvNave(this.svc.dia(), nave), nombreCsvNave(this.svc.fecha(), nave.nombre));
    }
  }

  private descargarCsv(csv: string, nombre: string): void {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    enlace.click();
    URL.revokeObjectURL(url);
  }

  protected imprimir(): void {
    this.svc.flush();
    window.print();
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

  protected claveVista(): string {
    return `${this.svc.fecha()}|${this.hora()}|${this.vista()}`;
  }

  protected horaPasada(): boolean {
    return this.vista() !== 'resumen' && horaBloqueada(this.svc.fecha(), this.hora());
  }

  protected horaDesbloqueada(): boolean {
    return this.claveDesbloqueo() === this.claveVista();
  }

  protected horaEstaBloqueada(): boolean {
    return this.horaPasada() && !this.horaDesbloqueada();
  }

  protected pidiendoDesbloqueo(): boolean {
    return this.pidiendoClave() === this.claveVista();
  }

  protected pedirDesbloqueo(): void {
    this.nombreDesbloqueo.set(this.svc.nombre());
    this.pidiendoClave.set(this.claveVista());
  }

  protected cancelarDesbloqueo(): void {
    this.pidiendoClave.set(null);
  }

  protected escribirDesbloqueo(event: Event): void {
    this.nombreDesbloqueo.set((event.target as HTMLInputElement).value);
  }

  protected confirmarDesbloqueo(event: Event): void {
    event.preventDefault();
    const nombre = this.nombreDesbloqueo().trim().slice(0, 40);
    if (!nombre) return;
    const vista = this.vista();
    if (vista === 'camara') this.svc.anotarDesbloqueoCamara(this.hora(), nombre);
    else if (vista !== 'resumen') this.svc.anotarDesbloqueoNave(vista, this.hora(), nombre);
    this.claveDesbloqueo.set(this.claveVista());
    this.pidiendoClave.set(null);
  }

  protected bloquearDeNuevo(): void {
    this.claveDesbloqueo.set(null);
    this.pidiendoClave.set(null);
  }
}

function horaSugerida(): Hora {
  const marca = `${String(new Date().getHours()).padStart(2, '0')}:00`;
  if (esHora(marca)) return marca;
  return new Date().getHours() < 5 ? '05:00' : '19:00';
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
