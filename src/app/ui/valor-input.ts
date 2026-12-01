import { Directive, ElementRef, HostListener, effect, inject, input, output } from '@angular/core';

/** Mantiene el cursor mientras se escribe y vuelve al valor del modelo al salir. */
@Directive({
  selector: 'input[appValor]',
})
export class ValorInput {
  readonly appValor = input<string | number | null>(null);
  readonly appSeleccionar = input(false);
  readonly appValorChange = output<string>();

  private readonly el = inject(ElementRef<HTMLInputElement>);
  private enfocado = false;

  constructor() {
    effect(() => {
      const texto = this.texto();
      if (this.enfocado) return;
      const input = this.el.nativeElement;
      if (input.value !== texto) input.value = texto;
    });
  }

  @HostListener('focus')
  onFocus(): void {
    this.enfocado = true;
    if (this.appSeleccionar()) this.el.nativeElement.select();
  }

  @HostListener('input')
  onInput(): void {
    this.appValorChange.emit(this.el.nativeElement.value);
  }

  @HostListener('blur')
  onBlur(): void {
    this.enfocado = false;
    this.appValorChange.emit(this.el.nativeElement.value);
    queueMicrotask(() => this.escribir());
  }

  private texto(): string {
    const valor = this.appValor();
    return valor == null ? '' : String(valor);
  }

  private escribir(): void {
    const texto = this.texto();
    if (this.el.nativeElement.value !== texto) this.el.nativeElement.value = texto;
  }
}
