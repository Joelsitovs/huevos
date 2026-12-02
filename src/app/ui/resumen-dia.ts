import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { estadoCuadre, type ResumenDia as Resumen } from '../core/calculos';
import {
  formatoConSigno,
  formatoNumero,
  formatoPorcentaje,
  textoCierreCamara,
  textoDescuadre,
  textoDiferenciaCamara,
  textoRecuento,
} from '../core/formato';
import { CAMPOS_CONTEO, type NaveConfig } from '../core/modelo';

@Component({
  selector: 'app-resumen-dia',
  templateUrl: './resumen-dia.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumenDiaVista {
  readonly resumen = input.required<Resumen>();
  readonly naves = input.required<NaveConfig[]>();
  readonly fechaTexto = input.required<string>();
  readonly horaCierre = input.required<string>();

  protected readonly campos = CAMPOS_CONTEO;
  protected readonly formatoNumero = formatoNumero;
  protected readonly formatoPorcentaje = formatoPorcentaje;
  protected readonly formatoConSigno = formatoConSigno;
  protected readonly textoDescuadre = textoDescuadre;
  protected readonly textoDiferenciaCamara = textoDiferenciaCamara;
  protected readonly textoRecuento = textoRecuento;
  protected readonly textoCierre = textoCierreCamara;
  protected readonly estadoCuadre = estadoCuadre;
}
