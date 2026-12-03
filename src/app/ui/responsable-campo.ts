import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';

import { LucideCheck, LucideHistory, LucideLock } from '@lucide/angular';
import {
  historialDesdeTexto,
  horaCorta,
  type AccionResponsable,
  type EntradaResponsable,
} from '../core/modelo';

/** Nombre de quien rellena una hora. Se escribe en local y solo se fija al confirmar. */
@Component({
  selector: 'app-responsable',
  imports: [LucideLock, LucideCheck, LucideHistory],
  templateUrl: './responsable-campo.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResponsableCampo {
  readonly valor = input('');
  readonly historial = input<EntradaResponsable[]>([]);
  readonly etiqueta = input('Responsable');
  /** Cambia al pasar de hora o de nave, para no arrastrar lo que aún no se ha fijado. */
  readonly clave = input('');
  readonly bloqueada = input(false);
  readonly fijado = output<string>();

  protected readonly borrador = signal('');
  protected readonly horaCorta = horaCorta;
  protected readonly entradas = computed(() => {
    const lista = this.historial();
    return lista.length ? lista : historialDesdeTexto(this.valor());
  });
  protected readonly primera = computed(() => this.entradas()[0] ?? null);
  protected readonly textoExtras = computed(() => {
    const extra = this.entradas().length - 1;
    if (extra <= 0) return '';
    return extra === 1 ? '+1 edición' : `+${extra} ediciones`;
  });
  private ultimaClave = '';

  constructor() {
    effect(() => {
      const clave = this.clave();
      if (clave === this.ultimaClave) return;
      this.ultimaClave = clave;
      this.borrador.set('');
    });
  }

  protected alEscribir(event: Event): void {
    this.borrador.set((event.target as HTMLInputElement).value);
  }

  protected etiquetaAccion(accion: AccionResponsable): string {
    if (accion === 'desbloqueo') return 'desbloqueó';
    if (accion === 'edicion') return 'editó';
    return 'registro';
  }

  protected confirmar(event?: Event): void {
    event?.preventDefault();
    const texto = this.borrador().trim().slice(0, 40);
    if (!texto || this.valor().trim()) return;
    this.fijado.emit(texto);
  }
}
