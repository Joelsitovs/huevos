import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { cruceCamara, filasCamara, totalCamara } from '../core/calculos';
import { ecuacionAjuste, formatoNumero, textoRecuento } from '../core/formato';
import {
  parseAjuste,
  parseConteo,
  type DiaProduccion,
  type Hora,
  type NaveConfig,
  type NaveId,
} from '../core/modelo';
import { bajarEnTabla } from './foco-tabla';
import { ValorInput } from './valor-input';

@Component({
  selector: 'app-camara-tabla',
  imports: [ValorInput],
  templateUrl: './camara-tabla.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CamaraTabla {
  readonly dia = input.required<DiaProduccion>();
  readonly naves = input.required<NaveConfig[]>();
  readonly fechaTexto = input.required<string>();
  readonly hora = input<Hora>('06:00');

  readonly cantidad = output<{ hora: Hora; naveId: NaveId; valor: number | null }>();
  readonly responsable = output<{ hora: Hora; naveId: NaveId; valor: string }>();
  readonly responsableCamara = output<{ hora: Hora; valor: string }>();
  readonly ajuste = output<number | null>();
  readonly recuento = output<{ hora: Hora; valor: number | null }>();
  readonly aplicar = output<{ hora: Hora; naveId: NaveId }>();
  readonly ajusteNave = output<{ hora: Hora; naveId: NaveId; valor: number | null }>();
  readonly quitarAjustes = output<Hora>();

  protected readonly formatoNumero = formatoNumero;
  protected readonly textoRecuento = textoRecuento;
  protected readonly ecuacionAjuste = ecuacionAjuste;
  protected readonly bajar = bajarEnTabla;
  protected readonly filas = computed(() => filasCamara(this.dia()));
  protected readonly fila = computed(
    () => this.filas().find((item) => item.hora === this.hora()) ?? this.filas()[0],
  );
  protected readonly total = computed(() => totalCamara(this.dia()));
  protected readonly cruce = computed(() => cruceCamara(this.dia(), this.hora()));

  protected alCantidad(hora: Hora, naveId: NaveId, raw: string): void {
    const valor = parseConteo(raw);
    if (valor === undefined) return;
    this.cantidad.emit({ hora, naveId, valor });
  }

  protected alResponsable(hora: Hora, naveId: NaveId, raw: string): void {
    this.responsable.emit({ hora, naveId, valor: raw });
  }

  protected alResponsableCamara(hora: Hora, raw: string): void {
    this.responsableCamara.emit({ hora, valor: raw });
  }

  protected alAjusteNave(hora: Hora, naveId: NaveId, raw: string): void {
    const valor = parseAjuste(raw);
    if (valor === undefined) return;
    this.ajusteNave.emit({ hora, naveId, valor });
  }

  protected alRecuento(hora: Hora, raw: string): void {
    const valor = parseConteo(raw);
    if (valor === undefined) return;
    this.recuento.emit({ hora, valor });
  }

  protected alAjuste(raw: string): void {
    const valor = parseAjuste(raw);
    if (valor === undefined) return;
    this.ajuste.emit(valor);
  }

  protected textoCantidad(valor: number | null): string {
    return valor == null ? '' : formatoNumero(valor);
  }

  protected nombreNave(id: string): string {
    return this.naves().find((nave) => nave.id === id)?.nombre ?? id;
  }
}
