import { ChangeDetectionStrategy, Component, ElementRef, HostListener, Signal, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { EMPTY, Subject } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';

import { ApiService } from '../shared/api.service';
import { AuthService } from '../auth/auth.service';
import { ChangePasswordDialogComponent } from '../auth/change-password-dialog.component';
import { ApiErrorEnvelope, SearchEntityType, SearchResult } from '../shared/models';

interface NavLink {
  label: string;
  path: string;
  icon: string;
  adminOnly?: boolean;
  children?: NavLink[];
}

const NAV_LINKS: NavLink[] = [
  { label: 'Dashboard', path: '/dashboard', icon: 'dashboard' },
  {
    label: 'IPAM',
    path: '/ipam',
    icon: 'lan',
    children: [{ label: 'VLANs', path: '/ipam/vlans', icon: 'settings_ethernet' }],
  },
  { label: 'DHCP', path: '/dhcp', icon: 'dns' },
  { label: 'Clusters', path: '/ha', icon: 'hub' },
  { label: 'Admin', path: '/admin', icon: 'admin_panel_settings', adminOnly: true },
  { label: 'Guide & Docs', path: '/docs', icon: 'menu_book' },
];

/** Reading order for the overlay's result groups: the IPAM hierarchy, then
 * DHCP configuration, then the live/runtime records. Any type the server
 * adds later that isn't listed here is appended rather than dropped. */
const ENTITY_TYPE_ORDER: SearchEntityType[] = [
  'vrf',
  'prefix',
  'vlan',
  'vlan_group',
  'scope',
  'pool',
  'reservation',
  'lease',
  'template',
  'option',
  'cluster',
];

const ENTITY_TYPE_LABELS: Readonly<Record<SearchEntityType, string>> = {
  vrf: 'VRFs',
  prefix: 'Prefixes',
  vlan: 'VLANs',
  vlan_group: 'VLAN groups',
  scope: 'Scopes',
  pool: 'Pools',
  reservation: 'Reservations',
  lease: 'Leases',
  template: 'Templates',
  option: 'DHCP options',
  cluster: 'Clusters',
};

/** The overlay shows search failures inline rather than as a toast, so it
 * needs the error envelope's own message where there is one. */
function describeSearchError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Search is unavailable — the server is unreachable.';
    const body = err.error as ApiErrorEnvelope | undefined;
    if (body?.error?.message) return `Search failed: ${body.error.message}`;
  }
  return 'Search failed. Please try again.';
}

const THEME_STORAGE_KEY = 'gdhcp_theme';
type ThemePreference = 'light' | 'dark' | 'system';

function loadThemePreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  } catch {
    // ignore — default below
  }
  return 'system';
}

/** Main authenticated app shell: toolbar (global search, theme toggle, user
 * menu), a sidenav of top-level nav links, and the routed feature content.
 *
 * The IPAM tree used to be crammed into this sidenav below the nav links;
 * it now lives in the IPAM section's own split layout
 * (ipam/layout/ipam-shell.component.ts), where it has full height and room
 * for type chips and utilization bars. */
@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatMenuModule,
    MatProgressBarModule,
    MatSidenavModule,
    MatToolbarModule,
    MatTooltipModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-sidenav-container class="shell">
      <mat-sidenav
        [mode]="isMobile() ? 'over' : 'side'"
        [opened]="!isMobile() || mobileNavOpen()"
        (closedStart)="mobileNavOpen.set(false)"
        class="sidenav"
      >
        <a class="brand" routerLink="/dashboard" (click)="closeMobileNav()" aria-label="gdhcp — go to the dashboard">gdhcp</a>

        <mat-nav-list class="nav-links">
          @for (link of visibleNavLinks(); track link.path) {
            <a mat-list-item [routerLink]="link.path" routerLinkActive="active-link" (click)="closeMobileNav()">
              <mat-icon matListItemIcon>{{ link.icon }}</mat-icon>
              <span matListItemTitle>{{ link.label }}</span>
            </a>
            @if (link.children) {
              @for (child of link.children; track child.path) {
                <a
                  mat-list-item
                  class="sub-link"
                  [routerLink]="child.path"
                  routerLinkActive="active-link"
                  (click)="closeMobileNav()"
                >
                  <mat-icon matListItemIcon>{{ child.icon }}</mat-icon>
                  <span matListItemTitle>{{ child.label }}</span>
                </a>
              }
            }
          }
        </mat-nav-list>
      </mat-sidenav>

      <mat-sidenav-content>
        <mat-toolbar class="toolbar">
          @if (isMobile()) {
            <button mat-icon-button type="button" (click)="mobileNavOpen.set(!mobileNavOpen())" aria-label="Toggle navigation menu">
              <mat-icon>menu</mat-icon>
            </button>
          }

          <button
            type="button"
            class="search-trigger"
            (click)="openSearch()"
            aria-label="Global search"
          >
            <mat-icon>search</mat-icon>
            <span>Search…</span>
            <span class="kbd">Ctrl K</span>
          </button>

          <span class="spacer"></span>

          <a mat-icon-button routerLink="/docs" matTooltip="Guide &amp; documentation" aria-label="Guide and documentation">
            <mat-icon>help_outline</mat-icon>
          </a>

          <button mat-icon-button (click)="cycleTheme()" [matTooltip]="'Theme: ' + theme()" [attr.aria-label]="'Theme: ' + theme()">
            <mat-icon>{{ themeIcon() }}</mat-icon>
          </button>

          <button mat-icon-button [matMenuTriggerFor]="userMenu" aria-label="User menu">
            <mat-icon>account_circle</mat-icon>
          </button>
          <mat-menu #userMenu="matMenu">
            <div class="menu-user-header">
              <span class="menu-username">{{ username() ?? 'Signed in' }}</span>
              @if (role(); as r) {
                <span class="menu-role">{{ r }}</span>
              }
            </div>
            <button mat-menu-item (click)="openChangePassword()">
              <mat-icon>lock</mat-icon>
              <span>Change password</span>
            </button>
            @if (isAdmin()) {
              <button mat-menu-item routerLink="/admin/users">
                <mat-icon>manage_accounts</mat-icon>
                <span>Users &amp; Admin</span>
              </button>
            }
            <button mat-menu-item (click)="logout()">
              <mat-icon>logout</mat-icon>
              <span>Sign out</span>
            </button>
          </mat-menu>
        </mat-toolbar>

        @if (isDefaultPassword()) {
          <div class="security-banner" role="alert">
            <mat-icon>warning</mat-icon>
            <span>
              You are signed in with the default <strong>admin</strong> password. Change it now before exposing this server to a network.
            </span>
            <button mat-stroked-button (click)="openChangePassword()">Change password now</button>
          </div>
        }

        <main class="content">
          <router-outlet />
        </main>
      </mat-sidenav-content>
    </mat-sidenav-container>

    @if (searchOpen()) {
      <div class="search-overlay" (click)="closeSearch()">
        <div class="search-panel" (click)="$event.stopPropagation()">
          <div class="search-input-row">
            <mat-icon>search</mat-icon>
            <input
              #searchInput
              type="text"
              placeholder="Search prefixes, VLANs, scopes, pools, leases, reservations…"
              [(ngModel)]="searchQuery"
              (ngModelChange)="onQueryChange($event)"
              (keydown.enter)="viewAllResults()"
            />
            <button mat-icon-button (click)="closeSearch()" aria-label="Close search">
              <mat-icon>close</mat-icon>
            </button>
          </div>

          @if (searchLoading()) {
            <mat-progress-bar mode="indeterminate" />
          }

          <div class="search-groups">
            @for (group of groupedResults(); track group.type) {
              <div class="search-group">
                <div class="group-label">{{ group.label }}</div>
                @for (result of group.results; track result.entity_id) {
                  <button type="button" class="result-row" (click)="goTo(result.url)">
                    <span class="title">{{ result.title }}</span>
                    @if (result.subtitle) {
                      <span class="subtitle">{{ result.subtitle }}</span>
                    }
                  </button>
                }
              </div>
            }
            @if (searchError()) {
              <p class="empty error">{{ searchError() }}</p>
            } @else if (searchQuery.trim() && !searchLoading() && groupedResults().length === 0) {
              <p class="empty">No results for "{{ searchQuery }}"</p>
            }
          </div>

          @if (searchQuery.trim()) {
            <button type="button" class="view-all" (click)="viewAllResults()">
              <mat-icon>manage_search</mat-icon>
              See all results for "{{ searchQuery.trim() }}"
            </button>
          }
        </div>
      </div>
    }
  `,
  styles: [
    `
      .shell {
        height: 100vh;
      }

      .sidenav {
        width: 220px;
        display: flex;
        flex-direction: column;
        background: var(--bg-sidebar);
        border-right: 1px solid var(--border-color);
        padding: 8px;
        box-sizing: border-box;
      }

      .nav-links {
        flex: 0 0 auto;
      }

      .active-link {
        background: var(--active-bg);
      }

      /* Sub-nav rows read as belonging to the section above them: indented,
         a size down, and quieter until they are the active page. */
      .sub-link {
        --mdc-list-list-item-one-line-container-height: 40px;
        --mdc-list-list-item-label-text-size: 13px;
        padding-left: 16px;
        color: var(--text-secondary);
      }

      .sub-link mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }

      .sub-link.active-link {
        color: var(--text-primary);
      }

      .toolbar {
        display: flex;
        align-items: center;
        gap: 12px;
        border-bottom: 1px solid var(--border-color);
        background: var(--bg-primary);
        color: var(--text-primary);
      }

      /* The wordmark heads the sidenav rather than the toolbar so it sits
         above the nav it belongs to, and doubles as the way home. */
      .brand {
        display: block;
        padding: 12px 16px 8px;
        font-size: 18px;
        font-weight: 600;
        letter-spacing: 0.02em;
        color: var(--text-primary);
        text-decoration: none;
      }

      .brand:hover {
        color: var(--primary-color);
      }

      .search-trigger {
        display: flex;
        align-items: center;
        gap: 8px;
        border: 1px solid var(--border-color);
        border-radius: 6px;
        background: var(--bg-secondary);
        color: var(--text-secondary);
        padding: 6px 10px;
        cursor: pointer;
        font: inherit;
        max-width: 320px;
        flex: 1;
      }

      .kbd {
        margin-left: auto;
        font-size: 11px;
        border: 1px solid var(--border-color);
        border-radius: 3px;
        padding: 0 4px;
      }

      .spacer {
        flex: 1;
      }

      .menu-user-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 16px;
        border-bottom: 1px solid var(--divider-color);
      }

      .menu-username {
        font-size: 13px;
        font-weight: 600;
        color: var(--text-primary);
      }

      .menu-role {
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        padding: 1px 6px;
        border-radius: 4px;
        background: var(--bg-secondary);
        color: var(--text-secondary);
      }

      .security-banner {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        padding: 10px 24px;
        background: color-mix(in srgb, var(--status-warn) 16%, var(--bg-primary));
        border-bottom: 1px solid color-mix(in srgb, var(--status-warn) 45%, var(--border-color));
        color: var(--text-primary);
        font-size: 13px;
      }

      .security-banner mat-icon {
        color: var(--status-warn);
        flex: 0 0 auto;
      }

      .security-banner span {
        flex: 1;
        min-width: 220px;
      }

      .content {
        padding: 16px 24px;
        min-height: calc(100vh - 64px);
        box-sizing: border-box;
      }

      @media (max-width: 640px) {
        .content {
          padding: 12px 14px;
        }
        .kbd {
          display: none;
        }
      }

      .search-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.4);
        display: flex;
        align-items: flex-start;
        justify-content: center;
        padding-top: 96px;
        z-index: 1000;
      }

      .search-panel {
        width: 100%;
        max-width: 560px;
        max-height: 70vh;
        display: flex;
        flex-direction: column;
        background: var(--bg-primary);
        border-radius: 8px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        overflow: hidden;
      }

      .search-input-row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 16px;
        border-bottom: 1px solid var(--border-color);
      }

      .search-input-row input {
        flex: 1;
        border: none;
        outline: none;
        background: transparent;
        font: inherit;
        color: var(--text-primary);
      }

      .search-groups {
        overflow-y: auto;
        padding: 8px 0;
      }

      .group-label {
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--text-secondary);
        padding: 8px 16px 4px;
      }

      .result-row {
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        text-align: left;
        gap: 2px;
        border: none;
        background: none;
        font: inherit;
        color: var(--text-primary);
        padding: 6px 16px;
        cursor: pointer;
      }

      .result-row:hover {
        background: var(--hover-bg);
      }

      .result-row .subtitle {
        font-size: 12px;
        color: var(--text-secondary);
      }

      .empty {
        text-align: center;
        color: var(--text-secondary);
        font-size: 13px;
        padding: 24px;
      }

      .empty.error {
        color: var(--status-error);
      }

      .view-all {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        width: 100%;
        border: none;
        border-top: 1px solid var(--border-color);
        background: var(--bg-secondary);
        color: var(--text-primary);
        font: inherit;
        font-size: 13px;
        padding: 10px;
        cursor: pointer;
      }

      .view-all:hover {
        background: var(--hover-bg);
      }

      .view-all mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
    `,
  ],
})
export class ShellComponent {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  readonly visibleNavLinks = computed(() => NAV_LINKS.filter((l) => !l.adminOnly || this.auth.isAdmin()));
  readonly username: Signal<string | null> = this.auth.username;
  readonly role = this.auth.role;
  readonly isAdmin = this.auth.isAdmin;
  readonly isDefaultPassword = this.auth.isDefaultPassword;

  readonly isMobile = signal(typeof window !== 'undefined' ? window.innerWidth < 960 : false);
  readonly mobileNavOpen = signal(false);

  readonly searchOpen = signal(false);
  readonly searchLoading = signal(false);
  readonly searchResults = signal<SearchResult[]>([]);
  readonly searchError = signal<string | null>(null);
  searchQuery = '';

  readonly searchInputRef = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  readonly groupedResults = computed(() => {
    // `?? []` is not belt-and-braces: GET /search answers `null`, not `[]`,
    // when nothing matched, and iterating that threw before the group list
    // was ever built — which is what made the overlay report a failure on
    // an ordinary no-results search.
    const results = this.searchResults() ?? [];
    const byType = new Map<string, SearchResult[]>();
    for (const result of results) {
      const bucket = byType.get(result.type) ?? [];
      bucket.push(result);
      byType.set(result.type, bucket);
    }
    return ENTITY_TYPE_ORDER.filter((type) => byType.has(type))
      .concat(Array.from(byType.keys()).filter((t) => !ENTITY_TYPE_ORDER.includes(t as SearchEntityType)) as SearchEntityType[])
      .map((type) => ({
        type,
        label: ENTITY_TYPE_LABELS[type as SearchEntityType] ?? type,
        results: byType.get(type) ?? [],
      }));
  });

  private readonly themeSignal = signal<ThemePreference>(loadThemePreference());
  readonly theme = this.themeSignal.asReadonly();
  readonly themeIcon = computed(() => {
    switch (this.themeSignal()) {
      case 'dark':
        return 'dark_mode';
      case 'light':
        return 'light_mode';
      default:
        return 'brightness_auto';
    }
  });

  private readonly query$ = new Subject<string>();

  constructor() {
    this.auth.refreshCurrentUser();

    effect(() => {
      const pref = this.themeSignal();
      const root = document.documentElement;
      if (pref === 'system') {
        root.removeAttribute('data-gdhcp-theme');
      } else {
        root.setAttribute('data-gdhcp-theme', pref);
      }
      try {
        localStorage.setItem(THEME_STORAGE_KEY, pref);
      } catch {
        // non-fatal
      }
    });

    this.query$
      .pipe(
        debounceTime(200),
        distinctUntilChanged(),
        switchMap((q) => {
          if (!q.trim()) {
            this.searchResults.set([]);
            this.searchError.set(null);
            return EMPTY;
          }
          this.searchLoading.set(true);
          this.searchError.set(null);
          // catchError sits *inside* switchMap on purpose: an error that
          // reaches the outer stream terminates the subscription, and the
          // search box then stays dead for the rest of the session.
          return this.api.search(q.trim(), undefined, 50).pipe(
            catchError((err: unknown) => {
              this.searchLoading.set(false);
              this.searchResults.set([]);
              this.searchError.set(describeSearchError(err));
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((results) => {
        this.searchLoading.set(false);
        this.searchResults.set(results ?? []);
      });
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    const mobile = typeof window !== 'undefined' ? window.innerWidth < 960 : false;
    this.isMobile.set(mobile);
    if (!mobile) this.mobileNavOpen.set(false);
  }

  @HostListener('window:keydown', ['$event'])
  onGlobalKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.openSearch();
    } else if (event.key === 'Escape' && this.searchOpen()) {
      this.closeSearch();
    }
  }

  closeMobileNav(): void {
    if (this.isMobile()) this.mobileNavOpen.set(false);
  }

  openChangePassword(): void {
    this.dialog.open(ChangePasswordDialogComponent, { width: '440px' });
  }

  openSearch(): void {
    this.searchOpen.set(true);
    queueMicrotask(() => this.searchInputRef()?.nativeElement.focus());
  }

  closeSearch(): void {
    this.searchOpen.set(false);
    this.searchQuery = '';
    this.searchResults.set([]);
    this.searchError.set(null);
  }

  /** Hand the query to the full results page, which paginates and shows
   * every type rather than the overlay's shortlist. */
  viewAllResults(): void {
    const q = this.searchQuery.trim();
    if (!q) return;
    this.closeSearch();
    void this.router.navigate(['/ipam/search'], { queryParams: { q } });
  }

  onQueryChange(value: string): void {
    this.query$.next(value);
  }

  goTo(path: string): void {
    this.closeSearch();
    this.router.navigateByUrl(path);
  }

  cycleTheme(): void {
    const order: ThemePreference[] = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(this.themeSignal()) + 1) % order.length];
    this.themeSignal.set(next);
  }

  logout(): void {
    this.auth.logout().subscribe({
      complete: () => this.router.navigate(['/login']),
    });
  }
}
