import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  signal,
  viewChild,
} from '@angular/core';
import { LucideCalculator, LucideCopy, LucideDelete, LucideX } from '@lucide/angular';

import {
  borrarUltimo,
  evaluar,
  formatearNumero,
  pulsarDigito,
  textoParaCopiar,
  pulsarOperador,
  pulsarPunto,
  esOperador,
  textoExpresion,
  type Operador,
} from './calculadora-logica';

@Component({
  selector: 'app-calculadora',
  imports: [LucideCalculator, LucideX, LucideDelete, LucideCopy],
  templateUrl: './calculadora.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalculadoraFlotante {
  protected readonly abierta = signal(false);
  protected readonly tokens = signal<string[]>([]);
  protected readonly aviso = signal('');
  private fresco = false;
  private enfocarPanel = false;
  private enfocarFab = false;
  private copiaTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly fab = viewChild<ElementRef<HTMLButtonElement>>('fab');

  protected readonly expresionVisible = computed(() => textoExpresion(this.tokens()));
  protected readonly resultado = computed(() => evaluar(this.tokens()));
  protected readonly error = computed(() => {
    const lista = this.tokens();
    if (!lista.length) return false;
    const completa = !esOperador(lista.at(-1)!);
    return completa && this.resultado() == null;
  });
  protected readonly lineaResultado = computed(() => {
    if (this.error()) return 'No se puede';
    const valor = this.resultado();
    return valor == null ? '0' : formatearNumero(valor);
  });
  protected readonly textoCopiable = computed(() => {
    const valor = this.resultado();
    return valor == null ? '' : textoParaCopiar(valor);
  });

  constructor() {
    afterRenderEffect(() => {
      const abierta = this.abierta();
      if (abierta && this.enfocarPanel) {
        const panel = this.panel()?.nativeElement;
        if (!panel) return;
        this.enfocarPanel = false;
        panel.focus();
      } else if (!abierta && this.enfocarFab) {
        const fab = this.fab()?.nativeElement;
        if (!fab) return;
        this.enfocarFab = false;
        fab.focus();
      }
    });
  }

  ngOnDestroy(): void {
    if (this.copiaTimer) clearTimeout(this.copiaTimer);
  }

  protected alternar(): void {
    if (this.abierta()) this.cerrar();
    else this.abrir();
  }

  protected abrir(): void {
    this.enfocarPanel = true;
    this.abierta.set(true);
  }

  protected cerrar(): void {
    this.enfocarFab = true;
    this.abierta.set(false);
    this.aviso.set('');
  }

  protected digito(digito: string): void {
    this.tokens.update((lista) => pulsarDigito(lista, digito, this.fresco));
    this.fresco = false;
    this.aviso.set('');
  }

  protected punto(): void {
    this.tokens.update((lista) => pulsarPunto(lista, this.fresco));
    this.fresco = false;
    this.aviso.set('');
  }

  protected operador(operador: Operador): void {
    if (this.fresco) {
      const valor = this.resultado();
      if (valor == null) return;
      this.tokens.set(pulsarOperador([formatearNumero(valor)], operador));
    } else {
      this.tokens.update((lista) => pulsarOperador(lista, operador));
    }
    this.fresco = false;
    this.aviso.set('');
  }

  protected igual(): void {
    const valor = evaluar(this.tokens());
    if (valor == null) return;
    this.tokens.set([formatearNumero(valor)]);
    this.fresco = true;
    this.aviso.set('');
  }

  protected limpiar(): void {
    this.tokens.set([]);
    this.fresco = false;
    this.aviso.set('');
  }

  protected borrar(): void {
    if (this.fresco) this.fresco = false;
    this.tokens.update((lista) => borrarUltimo(lista));
    this.aviso.set('');
  }

  protected async copiar(): Promise<void> {
    const texto = this.textoCopiable();
    if (!texto) return;
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(texto);
      else throw new Error('sin portapapeles');
    } catch {
      const area = document.createElement('textarea');
      area.value = texto;
      area.setAttribute('readonly', '');
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    this.aviso.set('Copiado');
    if (this.copiaTimer) clearTimeout(this.copiaTimer);
    this.copiaTimer = setTimeout(() => this.aviso.set(''), 1600);
  }

  protected tecla(event: KeyboardEvent): void {
    if (event.target !== this.panel()?.nativeElement && event.key === 'Enter') return;
    const mapa: Record<string, Operador | undefined> = {
      '+': '+',
      '-': '−',
      '−': '−',
      '*': '×',
      '×': '×',
      '/': '÷',
      '÷': '÷',
    };
    if (event.key === 'Escape') {
      event.preventDefault();
      this.cerrar();
    } else if (event.key === 'Enter' || event.key === '=') {
      event.preventDefault();
      this.igual();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      this.borrar();
    } else if (/^[0-9]$/.test(event.key)) {
      event.preventDefault();
      this.digito(event.key);
    } else if (event.key === '.' || event.key === ',') {
      event.preventDefault();
      this.punto();
    } else if (mapa[event.key]) {
      event.preventDefault();
      this.operador(mapa[event.key]!);
    }
  }
}
