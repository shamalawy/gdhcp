import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-architecture-diagram',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="diagram-frame">
      <svg viewBox="0 0 860 360" role="img" aria-labelledby="arch-title arch-desc" class="diagram-svg">
        <title id="arch-title">gdhcp single-binary HA architecture</title>
        <desc id="arch-desc">
          DHCP clients and relay agents talk to an active Primary gdhcp node holding the cluster VIP, backed by PostgreSQL as the single source of truth alongside Web UI, CLI, and Prometheus monitoring.
        </desc>
        <defs>
          <marker id="arch-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--text-secondary)" />
          </marker>
          <marker id="arch-arrow-primary" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--primary-color)" />
          </marker>
        </defs>

        <!-- Clients & Relays -->
        <rect x="20" y="45" width="185" height="90" rx="10" class="box-muted" />
        <text x="112" y="75" text-anchor="middle" class="t-title">DHCP Clients</text>
        <text x="112" y="96" text-anchor="middle" class="t-sub">Broadcast DISCOVER /</text>
        <text x="112" y="114" text-anchor="middle" class="t-sub">REQUEST (UDP 67/68)</text>

        <rect x="20" y="195" width="185" height="90" rx="10" class="box-muted" />
        <text x="112" y="225" text-anchor="middle" class="t-title">DHCP Relay Agents</text>
        <text x="112" y="246" text-anchor="middle" class="t-sub">L3 VLANs + Option 82</text>
        <text x="112" y="264" text-anchor="middle" class="t-sub">(Circuit / Remote ID)</text>

        <!-- Cluster VIP pill -->
        <rect x="255" y="128" width="105" height="72" rx="10" class="box-accent" />
        <text x="307" y="156" text-anchor="middle" class="t-badge">CLUSTER VIP</text>
        <text x="307" y="176" text-anchor="middle" class="t-mono">10.10.10.254</text>
        <text x="307" y="191" text-anchor="middle" class="t-sub">Netlink + GARP</text>

        <!-- Primary Node -->
        <rect x="405" y="30" width="215" height="125" rx="12" class="box-primary" />
        <rect x="530" y="42" width="76" height="22" rx="11" class="pill-ok" />
        <text x="568" y="57" text-anchor="middle" class="t-pill-ok">PRIMARY</text>
        <text x="422" y="58" class="t-title">gdhcp Node 1</text>
        <text x="422" y="84" class="t-sub">• DHCPv4 Engine (UDP + AF_PACKET)</text>
        <text x="422" y="104" class="t-sub">• REST API + Embedded Web UI</text>
        <text x="422" y="124" class="t-sub">• SSE Live Stream + Prometheus</text>
        <text x="422" y="142" class="t-sub">• Holds Cluster VIP</text>

        <!-- Standby Node -->
        <rect x="405" y="185" width="215" height="115" rx="12" class="box-card" />
        <rect x="530" y="197" width="76" height="22" rx="11" class="pill-neutral" />
        <text x="568" y="212" text-anchor="middle" class="t-pill-neutral">STANDBY</text>
        <text x="422" y="213" class="t-title">gdhcp Node 2</text>
        <text x="422" y="238" class="t-sub">• API + Web UI always active</text>
        <text x="422" y="258" class="t-sub">• Heartbeat &amp; Election loop</text>
        <text x="422" y="278" class="t-sub">• Takes VIP in seconds on failure</text>

        <!-- PostgreSQL -->
        <rect x="665" y="65" width="175" height="130" rx="12" class="box-highlight" />
        <text x="752" y="96" text-anchor="middle" class="t-title">PostgreSQL</text>
        <text x="752" y="116" text-anchor="middle" class="t-sub">Single Source of Truth</text>
        <text x="752" y="140" text-anchor="middle" class="t-sub">Leases · IPAM · Options</text>
        <text x="752" y="158" text-anchor="middle" class="t-sub">Reservations · HA State</text>
        <text x="752" y="176" text-anchor="middle" class="t-sub">LISTEN/NOTIFY Config Sync</text>

        <!-- Operators / Monitoring -->
        <rect x="665" y="220" width="175" height="90" rx="10" class="box-muted" />
        <text x="752" y="248" text-anchor="middle" class="t-title">Operators &amp; Tools</text>
        <text x="752" y="269" text-anchor="middle" class="t-sub">Web UI · gdhcp CLI</text>
        <text x="752" y="287" text-anchor="middle" class="t-sub">REST API · /metrics</text>

        <!-- Arrows -->
        <path d="M 205 90 L 252 152" class="line" marker-end="url(#arch-arrow)" />
        <path d="M 205 240 L 252 178" class="line" marker-end="url(#arch-arrow)" />
        <path d="M 360 155 L 402 105" class="line-primary" marker-end="url(#arch-arrow-primary)" />
        <path d="M 360 175 L 402 225" class="line-dashed" marker-end="url(#arch-arrow)" />
        <path d="M 620 96 L 662 115" class="line-primary" marker-end="url(#arch-arrow-primary)" />
        <path d="M 620 235 L 662 162" class="line" marker-end="url(#arch-arrow)" />
        <path d="M 665 265 L 622 250" class="line" marker-end="url(#arch-arrow)" />
        <path d="M 665 250 L 622 135" class="line" marker-end="url(#arch-arrow)" />

        <!-- Footer caption inside SVG -->
        <text x="430" y="340" text-anchor="middle" class="t-caption">
          Zero local lease files · Zero keepalived/VRRP · Atomic SQL allocation across nodes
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
      .box-muted {
        fill: var(--bg-primary);
        stroke: var(--border-color);
        stroke-width: 1.5;
      }
      .box-card {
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
      .pill-ok {
        fill: color-mix(in srgb, var(--status-ok) 18%, transparent);
      }
      .pill-neutral {
        fill: var(--bg-secondary);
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
      .t-pill-ok {
        fill: var(--status-ok);
        font-size: 10px;
        font-weight: 700;
      }
      .t-pill-neutral {
        fill: var(--text-secondary);
        font-size: 10px;
        font-weight: 700;
      }
      .t-caption {
        fill: var(--text-secondary);
        font-size: 11px;
        font-style: italic;
      }
      .line {
        fill: none;
        stroke: var(--text-secondary);
        stroke-width: 1.5;
      }
      .line-primary {
        fill: none;
        stroke: var(--primary-color);
        stroke-width: 2;
      }
      .line-dashed {
        fill: none;
        stroke: var(--text-secondary);
        stroke-width: 1.5;
        stroke-dasharray: 5 4;
      }
    `,
  ],
})
export class ArchitectureDiagramComponent {}
