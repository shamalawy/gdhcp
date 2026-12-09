import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-ha-failover-diagram',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="diagram-frame">
      <svg viewBox="0 0 860 250" role="img" aria-labelledby="ha-title ha-desc" class="diagram-svg">
        <title id="ha-title">High-availability heartbeat and VIP failover lifecycle</title>
        <desc id="ha-desc">
          Primary writes heartbeats to PostgreSQL; if the heartbeat exceeds TTL, a healthy Standby wins an atomic database election, takes over the VIP via netlink, sends a gratuitous ARP, and begins serving DHCP.
        </desc>
        <defs>
          <marker id="ha-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--primary-color)" />
          </marker>
        </defs>

        <rect x="16" y="42" width="150" height="128" rx="10" class="box-ok" />
        <text x="91" y="72" text-anchor="middle" class="t-title">1. Steady State</text>
        <text x="91" y="96" text-anchor="middle" class="t-sub">Primary writes</text>
        <text x="91" y="114" text-anchor="middle" class="t-sub">heartbeat every 1s</text>
        <text x="91" y="138" text-anchor="middle" class="t-sub">Holds VIP &amp; serves</text>
        <text x="91" y="155" text-anchor="middle" class="t-sub">DHCP packets</text>

        <rect x="192" y="42" width="150" height="128" rx="10" class="box-warn" />
        <text x="267" y="72" text-anchor="middle" class="t-title">2. TTL Expiry</text>
        <text x="267" y="96" text-anchor="middle" class="t-sub">Primary stops or</text>
        <text x="267" y="114" text-anchor="middle" class="t-sub">loses DB access</text>
        <text x="267" y="138" text-anchor="middle" class="t-sub">Age &gt; TTL (e.g. 5s)</text>
        <text x="267" y="155" text-anchor="middle" class="t-sub">triggers election</text>

        <rect x="368" y="42" width="150" height="128" rx="10" class="box-highlight" />
        <text x="443" y="72" text-anchor="middle" class="t-title">3. SQL Election</text>
        <text x="443" y="96" text-anchor="middle" class="t-sub">Postgres row lock</text>
        <text x="443" y="114" text-anchor="middle" class="t-sub">elects lowest</text>
        <text x="443" y="138" text-anchor="middle" class="t-sub">healthy node_id</text>
        <text x="443" y="155" text-anchor="middle" class="t-sub">(single winner)</text>

        <rect x="544" y="42" width="150" height="128" rx="10" class="box-primary" />
        <text x="619" y="72" text-anchor="middle" class="t-title">4. VIP &amp; GARP</text>
        <text x="619" y="96" text-anchor="middle" class="t-sub">New Primary adds</text>
        <text x="619" y="114" text-anchor="middle" class="t-sub">VIP via netlink</text>
        <text x="619" y="138" text-anchor="middle" class="t-sub">Sends Gratuitous</text>
        <text x="619" y="155" text-anchor="middle" class="t-sub">ARP to switches</text>

        <rect x="720" y="42" width="124" height="128" rx="10" class="box-card" />
        <text x="782" y="72" text-anchor="middle" class="t-title">5. Fencing</text>
        <text x="782" y="96" text-anchor="middle" class="t-sub">Old node sees</text>
        <text x="782" y="114" text-anchor="middle" class="t-sub">role != PRIMARY,</text>
        <text x="782" y="138" text-anchor="middle" class="t-sub">drops VIP &amp;</text>
        <text x="782" y="155" text-anchor="middle" class="t-sub">stops DHCP</text>

        <path d="M 166 106 L 189 106" class="line" marker-end="url(#ha-arrow)" />
        <path d="M 342 106 L 365 106" class="line" marker-end="url(#ha-arrow)" />
        <path d="M 518 106 L 541 106" class="line" marker-end="url(#ha-arrow)" />
        <path d="M 694 106 L 717 106" class="line" marker-end="url(#ha-arrow)" />

        <text x="430" y="216" text-anchor="middle" class="t-caption">
          Manual failover triggers step 3 immediately with a brief 2–5s ARP refresh window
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
      .box-card {
        fill: var(--bg-primary);
        stroke: var(--border-color);
        stroke-width: 1.5;
      }
      .box-ok {
        fill: var(--bg-primary);
        stroke: var(--status-ok);
        stroke-width: 2;
      }
      .box-warn {
        fill: var(--bg-primary);
        stroke: var(--status-warn);
        stroke-width: 2;
      }
      .box-highlight {
        fill: var(--bg-highlight);
        stroke: var(--primary-color);
        stroke-width: 1.5;
      }
      .box-primary {
        fill: var(--bg-primary);
        stroke: var(--primary-color);
        stroke-width: 2;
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
      .t-caption {
        fill: var(--text-secondary);
        font-size: 11px;
        font-style: italic;
      }
      .line {
        fill: none;
        stroke: var(--primary-color);
        stroke-width: 1.8;
      }
    `,
  ],
})
export class HaFailoverDiagramComponent {}
