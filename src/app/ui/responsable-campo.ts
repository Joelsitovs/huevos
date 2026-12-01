import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';

import { LucideCheck, LucideLock } from '@lucide/angular';

/** Nombre de quien rellena una hora. Se escribe en local y solo se fija al confirmar. */
@Component({
  selector: 'app-responsable',
  imports: [LucideLock, LucideCheck],
  templateUrl: './responsable-campo.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResponsableCampo {
  readonly valor = input('');
  readonly etiqueta = input('Responsable');
  /** Cambia al pasar de hora o de nave, para no arrastrar lo que aún no se ha fijado. */
  readonly clave = input('');
  readonly bloqueada = input(false);
  readonly fijado = output<string>();

  protected readonly borrador = signal('');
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

  protected confirmar(event?: Event): void {
    event?.preventDefault();
    const texto = this.borrador().trim().slice(0, 40);
    if (!texto || this.valor().trim()) return;
    this.fijado.emit(texto);
  }
}
