# Módulo de Configurações do Sistema

## Descrição

O módulo de **Configurações do Sistema** foi desenvolvido para gerenciar parâmetros globais da aplicação através de um sistema chave-valor. Permite armazenar, atualizar, excluir e consultar configurações do sistema de forma centralizada.

## Arquitetura

O módulo segue a arquitetura padrão do projeto estoke com três camadas:

### 1. **Model** - `configuracao.model.ts`

Define as interfaces de dados:

```typescript
interface Configuracao {
  id: number;
  chave: string;           // Identificador único da configuração
  valor: string;           // Valor armazenado
  descricao?: string;      // Descrição opcional
  ativo: boolean;          // Status da configuração
  criadoEm?: string;       // Data de criação
  atualizadoEm?: string;   // Data da última atualização
}

type NovaConfiguracao = Omit<Configuracao, 'id' | 'criadoEm' | 'atualizadoEm'>;
```

### 2. **Service** - `configuracao.service.ts`

Gerencia as comunicações com a API:

```typescript
- listar()           // GET /configuracoes
- obterPorChave()    // GET /configuracoes/chave/{chave}
- salvar()           // POST /configuracoes
- atualizar()        // PUT /configuracoes/{id}
- excluir()          // DELETE /configuracoes/{id}
```

### 3. **Component** - `configuracoes.ts`

Interface interativa para gerenciar configurações:

- ✅ **Listar** todas as configurações
- ✅ **Criar** novas configurações
- ✅ **Editar** configurações existentes
- ✅ **Excluir** configurações com confirmação
- ✅ **Validar** chave e valor obrigatórios
- ✅ **Status** visual de configurações ativas/inativas

## Exemplos de Configurações

```
Chave: nome_empresa
Valor: IZA SCRUBS

Chave: cnpj_empresa
Valor: 12.345.678/0001-90

Chave: email_suporte
Valor: suporte@izascrubs.com

Chave: telefone_empresa
Valor: (83) 3333-3333

Chave: endereço_matriz
Valor: Rua Principal, 123, João Pessoa - PB
```

## Como Usar

Acesse **Configurações do sistema** pelo ícone de engrenagem ao lado de **Sair**.

### No Componente

```typescript
import { ConfiguracaoService } from '../../services/configuracao.service';

export class MeuComponente {
  constructor(private configuracaoService: ConfiguracaoService) {}

  obterNomeEmpresa(): void {
    this.configuracaoService.obterPorChave('nome_empresa').subscribe({
      next: (config) => {
        console.log('Nome da empresa:', config.valor);
      }
    });
  }
}
```

### No Template

```html
<app-configuracoes></app-configuracoes>
```

## Validações

- **Chave**: Obrigatória, máximo 100 caracteres
- **Valor**: Obrigatório, máximo 1000 caracteres
- **Status**: Configurações inativas ficam visuais opacas
- **Excluir**: Desabilitado para configurações inativas (soft delete)

## Testes

O módulo possui cobertura completa com 8 testes unitários:

```bash
npm test -- --include="**/configuracao.service.spec.ts" --watch=false
npm test -- --include="**/configuracoes.spec.ts" --watch=false
```

### Cenários de Teste

✅ Carrega e salva configurações
✅ Preenche formulário e atualiza configuração
✅ Valida campos obrigatórios
✅ Valida limites de caracteres
✅ Cancela exclusão
✅ Confirma exclusão com soft delete

## Endpoints da API

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/configuracoes` | Lista todas as configurações |
| GET | `/configuracoes/chave/{chave}` | Obtém uma configuração por chave |
| POST | `/configuracoes` | Cria nova configuração |
| PUT | `/configuracoes/{id}` | Atualiza configuração |
| DELETE | `/configuracoes/{id}` | Exclui configuração |

## Estrutura de Arquivos

```
src/app/
├── models/
│   └── configuracao.model.ts
├── services/
│   ├── configuracao.service.ts
│   └── configuracao.service.spec.ts
└── pages/
    └── configuracoes/
        ├── configuracoes.ts
        ├── configuracoes.html
        ├── configuracoes.css
        └── configuracoes.spec.ts
```

## Estilo e UX

- **Design responsivo** (mobile-first)
- **Tabela interativa** com ações em linha
- **Alertas visuais** para sucesso e erro
- **Confirmação antes de excluir** (soft delete)
- **Estados visuais** para configurações inativas
- **Acessibilidade** com aria-labels

## Observações

- Configurações inativas não podem ser deletadas novamente
- Exclusão é feita via soft delete (apenas marca como inativo)
- Reloading automático após salvar/excluir
- Formulário se limpa após sucesso
- Mensagens de sucesso/erro aparecem automaticamente

## Próximos Passos (Sugestões)

- [ ] Adicionar busca/filtro por chave
- [ ] Paginar lista de configurações
- [ ] Exportar/importar configurações
- [ ] Histórico de alterações
- [ ] Validação de tipo de valor (string, número, booleano)
