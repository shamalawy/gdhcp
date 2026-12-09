import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

interface AdminTab {
  label: string;
  path: string;
  icon: string;
  hint: string;
}

const ADMIN_TABS: AdminTab[] = [
  { label: 'Users', path: 'users', icon: 'group', hint: 'Manage accounts, roles, passwords, and API tokens' },
  { label: 'Audit log', path: 'audit', icon: 'history', hint: 'Review configuration changes and sign-in activity' },
  { label: 'Server settings', path: 'settings', icon: 'tune', hint: 'Health checks and read-only startup configuration' },
];

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, MatIconModule, MatTabsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav mat-tab-nav-bar [tabPanel]="panel" class="admin-tabs">
      @for (tab of tabs; track tab.path) {
        <a
          mat-tab-link
          [routerLink]="tab.path"
          routerLinkActive
          #rla="routerLinkActive"
          [active]="rla.isActive"
          [title]="tab.hint"
        >
          <mat-icon class="tab-icon">{{ tab.icon }}</mat-icon>
          {{ tab.label }}
        </a>
      }
    </nav>

    <mat-tab-nav-panel #panel>
      <div class="tab-body">
        <router-outlet />
      </div>
    </mat-tab-nav-panel>
  `,
  styles: [
    `
      .admin-tabs {
        margin-bottom: 16px;
      }

      .tab-icon {
        margin-right: 6px;
        width: 18px;
        height: 18px;
        font-size: 18px;
        vertical-align: middle;
      }

      .tab-body {
        min-width: 0;
      }
    `,
  ],
})
export class AdminShellComponent {
  readonly tabs = ADMIN_TABS;
}
