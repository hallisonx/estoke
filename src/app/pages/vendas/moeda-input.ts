import { Directive, ElementRef, forwardRef, HostListener, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

const formatador = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Campo monetário em R$ que preenche da direita para a esquerda, em centavos. */
@Directive({
  selector: 'input[moedaInput]',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => MoedaInput), multi: true },
  ],
})
export class MoedaInput implements ControlValueAccessor {
  private readonly elemento = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private aoAlterar: (valor: number) => void = () => undefined;
  private aoTocar: () => void = () => undefined;

  writeValue(valor: number | null): void {
    this.elemento.nativeElement.value = formatador.format(Number.isFinite(valor) ? valor! : 0);
  }

  registerOnChange(fn: (valor: number) => void): void {
    this.aoAlterar = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.aoTocar = fn;
  }

  setDisabledState(desabilitado: boolean): void {
    this.elemento.nativeElement.disabled = desabilitado;
  }

  @HostListener('input')
  aoDigitar(): void {
    const campo = this.elemento.nativeElement;
    const digitos = campo.value.replace(/\D/g, '').slice(0, 12);
    const valor = Number(digitos || 0) / 100;
    campo.value = formatador.format(valor);
    this.aoAlterar(valor);
  }

  @HostListener('blur')
  aoSair(): void {
    this.aoTocar();
  }
}
