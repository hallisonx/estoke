import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Configuracao, NovaConfiguracao } from '../../models/configuracao.model';
import { ConfiguracaoService } from '../../services/configuracao.service';

@Component({
  selector: 'app-configuracoes',
  templateUrl: './configuracoes.html',
  styleUrl: './configuracoes.css',
  standalone: true,
  imports: [CommonModule, FormsModule],
})
export class Configuracoes implements OnInit {
  private readonly configuracaoService = inject(ConfiguracaoService);

  configuracoes = signal<Configuracao[]>([]);
  mensagemSucesso = signal<string>('');
  mensagemErro = signal<string>('');
  editandoId = signal<number | null>(null);
  configuracaoParaExcluir = signal<Configuracao | null>(null);

  formulario: Omit<NovaConfiguracao, 'ativo'> & { ativo: boolean | string } = {
    chave: '',
    valor: '',
    descricao: '',
    ativo: true,
  };

  ngOnInit(): void {
    this.carregarConfiguracoes();
  }

  carregarConfiguracoes(): void {
    this.configuracaoService.listar().subscribe({
      next: (configuracoes) => {
        this.configuracoes.set(configuracoes);
        this.limparMensagens();
      },
      error: () => {
        this.mensagemErro.set('Erro ao carregar configurações.');
      },
    });
  }

  salvar(): Promise<void> {
    return new Promise((resolve) => {
      if (!this.validarFormulario()) {
        resolve();
        return;
      }

      const ativo = typeof this.formulario.ativo === 'string'
        ? this.formulario.ativo === 'true'
        : this.formulario.ativo;

      const configuracao: NovaConfiguracao = {
        chave: this.formulario.chave.trim(),
        valor: this.formulario.valor.trim(),
        descricao: this.formulario.descricao?.trim() || undefined,
        ativo,
      };

      if (this.editandoId() === null) {
        this.configuracaoService.salvar(configuracao).subscribe({
          next: () => {
            this.mensagemSucesso.set('Configuração cadastrada com sucesso.');
            this.limparFormulario();
            this.carregarConfiguracoesInterno();
            resolve();
          },
          error: () => {
            this.mensagemErro.set('Erro ao cadastrar configuração.');
            resolve();
          },
        });
      } else {
        this.configuracaoService.atualizar(this.editandoId()!, configuracao).subscribe({
          next: () => {
            this.mensagemSucesso.set('Configuração atualizada com sucesso.');
            this.limparFormulario();
            this.carregarConfiguracoesInterno();
            resolve();
          },
          error: () => {
            this.mensagemErro.set('Erro ao atualizar configuração.');
            resolve();
          },
        });
      }
    });
  }

  editar(configuracao: Configuracao): void {
    this.editandoId.set(configuracao.id);
    this.formulario = {
      chave: configuracao.chave,
      valor: configuracao.valor,
      descricao: configuracao.descricao || '',
      ativo: configuracao.ativo,
    };
    this.limparMensagens();
  }

  cancelar(): void {
    this.limparFormulario();
  }

  solicitarExclusao(configuracao: Configuracao): void {
    this.configuracaoParaExcluir.set(configuracao);
  }

  cancelarExclusao(): void {
    this.configuracaoParaExcluir.set(null);
  }

  confirmarExclusao(): Promise<void> {
    return new Promise((resolve) => {
      const configuracao = this.configuracaoParaExcluir();
      if (!configuracao) {
        resolve();
        return;
      }

      this.configuracaoService.excluir(configuracao.id).subscribe({
        next: () => {
          this.mensagemSucesso.set('Configuração excluída com sucesso.');
          this.configuracaoParaExcluir.set(null);
          this.carregarConfiguracoesInterno();
          resolve();
        },
        error: () => {
          this.mensagemErro.set('Erro ao excluir configuração.');
          resolve();
        },
      });
    });
  }

  private carregarConfiguracoesInterno(): void {
    this.configuracaoService.listar().subscribe({
      next: (configuracoes) => {
        this.configuracoes.set(configuracoes);
      },
      error: () => {
        this.mensagemErro.set('Erro ao carregar configurações.');
      },
    });
  }

  private validarFormulario(): boolean {
    if (!this.formulario.chave.trim()) {
      this.mensagemErro.set('A chave é obrigatória.');
      return false;
    }

    if (!this.formulario.valor.trim()) {
      this.mensagemErro.set('O valor é obrigatório.');
      return false;
    }

    if (this.formulario.chave.length > 100) {
      this.mensagemErro.set('A chave não pode ter mais de 100 caracteres.');
      return false;
    }

    if (this.formulario.valor.length > 1000) {
      this.mensagemErro.set('O valor não pode ter mais de 1000 caracteres.');
      return false;
    }

    return true;
  }

  private limparFormulario(): void {
    this.editandoId.set(null);
    this.formulario = {
      chave: '',
      valor: '',
      descricao: '',
      ativo: true,
    };
  }

  private limparMensagens(): void {
    this.mensagemSucesso.set('');
    this.mensagemErro.set('');
  }
}
