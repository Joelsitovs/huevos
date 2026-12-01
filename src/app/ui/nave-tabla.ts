import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { estadoCuadre, vistaNave } from '../core/calculos';
import { formatoNumero, formatoPorcentaje, textoDescuadre } from '../core/formato';
import {
  CAMPOS_CONTEO,
  HORA_FIN,
  parseConteo,
  type CampoConteo,
  type ConteoHora,
  type Hora,
  type NaveId,
} from '../core/modelo';
import { bajarEnTabla } from './foco-tabla';
import { ValorInput } from './valor-input';

export interface CambioConteo {
  hora: Hora;
  campo: CampoConteo;
  valor: number | null;
}

@Component({
  selector: 'app-nave-tabla',
  imports: [ValorInput],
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
  readonly cambio = output<CambioConteo>();

  protected readonly campos = CAMPOS_CONTEO;
  protected readonly horaFin = HORA_FIN;
  protected readonly formatoNumero = formatoNumero;
  protected readonly formatoPorcentaje = formatoPorcentaje;
  protected readonly textoDescuadre = textoDescuadre;
  protected readonly estadoCuadre = estadoCuadre;
  protected readonly bajar = bajarEnTabla;
  protected readonly vista = computed(() => vistaNave(this.horas(), this.horaCierre()));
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
}
