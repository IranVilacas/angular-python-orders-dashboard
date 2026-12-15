import type { Routes } from '@angular/router';

import { DashboardComponent } from './pages/dashboard/dashboard.component';

export const routes: Routes = [
  { path: '', component: DashboardComponent, title: 'Dashboard de pedidos' },
  { path: '**', redirectTo: '' },
];
