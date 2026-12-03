import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { MoedaInput } from './moeda-input';

@Component({
  imports: [FormsModule, MoedaInput],
  template: '<input name="d" moedaInput [(ngModel)]="valor" />',
})
class Host {
  valor: number | null = 12.5;
}

describe('MoedaInput', () => {
  it('formata em R$ e atualiza o modelo em reais', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.value.replace(/\s/g, ' ')).toBe('R$ 12,50');

    input.value = '1234';
    input.dispatchEvent(new Event('input'));
    expect(input.value.replace(/\s/g, ' ')).toBe('R$ 12,34');
    expect(fixture.componentInstance.valor).toBe(12.34);

    input.value = '';
    input.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.valor).toBe(0);
  });
});
