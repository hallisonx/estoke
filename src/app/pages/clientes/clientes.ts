import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, DestroyRef, ElementRef, EventEmitter, inject, Input, OnInit, Output, signal, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ClienteService } from '../../services/cliente.service';
import { Cliente, NovoCliente } from '../../models/cliente.model';

@Component({
  imports: [CommonModule, FormsModule],
  selector: 'app-clientes',
  styleUrl: './clientes.css',
  templateUrl: './clientes.html',
})
export class Clientes implements OnInit {
  @Input() modoModal = false;
  @Output() readonly clienteCadastrado = new EventEmitter<Cliente | null>();
  @Output() readonly cancelado = new EventEmitter<void>();
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly clientes = signal<Cliente[]>([]);
  readonly carregandoLista = signal(false);
  readonly salvando = signal(false);
  readonly excluindo = signal(false);
  readonly editandoId = signal<number | null>(null);
  readonly clienteParaExcluir = signal<Cliente | null>(null);
  readonly mensagemErro = signal('');
  readonly mensagemSucesso = signal('');
  readonly detalheIndisponivel = signal(this.rota.snapshot.paramMap.has('id'));
  formulario: NovoCliente = this.novoFormulario();
  private listaCarregada = false;

  @ViewChild('formularioCliente')
  private formularioElement?: ElementRef<HTMLFormElement>;

  constructor(private readonly clienteService: ClienteService) {}

  ngOnInit(): void {
    if (this.modoModal) {
      this.detalheIndisponivel.set(false);
      return;
    }
    this.rota.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((parametros) => {
      const id = parametros.get('id');
      if (id === null) {
        this.detalheIndisponivel.set(false);
        return;
      }
      this.detalheIndisponivel.set(true);
      if (this.listaCarregada && !this.carregandoLista()) {
        this.abrirCliente(id);
      }
    });
    void this.carregarClientes();
  }

  async carregarClientes(): Promise<void> {
    this.carregandoLista.set(true);
    this.mensagemErro.set('');

    try {
      this.clientes.set(await firstValueFrom(this.clienteService.listar()));
      this.listaCarregada = true;
      const id = this.rota.snapshot.paramMap.get('id');
      if (id !== null && this.detalheIndisponivel()) {
        this.abrirCliente(id);
      }
    } catch (error: unknown) {
      this.mensagemErro.set(this.mensagemDaFalha(error, 'Não foi possível consultar os clientes.'));
    } finally {
      this.carregandoLista.set(false);
    }
  }

  async salvar(): Promise<void> {
    if (this.salvando()) return;
    this.mensagemErro.set('');
    this.mensagemSucesso.set('');

    const cpf = this.digitos(this.formulario.cpf);
    if (cpf.length !== 11) {
      this.mensagemErro.set('O CPF deve conter 11 números.');
      return;
    }

    const telefone = this.digitos(this.formulario.telefone);
    if (telefone.length > 0 && telefone.length !== 11) {
      this.mensagemErro.set('O telefone deve conter 11 números.');
      return;
    }

    const email = this.formulario.email.trim();
    if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email))) {
      this.mensagemErro.set('Informe um e-mail válido.');
      return;
    }

    const editandoId = this.editandoId();
    const cliente = {
      ...this.formulario,
      cpf,
      telefone,
      email,
    };
    this.salvando.set(true);

    try {
      if (editandoId === null) {
        const cadastrado = await firstValueFrom(this.clienteService.criar(cliente));
        if (this.modoModal) {
          this.clienteCadastrado.emit(
            cadastrado && Number.isSafeInteger(cadastrado.id) ? cadastrado : null,
          );
          return;
        }
      } else {
        await firstValueFrom(this.clienteService.atualizar(editandoId, cliente));
      }

      this.formulario = this.novoFormulario();
      this.editandoId.set(null);
      this.mensagemSucesso.set(
        editandoId === null ? 'Cliente cadastrado com sucesso.' : 'Cliente atualizado com sucesso.',
      );
      await this.carregarClientes();
      this.sairDoDetalhe();
    } catch (error: unknown) {
      this.mensagemErro.set(
        this.mensagemDaFalha(
          error,
          editandoId === null
            ? 'Não foi possível salvar o cliente.'
            : 'Não foi possível atualizar o cliente.',
        ),
      );
    } finally {
      this.salvando.set(false);
    }
  }

  editar(cliente: Cliente): void {
    this.editandoId.set(cliente.id);
    this.formulario = {
      cpf: this.formatarCpf(cliente.cpf),
      nome: cliente.nome,
      dataNascimento: cliente.dataNascimento.slice(0, 10),
      enderecoResidencial: cliente.enderecoResidencial,
      enderecoTrabalho: cliente.enderecoTrabalho,
      telefone: this.formatarTelefone(cliente.telefone),
      email: cliente.email ?? '',
      ativo: cliente.ativo,
    };
    this.mensagemErro.set('');
    this.mensagemSucesso.set('');
    this.formularioElement?.nativeElement.scrollIntoView?.({
      behavior: 'smooth',
      block: 'start',
    });
  }

  cancelarEdicao(): void {
    this.formulario = this.novoFormulario();
    this.editandoId.set(null);
    this.mensagemErro.set('');
    this.mensagemSucesso.set('');
    this.sairDoDetalhe();
  }

  solicitarExclusao(cliente: Cliente): void {
    if (cliente.ativo && !this.excluindo()) {
      this.clienteParaExcluir.set(cliente);
      this.mensagemErro.set('');
      this.mensagemSucesso.set('');
    }
  }

  cancelarExclusao(): void {
    if (!this.excluindo()) {
      this.clienteParaExcluir.set(null);
    }
  }

  async confirmarExclusao(): Promise<void> {
    const cliente = this.clienteParaExcluir();
    if (!cliente || !cliente.ativo || this.excluindo()) {
      return;
    }

    this.mensagemErro.set('');
    this.mensagemSucesso.set('');
    this.excluindo.set(true);

    try {
      await firstValueFrom(this.clienteService.excluir(cliente.id));

      this.clienteParaExcluir.set(null);
      this.clientes.update((clientes) =>
        clientes.map((item) => (item.id === cliente.id ? { ...item, ativo: false } : item)),
      );
      if (this.editandoId() === cliente.id) {
        this.cancelarEdicao();
      }
      this.mensagemSucesso.set('Cliente excluído com sucesso.');
      await this.carregarClientes();
    } catch (error: unknown) {
      this.mensagemErro.set(this.mensagemDaFalha(error, 'Não foi possível excluir o cliente.'));
    } finally {
      this.excluindo.set(false);
    }
  }

  atualizarCpf(valor: string): void {
    this.formulario = {
      ...this.formulario,
      cpf: this.formatarCpf(valor),
    };
  }

  atualizarTelefone(valor: string): void {
    this.formulario = {
      ...this.formulario,
      telefone: this.formatarTelefone(valor),
    };
  }

  formatarCpf(valor: string): string {
    const cpf = this.digitos(valor).slice(0, 11);
    if (cpf.length <= 3) {
      return cpf;
    }
    if (cpf.length <= 6) {
      return `${cpf.slice(0, 3)}.${cpf.slice(3)}`;
    }
    if (cpf.length <= 9) {
      return `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6)}`;
    }
    return `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`;
  }

  formatarTelefone(valor: string): string {
    const telefone = this.digitos(valor).slice(0, 11);
    if (telefone.length <= 2) {
      return telefone ? `(${telefone}` : '';
    }
    if (telefone.length <= 6) {
      return `(${telefone.slice(0, 2)}) ${telefone.slice(2)}`;
    }
    if (telefone.length <= 10) {
      return `(${telefone.slice(0, 2)}) ${telefone.slice(2, 6)}-${telefone.slice(6)}`;
    }
    return `(${telefone.slice(0, 2)}) ${telefone.slice(2, 7)}-${telefone.slice(7)}`;
  }

  formatarData(valor: string | null | undefined): string {
    const correspondencia = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor ?? '');
    if (!correspondencia) {
      return valor ?? '';
    }

    return `${correspondencia[3]}/${correspondencia[2]}/${correspondencia[1]}`;
  }

  private digitos(valor: string): string {
    return valor.replace(/\D/g, '');
  }

  private abrirCliente(id: string): void {
    const cliente = this.clientes().find((item) => String(item.id) === id);
    if (!cliente) {
      this.mensagemErro.set('Cliente não encontrado.');
      return;
    }
    this.detalheIndisponivel.set(false);
    this.editar(cliente);
  }

  private sairDoDetalhe(): void {
    if (this.rota.snapshot.paramMap.has('id')) {
      void this.router.navigate(['/home.html/clientes']);
    }
  }

  private novoFormulario(): NovoCliente {
    return {
      cpf: '',
      nome: '',
      dataNascimento: '',
      enderecoResidencial: '',
      enderecoTrabalho: '',
      telefone: '',
      email: '',
      ativo: true,
    };
  }

  private mensagemDaFalha(error: unknown, padrao: string): string {
    if (error instanceof HttpErrorResponse) {
      const body: unknown = error.error;
      if (
        typeof body === 'object' &&
        body !== null &&
        'mensagem' in body &&
        typeof body.mensagem === 'string'
      ) {
        return body.mensagem;
      }

      return `${padrao} (HTTP ${error.status}).`;
    }

    return padrao;
  }
}
