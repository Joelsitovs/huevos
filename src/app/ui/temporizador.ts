import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { LucideBellRing, LucideRotateCcw, LucideTimer, LucideX } from '@lucide/angular';

import { ProduccionService } from '../core/produccion.service';
import { avisarFin } from '../core/temporizador';
import { TemporizadorService } from '../core/temporizador.service';

@Component({
  selector: 'app-temporizador',
  imports: [LucideTimer, LucideX, LucideRotateCcw, LucideBellRing],
  templateUrl: './temporizador.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemporizadorGadget {
  protected readonly svc = inject(ProduccionService);
  protected readonly tempo = inject(TemporizadorService);
  private readonly avisado = signal('');

  constructor() {
    inject(DestroyRef).onDestroy(() => document.body.classList.remove('timer-activo'));
    effect(() => {
      document.body.classList.toggle('timer-activo', this.tempo.vista().fase !== 'reposo');
    });
    effect(() => {
      const fase = this.tempo.vista().fase;
      if (fase !== 'aviso') {
        this.avisado.set('');
        return;
      }
      if (this.avisado() === 'sonado') return;
      this.avisado.set('sonado');
      avisarFin();
    });
  }

  protected poner(): void {
    this.tempo.iniciar(this.svc.nombre());
  }

  protected reiniciar(): void {
    this.tempo.reiniciar(this.svc.nombre());
  }

  protected quitar(): void {
    this.tempo.desactivar();
  }
}
