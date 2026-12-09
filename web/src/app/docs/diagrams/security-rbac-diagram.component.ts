import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-security-rbac-diagram',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="diagram-frame">
      <svg viewBox="0 0 860 280" role="img" aria-labelledby="sec-title sec-desc" class="diagram-svg">
        <title id="sec-title">Authentication, RBAC, and audit logging pipeline</title>
        <desc id="sec-desc">
          Requests enter via JWT sessions or SHA-256 hashed gdhcp_ API tokens, pass live user active/role verification, route through three RBAC tiers (Admin, Operator, Viewer), and record mutations with secret redaction to the admin-only audit log.
        </desc>
        <defs>
          <marker id="sec-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--primary-color)" />
          </marker>
        </defs>

        <!-- Auth column -->
        <rect x="20" y="24" width="215" height="95" rx="10" class="box-primary" />
        <text x="127" y="52" text-anchor="middle" class="t-title">Web / CLI Session</text>
        <text x="127" y="72" text-anchor="middle" class="t-sub">POST /auth/login (rate-limited)</text>
        <text x="127" y="90" text-anchor="middle" class="t-sub">JWT + Rotating Refresh Token</text>
        <text x="127" y="106" text-anchor="middle" class="t-sub">Live DB active/role check</text>

        <rect x="20" y="148" width="215" height="95" rx="10" class="box-card" />
        <text x="127" y="176" text-anchor="middle" class="t-title">Automation / CI</text>
        <text x="127" y="196" text-anchor="middle" class="t-mono">gdhcp_&lt;random&gt;</text>
        <text x="127" y="214" text-anchor="middle" class="t-sub">Stored as SHA-256 hash only</text>
        <text x="127" y="230" text-anchor="middle" class="t-sub">Optional expiry + instant revoke</text>

        <!-- RBAC tiers -->
        <rect x="285" y="24" width="305" height="62" rx="8" class="box-highlight" />
        <text x="303" y="49" class="t-title">Admin</text>
        <text x="303" y="69" class="t-sub">Full access: users, tokens, HA clusters, audit log, settings</text>

        <rect x="285" y="102" width="305" height="62" rx="8" class="box-accent" />
        <text x="303" y="127" class="t-title">Operator</text>
        <text x="303" y="147" class="t-sub">Day-to-day IPAM &amp; DHCP CRUD (VRFs, scopes, leases, options)</text>

        <rect x="285" y="180" width="305" height="62" rx="8" class="box-card" />
        <text x="303" y="205" class="t-title">Viewer</text>
        <text x="303" y="225" class="t-sub">Read-only GET access (excludes admin audit/config/users)</text>

        <!-- Audit & Hardening -->
        <rect x="635" y="24" width="205" height="218" rx="10" class="box-card" />
        <text x="737" y="54" text-anchor="middle" class="t-title">Security Controls</text>
        <text x="652" y="84" class="t-sub">• Audit log on every mutation</text>
        <text x="652" y="106" class="t-sub">• Passwords &amp; secrets redacted</text>
        <text x="652" y="128" class="t-sub">• Default admin warning banner</text>
        <text x="652" y="150" class="t-sub">• Self-lockout &amp; last-admin guard</text>
        <text x="652" y="172" class="t-sub">• CSP, X-Frame-Options: DENY</text>
        <text x="652" y="194" class="t-sub">• Allowlisted CORS + TLS/HSTS</text>
        <text x="652" y="216" class="t-sub">• Private-IP metrics guard</text>

        <path d="M 235 72 L 282 56" class="line" marker-end="url(#sec-arrow)" />
        <path d="M 235 80 L 282 132" class="line" marker-end="url(#sec-arrow)" />
        <path d="M 235 195 L 282 142" class="line" marker-end="url(#sec-arrow)" />
        <path d="M 235 205 L 282 211" class="line" marker-end="url(#sec-arrow)" />
        <path d="M 590 55 L 632 55" class="line" marker-end="url(#sec-arrow)" />
        <path d="M 590 133 L 632 133" class="line" marker-end="url(#sec-arrow)" />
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
        fill: color-mix(in srgb, var(--accent-color) 12%, var(--bg-primary));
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
    `,
  ],
})
export class SecurityRbacDiagramComponent {}
