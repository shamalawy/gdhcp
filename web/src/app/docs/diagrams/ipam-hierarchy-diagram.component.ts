import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-ipam-hierarchy-diagram',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="diagram-frame">
      <svg viewBox="0 0 860 330" role="img" aria-labelledby="ipam-title ipam-desc" class="diagram-svg">
        <title id="ipam-title">IPAM hierarchy and DHCP linkage</title>
        <desc id="ipam-desc">
          VRFs isolate Layer-3 prefix trees from Aggregate down to Container and Subnet; each Subnet links to a Layer-2 VLAN and hosts a DHCP Scope with Pools, Reservations, and Leases.
        </desc>
        <defs>
          <marker id="ipam-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--primary-color)" />
          </marker>
          <marker id="ipam-arrow-muted" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-color)" />
          </marker>
        </defs>

        <!-- Layer 3 Spine -->
        <text x="20" y="28" class="t-section">LAYER-3 ADDRESS HIERARCHY (IPAM)</text>

        <rect x="20" y="45" width="145" height="82" rx="10" class="box-primary" />
        <text x="92" y="72" text-anchor="middle" class="t-title">VRF</text>
        <text x="92" y="92" text-anchor="middle" class="t-mono">corp-campus</text>
        <text x="92" y="112" text-anchor="middle" class="t-sub">Isolated L3 space</text>

        <rect x="195" y="45" width="145" height="82" rx="10" class="box-card" />
        <text x="267" y="72" text-anchor="middle" class="t-title">Aggregate</text>
        <text x="267" y="92" text-anchor="middle" class="t-mono">10.0.0.0/8</text>
        <text x="267" y="112" text-anchor="middle" class="t-sub">Top-level allocation</text>

        <rect x="370" y="45" width="145" height="82" rx="10" class="box-card" />
        <text x="442" y="72" text-anchor="middle" class="t-title">Container</text>
        <text x="442" y="92" text-anchor="middle" class="t-mono">10.10.0.0/16</text>
        <text x="442" y="112" text-anchor="middle" class="t-sub">Site or region block</text>

        <rect x="545" y="45" width="155" height="82" rx="10" class="box-highlight" />
        <text x="622" y="72" text-anchor="middle" class="t-title">Subnet</text>
        <text x="622" y="92" text-anchor="middle" class="t-mono">10.10.20.0/24</text>
        <text x="622" y="112" text-anchor="middle" class="t-sub">Broadcast domain</text>

        <!-- Layer 2 VLAN -->
        <rect x="730" y="45" width="110" height="82" rx="10" class="box-accent" />
        <text x="785" y="72" text-anchor="middle" class="t-badge">LAYER 2</text>
        <text x="785" y="92" text-anchor="middle" class="t-title">VLAN 20</text>
        <text x="785" y="112" text-anchor="middle" class="t-sub">802.1Q domain</text>

        <!-- Arrows top row -->
        <path d="M 165 86 L 192 86" class="line" marker-end="url(#ipam-arrow)" />
        <path d="M 340 86 L 367 86" class="line" marker-end="url(#ipam-arrow)" />
        <path d="M 515 86 L 542 86" class="line" marker-end="url(#ipam-arrow)" />
        <path d="M 700 86 L 727 86" class="line-accent" marker-end="url(#ipam-arrow-muted)" />

        <!-- Down to DHCP -->
        <path d="M 622 127 L 622 172" class="line" marker-end="url(#ipam-arrow)" />

        <text x="20" y="170" class="t-section">DHCP SERVING &amp; ADDRESS ACCOUNTING</text>

        <rect x="515" y="176" width="215" height="72" rx="10" class="box-primary" />
        <text x="622" y="203" text-anchor="middle" class="t-title">DHCP Scope</text>
        <text x="622" y="222" text-anchor="middle" class="t-sub">Bound to 1 subnet + 1 HA cluster</text>
        <text x="622" y="238" text-anchor="middle" class="t-sub">Attaches Option Templates &amp; Options</text>

        <rect x="260" y="176" width="215" height="72" rx="10" class="box-card" />
        <text x="367" y="203" text-anchor="middle" class="t-title">DHCP Pool(s)</text>
        <text x="367" y="222" text-anchor="middle" class="t-mono">10.10.20.50 – .200</text>
        <text x="367" y="238" text-anchor="middle" class="t-sub">Dynamic range + priority order</text>

        <rect x="20" y="176" width="205" height="72" rx="10" class="box-card" />
        <text x="122" y="203" text-anchor="middle" class="t-title">Leases &amp; Reservations</text>
        <text x="122" y="222" text-anchor="middle" class="t-sub">Free · Assigned · Reserved</text>
        <text x="122" y="238" text-anchor="middle" class="t-sub">Abandoned (conflict protection)</text>

        <path d="M 515 212 L 478 212" class="line" marker-end="url(#ipam-arrow)" />
        <path d="M 260 212 L 228 212" class="line" marker-end="url(#ipam-arrow)" />

        <!-- Subnet Math Bar -->
        <rect x="20" y="272" width="820" height="44" rx="8" class="box-muted" />
        <text x="36" y="299" class="t-sub">
          <tspan font-weight="700" fill="var(--text-primary)">Subnet Address Accounting:</tspan>
          Total (/24 = 256) = Network &amp; Broadcast (2) + Static outside pools (103) + DHCP Pool total (151)
        </text>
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
      .t-section {
        fill: var(--text-secondary);
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.06em;
      }
      .box-card, .box-muted {
        fill: var(--bg-primary);
        stroke: var(--border-color);
        stroke-width: 1.5;
      }
      .box-primary {
        fill: var(--bg-primary);
        stroke: var(--primary-color);
        stroke-width: 2;
      }
      .box-highlight {
        fill: var(--bg-highlight);
        stroke: var(--primary-color);
        stroke-width: 1.5;
      }
      .box-accent {
        fill: color-mix(in srgb, var(--accent-color) 14%, var(--bg-primary));
        stroke: var(--accent-color);
        stroke-width: 1.5;
      }
      .t-title {
        fill: var(--text-primary);
        font-size: 13px;
        font-weight: 700;
      }
      .t-sub {
        fill: var(--text-secondary);
        font-size: 11px;
      }
      .t-badge {
        fill: var(--accent-color);
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.05em;
      }
      .t-mono {
        fill: var(--text-primary);
        font-size: 12px;
        font-family: 'SFMono-Regular', Consolas, monospace;
        font-weight: 600;
      }
      .line {
        fill: none;
        stroke: var(--primary-color);
        stroke-width: 1.8;
      }
      .line-accent {
        fill: none;
        stroke: var(--accent-color);
        stroke-width: 1.8;
      }
    `,
  ],
})
export class IpamHierarchyDiagramComponent {}
