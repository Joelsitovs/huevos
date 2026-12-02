import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { cruceCamara, filasCamara, totalCamara, type CruceNave, type FilaCamara } from '../core/calculos';
import { formatoConSigno, formatoNumero, textoCierreCamara, textoRecuento } from '../core/formato';
import {
  parseAjuste,
  parseConteo,
  type DiaProduccion,
  type Hora,
  type NaveConfig,
  type NaveId,
} from '../core/modelo';
import { LucideUndo2 } from '@lucide/angular';
import { bajarEnTabla } from './foco-tabla';
import { ResponsableCampo } from './responsable-campo';
import { ValorInput } from './valor-input';

@Component({
  selector: 'app-camara-tabla',
  imports: [ValorInput, ResponsableCampo, LucideUndo2],
  templateUrl: './camara-tabla.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CamaraTabla {
  readonly dia = input.required<DiaProduccion>();
  readonly naves = input.required<NaveConfig[]>();
  readonly fechaTexto = input.required<string>();
  readonly hora = input<Hora>('06:00');
  readonly bloqueada = input(false);

  readonly cantidad = output<{ hora: Hora; naveId: NaveId; valor: number | null }>();
  readonly responsable = output<{ hora: Hora; naveId: NaveId; valor: string }>();
  readonly responsableCamara = output<{ hora: Hora; valor: string }>();
  readonly ajuste = output<number | null>();
  readonly recuento = output<{ hora: Hora; valor: number | null }>();
  readonly stockAyer = output<number | null>();
  readonly aplicar = output<{ hora: Hora; naveId: NaveId }>();
  readonly ajusteNave = output<{ hora: Hora; naveId: NaveId; valor: number | null }>();
  readonly quitarAjustes = output<Hora>();

  protected readonly formatoNumero = formatoNumero;
  protected readonly formatoConSigno = formatoConSigno;
  protected readonly textoRecuento = textoRecuento;
  protected readonly textoCierre = textoCierreCamara;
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

  protected alStock(raw: string): void {
    const valor = parseConteo(raw);
    if (valor === undefined) return;
    this.stockAyer.emit(valor);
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

  /** Suma de los huevos buenos que entran en cámara en esa hora. */
  protected entradasHora(fila: FilaCamara): number | null {
    let suma = 0;
    let hay = false;
    for (const nave of this.naves()) {
      const cantidad = fila.naves[nave.id].cantidad;
      if (cantidad == null) continue;
      hay = true;
      suma += cantidad;
    }
    return hay ? suma : null;
  }

  protected estadoRecuento(diferencia: number | null): 'vacio' | 'ok' | 'sobra' | 'falta' {
    if (diferencia == null) return 'vacio';
    if (diferencia === 0) return 'ok';
    return diferencia > 0 ? 'sobra' : 'falta';
  }

  protected textoPastilla(diferencia: number | null): string {
    const estado = this.estadoRecuento(diferencia);
    if (estado === 'vacio') return 'Sin recuento';
    if (estado === 'ok') return 'Cuadra';
    if (estado === 'sobra') return 'Sobran';
    return 'Faltan';
  }

  protected textoDiferenciaCorta(diferencia: number | null): string {
    if (diferencia == null) return '—';
    if (diferencia === 0) return 'Cuadra';
    return formatoConSigno(diferencia);
  }

  protected naveAlerta(nave: CruceNave): boolean {
    return (
      (nave.diferencia != null && nave.diferencia !== 0) ||
      (nave.diferenciaHora != null && nave.diferenciaHora !== 0) ||
      (nave.descuadreInterno != null && nave.descuadreInterno !== 0)
    );
  }

  protected etiquetaNave(nave: CruceNave): string {
    if (nave.diferencia != null && nave.diferencia !== 0) return formatoConSigno(nave.diferencia);
    if (nave.diferenciaHora != null && nave.diferenciaHora !== 0) return formatoConSigno(nave.diferenciaHora);
    if (nave.descuadreInterno != null && nave.descuadreInterno !== 0) return 'Revisar';
    if (nave.diferencia == null) return 'Sin datos';
    return 'OK';
  }
}
