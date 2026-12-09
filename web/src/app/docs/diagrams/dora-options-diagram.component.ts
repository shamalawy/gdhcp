import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-dora-options-diagram',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="diagram-frame">
      <svg viewBox="0 0 860 340" role="img" aria-labelledby="dora-title dora-desc" class="diagram-svg">
        <title id="dora-title">DHCPv4 DORA flow and option inheritance</title>
        <desc id="dora-desc">
          Left: Four-step DHCPv4 DORA exchange using AF_PACKET for direct clients or Option 82 relay unicast. Right: Five-tier option resolution cascade where Reservation overrides Pool, Scope, Template, and Global defaults.
        </desc>
        <defs>
          <marker id="dora-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--primary-color)" />
          </marker>
          <marker id="dora-arrow-ok" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--status-ok)" />
          </marker>
        </defs>

        <!-- Left panel: DORA -->
        <rect x="16" y="16" width="420" height="308" rx="10" class="panel" />
        <text x="34" y="42" class="t-section">DHCPv4 DORA EXCHANGE</text>

        <rect x="44" y="58" width="120" height="32" rx="6" class="box-card" />
        <text x="104" y="79" text-anchor="middle" class="t-title">Client</text>

        <rect x="288" y="58" width="120" height="32" rx="6" class="box-primary" />
        <text x="348" y="79" text-anchor="middle" class="t-title">gdhcp Primary</text>

        <line x1="104" y1="90" x2="104" y2="278" class="lifeline" />
        <line x1="348" y1="90" x2="348" y2="278" class="lifeline" />

        <path d="M 108 122 L 344 122" class="line" marker-end="url(#dora-arrow)" />
        <text x="226" y="115" text-anchor="middle" class="t-step">1. DISCOVER (MAC / Client-ID / Opt 82)</text>

        <path d="M 344 166 L 108 166" class="line" marker-end="url(#dora-arrow)" />
        <text x="226" y="159" text-anchor="middle" class="t-step">2. OFFER (AF_PACKET L2 or Relay unicast)</text>

        <path d="M 108 210 L 344 210" class="line" marker-end="url(#dora-arrow)" />
        <text x="226" y="203" text-anchor="middle" class="t-step">3. REQUEST (accepts offered IP + Opt 51)</text>

        <path d="M 344 254 L 108 254" class="line-ok" marker-end="url(#dora-arrow-ok)" />
        <text x="226" y="247" text-anchor="middle" class="t-step-ok">4. ACK (lease persisted in Postgres)</text>

        <text x="226" y="304" text-anchor="middle" class="t-sub">
          Unicast replies in INIT use raw AF_PACKET so clients without ARP receive OFFER/ACK
        </text>

        <!-- Right panel: Option Inheritance -->
        <rect x="454" y="16" width="390" height="308" rx="10" class="panel" />
        <text x="472" y="42" class="t-section">OPTION INHERITANCE CASCADE</text>
        <text x="472" y="60" class="t-sub">More specific levels override broader defaults:</text>

        <rect x="480" y="76" width="338" height="36" rx="6" class="box-card" />
        <text x="496" y="99" class="t-title">1. Global Defaults</text>
        <text x="802" y="99" text-anchor="end" class="t-sub">Lowest priority</text>

        <rect x="480" y="122" width="338" height="36" rx="6" class="box-card" />
        <text x="496" y="145" class="t-title">2. Option Templates</text>
        <text x="802" y="145" text-anchor="end" class="t-sub">Ordered by priority</text>

        <rect x="480" y="168" width="338" height="36" rx="6" class="box-card" />
        <text x="496" y="191" class="t-title">3. DHCP Scope</text>
        <text x="802" y="191" text-anchor="end" class="t-sub">Subnet Router, DNS</text>

        <rect x="480" y="214" width="338" height="36" rx="6" class="box-highlight" />
        <text x="496" y="237" class="t-title">4. DHCP Pool</text>
        <text x="802" y="237" text-anchor="end" class="t-sub">Pool-specific overrides</text>

        <rect x="480" y="260" width="338" height="38" rx="6" class="box-primary" />
        <text x="496" y="284" class="t-title">5. Client Reservation</text>
        <text x="802" y="284" text-anchor="end" class="t-badge">WINS CONFLICTS</text>
      </svg>
    </figure>
  `,
  styles: [
    `
      .diagram-frame {
        margin: 14px 0;
        padding: 12px;
        background: var(--bg-secondary);
        border: 1px solid var(--border-color);
        border-radius: 8px;
      }
      .diagram-svg {
        display: block;
        width: 100%;
        height: auto;
      }
      .panel {
        fill: var(--bg-primary);
        stroke: var(--border-color);
        stroke-width: 1.5;
      }
      .t-section {
        fill: var(--text-secondary);
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.06em;
      }
      .box-card {
        fill: var(--bg-secondary);
        stroke: var(--border-color);
        stroke-width: 1.2;
      }
      .box-highlight {
        fill: var(--bg-highlight);
        stroke: var(--primary-color);
        stroke-width: 1.2;
      }
      .box-primary {
        fill: var(--bg-highlight);
        stroke: var(--primary-color);
        stroke-width: 2;
      }
      .lifeline {
        stroke: var(--border-color);
        stroke-width: 1.5;
        stroke-dasharray: 4 4;
      }
      .line {
        fill: none;
        stroke: var(--primary-color);
        stroke-width: 1.8;
      }
      .line-ok {
        fill: none;
        stroke: var(--status-ok);
        stroke-width: 2;
      }
      .t-title {
        fill: var(--text-primary);
        font-size: 12px;
        font-weight: 700;
      }
      .t-sub {
        fill: var(--text-secondary);
        font-size: 10.5px;
      }
      .t-step {
        fill: var(--text-primary);
        font-size: 11px;
        font-weight: 600;
      }
      .t-step-ok {
        fill: var(--status-ok);
        font-size: 11px;
        font-weight: 700;
      }
      .t-badge {
        fill: var(--primary-color);
        font-size: 10px;
        font-weight: 700;
      }
    `,
  ],
})
export class DoraOptionsDiagramComponent {}
