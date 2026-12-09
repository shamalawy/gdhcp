import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';

import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { ApiService } from '../../shared/api.service';
import { OptionCatalogService } from '../shared/option-catalog.service';

type OptionCategory = 'all' | 'common' | 'routing' | 'timing' | 'boot' | 'in_use';

const CATEGORY_CHIPS: { key: OptionCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'common', label: 'Common' },
  { key: 'routing', label: 'Routing & DNS' },
  { key: 'timing', label: 'Lease & Timing' },
  { key: 'boot', label: 'PXE / Boot' },
  { key: 'in_use', label: 'In use' },
];

const COMMON_CODES = new Set([1, 3, 6, 15, 28, 42, 51, 53, 54, 58, 59, 66, 67, 119, 121]);
const ROUTING_DNS_CODES = new Set([1, 3, 6, 15, 33, 119, 121, 249]);
const TIMING_CODES = new Set([2, 4, 42, 51, 58, 59, 100, 101]);
const BOOT_CODES = new Set([66, 67, 93, 94, 97, 150]);

/** `/dhcp/options` — the option catalog browser: every IANA DHCPv4 option
 * (code, name, type, description, RFC), searchable, with usage counts. */
@Component({
  selector: 'app-options-catalog',
  standalone: true,
  imports: [
    FormsModule,
    EmptyStateComponent,
    PageHeaderComponent,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="DHCP Option Catalog" />

    <div class="toolbar-row">
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="search">
        <mat-icon matPrefix>search</mat-icon>
        <input matInput placeholder="Search by code, name, description, or RFC…" [ngModel]="query()" (ngModelChange)="query.set($event)" />
      </mat-form-field>

      <div class="cat-chips" role="group" aria-label="Option category filter">
        @for (c of categories; track c.key) {
          <button
            type="button"
            class="cat-chip"
            [class.active]="category() === c.key"
            (click)="category.set(c.key)"
          >
            {{ c.label }}
          </button>
        }
      </div>
    </div>

    @if (!catalogSvc.loaded()) {
      <mat-progress-bar mode="indeterminate" />
    }

    @if (catalogSvc.loaded() && filtered().length === 0) {
      <app-empty-state icon="search_off" title="No matching options" />
    } @else if (filtered().length > 0) {
      <div class="table-wrap">
        <table class="gdhcp-table">
          <thead>
            <tr>
              <th class="col-code">Code</th>
              <th>Name</th>
              <th>Type</th>
              <th>Description</th>
              <th>RFC</th>
              <th
                class="col-used"
                matTooltip="Configured across scopes, pools, and templates"
              >
                Used
              </th>
            </tr>
          </thead>
          <tbody>
            @for (entry of filtered(); track entry.option_code) {
              <tr>
                <td class="col-code gdhcp-mono">{{ entry.option_code }}</td>
                <td>{{ entry.name }}</td>
                <td class="gdhcp-mono">{{ entry.value_type }}</td>
                <td>{{ entry.description }}</td>
                <td class="gdhcp-muted">{{ entry.iana_reference || '—' }}</td>
                <td class="col-used">{{ usageCount(entry.option_code) }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: [
    `
      .toolbar-row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px;
        margin-bottom: 16px;
      }
      .search {
        width: 100%;
        max-width: 360px;
      }
      .cat-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .cat-chip {
        border: 1px solid var(--border-color);
        background: var(--bg-primary);
        color: var(--text-secondary);
        font: inherit;
        font-size: 12px;
        padding: 5px 11px;
        border-radius: 999px;
        cursor: pointer;
      }
      .cat-chip:hover {
        background: var(--hover-bg);
      }
      .cat-chip.active {
        background: var(--active-bg);
        color: var(--primary-color);
        border-color: var(--primary-color);
        font-weight: 600;
      }
      /* Override global vertical-align for compact code/type display. */
      .gdhcp-table td {
        vertical-align: top;
      }
      .col-code {
        width: 48px;
      }
      .col-used {
        width: 56px;
        text-align: right;
      }
    `,
  ],
})
export class OptionsCatalogComponent {
  private readonly api = inject(ApiService);
  readonly catalogSvc = inject(OptionCatalogService);

  readonly categories = CATEGORY_CHIPS;
  readonly category = signal<OptionCategory>('all');
  readonly query = signal('');

  /** `?q=` from the query string (withComponentInputBinding). Global search
   * links an option hit here with the option's code, since the catalogue is
   * a single filterable page rather than one page per option. */
  readonly q = input<string>('');

  private readonly usageByCode = signal<Map<number, number>>(new Map());

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const cat = this.category();
    const usage = this.usageByCode();
    return this.catalogSvc.entries().filter((e) => {
      if (cat === 'common' && !COMMON_CODES.has(e.option_code)) return false;
      if (cat === 'routing' && !ROUTING_DNS_CODES.has(e.option_code)) return false;
      if (cat === 'timing' && !TIMING_CODES.has(e.option_code)) return false;
      if (cat === 'boot' && !BOOT_CODES.has(e.option_code)) return false;
      if (cat === 'in_use' && (usage.get(e.option_code) ?? 0) === 0) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        String(e.option_code).includes(q) ||
        (e.description ?? '').toLowerCase().includes(q) ||
        (e.iana_reference ?? '').toLowerCase().includes(q)
      );
    });
  });

  constructor() {
    // Seed the filter from the URL, but only while the box is untouched, so
    // arriving with ?q= doesn't fight what the user types next.
    effect(
      () => {
        const initial = this.q();
        if (initial && !this.query()) this.query.set(initial);
      },
      { allowSignalWrites: true },
    );

    this.catalogSvc.ensureLoaded();
    this.api.listOptions({ limit: 1000 }).subscribe({
      next: (page) => {
        const counts = new Map<number, number>();
        for (const opt of page.items) {
          counts.set(opt.option_code, (counts.get(opt.option_code) ?? 0) + 1);
        }
        this.usageByCode.set(counts);
      },
      error: () => this.usageByCode.set(new Map()),
    });
  }

  usageCount(code: number): number {
    return this.usageByCode().get(code) ?? 0;
  }
}
