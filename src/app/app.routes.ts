import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { adminGuard } from './guards/admin.guard';
import { Clientes } from './pages/clientes/clientes';
import { Configuracoes } from './pages/configuracoes/configuracoes';
import { Fabricantes } from './pages/fabricantes/fabricantes';
import { Home } from './pages/home/home';
import { HomeSection } from './pages/home/home-section';
import { Login } from './pages/login/login';
import { Produtos } from './pages/produtos/produtos';
import { Usuarios } from './pages/usuarios/usuarios';

export const routes: Routes = [
  { path: '', component: Login },
  {
    path: 'home.html',
    component: Home,
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      {
        path: '',
        component: HomeSection,
        data: {
          title: 'Bem-vindo!',
          description:
            'Você está na página inicial do sistema. Estamos felizes em ter você por aqui.',
        },
      },
      {
        path: 'produtos',
        component: Produtos,
      },
      {
        path: 'usuarios',
        component: Usuarios,
        canActivate: [adminGuard],
      },
      {
        path: 'clientes',
        component: Clientes,
      },
      {
        path: 'clientes/:id',
        component: Clientes,
      },
      {
        path: 'fabricantes',
        component: Fabricantes,
      },
      {
        path: 'configuracoes',
        component: Configuracoes,
      },
      { path: 'contas-a-receber', loadComponent: () => import('./pages/contas-a-receber/contas-a-receber').then((m) => m.ContasAReceber) },
      { path: 'vendas', loadComponent: () => import('./pages/vendas/venda-lista').then((m) => m.VendaLista) },
      { path: 'vendas/nova', loadComponent: () => import('./pages/vendas/venda-formulario').then((m) => m.VendaFormulario) },
      { path: 'vendas/:id/editar', loadComponent: () => import('./pages/vendas/venda-formulario').then((m) => m.VendaFormulario) },
      { path: 'vendas/:id', loadComponent: () => import('./pages/vendas/venda-detalhes').then((m) => m.VendaDetalhes) },
    ],
  },
  { path: '**', redirectTo: '' },
];
