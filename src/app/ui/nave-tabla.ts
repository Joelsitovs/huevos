import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

import { textoAnomalia, type Anomalia } from '../core/anomalias';
import { estadoCuadre, sumarHoras, vistaNave, type SumasConteo } from '../core/calculos';
import { formatoNumero, formatoPorcentaje, textoDescuadre } from '../core/formato';
import { LucideTriangleAlert } from '@lucide/angular';
import {
  CAMPOS_CONTEO,
  HORA_FIN,
  parseConteo,
  type CampoConteo,
  type ConteoHora,
  type EntradaResponsable,
  type Hora,
  type NaveId,
} from '../core/modelo';
import { bajarEnTabla } from './foco-tabla';
import { ResponsableCampo } from './responsable-campo';
import { ValorInput } from './valor-input';

export interface CambioConteo {
  hora: Hora;
  campo: CampoConteo;
  valor: number | null;
}

@Component({
  selector: 'app-nave-tabla',
  imports: [ValorInput, ResponsableCampo, LucideTriangleAlert],
  templateUrl: './nave-tabla.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NaveTabla {
  readonly naveId = input.required<NaveId>();
  readonly nombre = input.required<string>();
  readonly fechaTexto = input.required<string>();
  readonly horaCierre = input.required<Hora>();
  readonly hora = input<Hora>('06:00');
  readonly horas = input.required<Record<Hora, ConteoHora>>();
  readonly responsable = input('');
  readonly historial = input<EntradaResponsable[]>([]);
  readonly bloqueada = input(false);
  readonly anomalia = input<Anomalia | null>(null);
  readonly cambio = output<CambioConteo>();
  readonly fijarResponsable = output<string>();
  readonly confirmar = output<number>();

  protected readonly campos = CAMPOS_CONTEO;
  protected readonly horaFin = HORA_FIN;
  protected readonly formatoNumero = formatoNumero;
  protected readonly formatoPorcentaje = formatoPorcentaje;
  protected readonly textoDescuadre = textoDescuadre;
  protected readonly estadoCuadre = estadoCuadre;
  protected readonly bajar = bajarEnTabla;
  protected readonly textoAnomalia = textoAnomalia;
  protected readonly alcance = signal<'hora' | 'dia'>('hora');
  protected readonly vista = computed(() => vistaNave(this.horas(), this.horaCierre()));
  protected readonly hastaSeleccion = computed(() => sumarHoras(this.horas(), this.hora()));
  protected readonly sumas = computed(() =>
    this.alcance() === 'hora' ? this.hastaSeleccion() : this.vista().dia,
  );
  protected readonly categorias: Array<{ clave: CampoConteo; etiqueta: string; porcentaje: boolean }> = [
    { clave: 'buenos', etiqueta: 'Buenos', porcentaje: true },
    { clave: 'suelo', etiqueta: 'Suelo', porcentaje: true },
    { clave: 'rotos', etiqueta: 'Rotos', porcentaje: true },
    { clave: 'sucios', etiqueta: 'Sucios', porcentaje: true },
    { clave: 'chicos', etiqueta: 'Chicos', porcentaje: true },
    { clave: 'grandes', etiqueta: 'Grandes', porcentaje: true },
    { clave: 'deformados', etiqueta: 'Deformados', porcentaje: true },
    { clave: 'totales', etiqueta: 'Totales', porcentaje: false },
  ];
  protected readonly fila = computed(
    () => this.vista().filas.find((item) => item.hora === this.hora()) ?? this.vista().filas[0],
  );

  protected esCalculado(clave: CampoConteo): boolean {
    return clave === 'totales' || clave === 'buenos';
  }

  protected alCambiar(hora: Hora, campo: CampoConteo, raw: string): void {
    const valor = parseConteo(raw);
    if (valor === undefined) return;
    this.cambio.emit({ hora, campo, valor });
  }

  protected textoCelda(valor: number | null): string {
    return valor == null ? '' : formatoNumero(valor);
  }

  protected anchoBarra(parte: number, total: number): number {
    if (total <= 0 || parte <= 0) return 0;
    return Math.min(100, (parte / total) * 100);
  }

  protected estadoBuenos(sumas: SumasConteo): 'vacio' | 'ok' | 'falta' {
    if (sumas.totales <= 0) return 'vacio';
    return sumas.buenos < 0 ? 'falta' : 'ok';
  }
}
