import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { NovoUsuario, PAPEIS, Papel, Usuario } from '../../models/usuario.model';
import { UsuarioService } from '../../services/usuario.service';

@Component({
  imports: [CommonModule, FormsModule],
  selector: 'app-usuarios',
  styleUrl: './usuarios.css',
  templateUrl: './usuarios.html',
})
export class Usuarios implements OnInit {
  readonly papeis = PAPEIS;
  readonly usuarios = signal<Usuario[]>([]);
  readonly carregandoLista = signal(false);
  readonly salvando = signal(false);
  readonly excluindo = signal(false);
  readonly editandoId = signal<number | null>(null);
  readonly usuarioParaExcluir = signal<Usuario | null>(null);
  readonly mensagemErro = signal('');
  readonly mensagemSucesso = signal('');
  formulario: NovoUsuario = this.novoFormulario();

  @ViewChild('formularioUsuario')
  private formularioElement?: ElementRef<HTMLFormElement>;

  constructor(private readonly usuarioService: UsuarioService) {}

  ngOnInit(): void {
    void this.carregarUsuarios();
  }

  async carregarUsuarios(): Promise<void> {
    this.carregandoLista.set(true);
    this.mensagemErro.set('');

    try {
      this.usuarios.set(await firstValueFrom(this.usuarioService.listar()));
    } catch (error: unknown) {
      this.mensagemErro.set(this.mensagemDaFalha(error, 'Não foi possível consultar os usuários.'));
    } finally {
      this.carregandoLista.set(false);
    }
  }

  async salvar(): Promise<void> {
    this.mensagemErro.set('');
    this.mensagemSucesso.set('');

    const editandoId = this.editandoId();
    const nome = this.formulario.nome.trim();
    const login = this.formulario.login.trim();
    if (!nome || !login) {
      this.mensagemErro.set('Nome e login são obrigatórios.');
      return;
    }
    if (editandoId === null && !this.formulario.senha) {
      this.mensagemErro.set('A senha é obrigatória para novos usuários.');
      return;
    }

    const usuario: NovoUsuario = { ...this.formulario, nome, login };
    this.salvando.set(true);

    try {
      if (editandoId === null) {
        await firstValueFrom(this.usuarioService.criar(usuario));
      } else {
        await firstValueFrom(this.usuarioService.atualizar(editandoId, usuario));
      }

      this.formulario = this.novoFormulario();
      this.editandoId.set(null);
      this.mensagemSucesso.set(
        editandoId === null
          ? 'Usuário cadastrado com sucesso.'
          : 'Usuário atualizado com sucesso.',
      );
      await this.carregarUsuarios();
    } catch (error: unknown) {
      this.mensagemErro.set(
        this.mensagemDaFalha(
          error,
          editandoId === null
            ? 'Não foi possível salvar o usuário.'
            : 'Não foi possível atualizar o usuário.',
        ),
      );
    } finally {
      this.salvando.set(false);
    }
  }

  editar(usuario: Usuario): void {
    this.editandoId.set(usuario.id);
    this.formulario = {
      nome: usuario.nome ?? '',
      login: usuario.login,
      senha: '',
      papel: usuario.papel,
      ativo: usuario.ativo,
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
  }

  solicitarExclusao(usuario: Usuario): void {
    if (usuario.ativo && !this.excluindo()) {
      this.usuarioParaExcluir.set(usuario);
      this.mensagemErro.set('');
      this.mensagemSucesso.set('');
    }
  }

  cancelarExclusao(): void {
    if (!this.excluindo()) {
      this.usuarioParaExcluir.set(null);
    }
  }

  async confirmarExclusao(): Promise<void> {
    const usuario = this.usuarioParaExcluir();
    if (!usuario || !usuario.ativo || this.excluindo()) {
      return;
    }

    this.mensagemErro.set('');
    this.mensagemSucesso.set('');
    this.excluindo.set(true);

    try {
      await firstValueFrom(this.usuarioService.excluir(usuario.id));

      this.usuarioParaExcluir.set(null);
      if (this.editandoId() === usuario.id) {
        this.cancelarEdicao();
      }
      this.mensagemSucesso.set('Usuário excluído com sucesso.');
      await this.carregarUsuarios();
    } catch (error: unknown) {
      this.usuarioParaExcluir.set(null);
      this.mensagemErro.set(this.mensagemDaFalha(error, 'Não foi possível excluir o usuário.'));
    } finally {
      this.excluindo.set(false);
    }
  }

  nomePapel(papel: Papel): string {
    return this.papeis.find((item) => item.valor === papel)?.nome ?? papel;
  }

  private novoFormulario(): NovoUsuario {
    return { nome: '', login: '', senha: '', papel: 'VENDEDOR', ativo: true };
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
