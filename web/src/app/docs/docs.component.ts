import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';

import { AuthService } from '../auth/auth.service';
import { ChangePasswordDialogComponent } from '../auth/change-password-dialog.component';
import { PageHeaderComponent } from '../shared/components/page-header/page-header.component';
import { ArchitectureDiagramComponent } from './diagrams/architecture-diagram.component';
import { IpamHierarchyDiagramComponent } from './diagrams/ipam-hierarchy-diagram.component';
import { DoraOptionsDiagramComponent } from './diagrams/dora-options-diagram.component';
import { HaFailoverDiagramComponent } from './diagrams/ha-failover-diagram.component';
import { SecurityRbacDiagramComponent } from './diagrams/security-rbac-diagram.component';

type TopicId = 'quickstart' | 'architecture' | 'ipam' | 'dhcp' | 'ha' | 'security' | 'cli';

interface TopicMeta {
  id: TopicId;
  label: string;
  icon: string;
  keywords: string;
}

const TOPICS: TopicMeta[] = [
  { id: 'quickstart', label: 'Quick Start', icon: 'rocket_launch', keywords: 'start setup checklist password vrf scope' },
  { id: 'architecture', label: 'Architecture', icon: 'account_tree', keywords: 'postgres single binary vip relay metrics sse' },
  { id: 'ipam', label: 'IPAM & VLANs', icon: 'lan', keywords: 'vrf aggregate container subnet vlan utilization math' },
  { id: 'dhcp', label: 'DHCP, Options & Leases', icon: 'dns', keywords: 'dora reservation pin bulk options template precedence' },
  { id: 'ha', label: 'High Availability', icon: 'hub', keywords: 'cluster failover heartbeat ttl election vip garp' },
  { id: 'security', label: 'Security & RBAC', icon: 'shield', keywords: 'password rbac admin operator viewer tokens audit tls' },
  { id: 'cli', label: 'CLI & Troubleshooting', icon: 'terminal', keywords: 'cli commands flags login debug logs offer nak' },
];

const HA_CONFIG_SNIPPET = `ha:
  enabled: true
  cluster_id: "<cluster-uuid-from-ui>"
  server_id: "dhcp-node-1"
  node_id: 1          # unique integer per node; lowest wins ties
  vip_address: "10.10.10.254/24"
  vip_interface: "eth0"`;

const CLI_SNIPPET = `# Sign in and store a session token (~/.gdhcp.yaml, mode 0600)
gdhcp login --server http://localhost:8080 --username admin

# Rotate your own password immediately
gdhcp password

# Inspect IPAM, scopes, and live leases
gdhcp vrf list
gdhcp prefix tree --vrf-id <vrf-id>
gdhcp scope list
gdhcp lease list --status assigned

# Pin an active lease as a reservation or force failover
gdhcp ha status --cluster-id <cluster-id>
gdhcp ha failover --cluster-id <cluster-id> --target <server-id>`;

@Component({
  selector: 'app-docs',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    PageHeaderComponent,
    ArchitectureDiagramComponent,
    IpamHierarchyDiagramComponent,
    DoraOptionsDiagramComponent,
    HaFailoverDiagramComponent,
    SecurityRbacDiagramComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Operator Guide & Architecture">
      <a mat-stroked-button routerLink="/dashboard">
        <mat-icon>dashboard</mat-icon>
        Back to Dashboard
      </a>
    </app-page-header>

    <div class="docs-layout">
      <aside class="docs-nav gdhcp-card" aria-label="Guide topics">
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="topic-filter">
          <mat-icon matPrefix>search</mat-icon>
          <input matInput placeholder="Filter topics…" [ngModel]="filter()" (ngModelChange)="filter.set($event)" />
        </mat-form-field>

        <nav class="topic-list">
          @for (t of visibleTopics(); track t.id) {
            <button
              type="button"
              class="topic-btn"
              [class.active]="activeTopic() === t.id"
              (click)="selectTopic(t.id)"
            >
              <mat-icon>{{ t.icon }}</mat-icon>
              <span>{{ t.label }}</span>
            </button>
          }
        </nav>
      </aside>

      <div class="docs-content">
        @if (showSection('quickstart')) {
          <section id="sec-quickstart" class="doc-section gdhcp-card">
            <div class="sec-header">
              <mat-icon>rocket_launch</mat-icon>
              <div>
                <h2>1. Day-1 Quick Start</h2>
                <p class="sec-lead">Go from a fresh install to serving redundant DHCPv4 leases in five straightforward steps.</p>
              </div>
            </div>

            <div class="checklist">
              <div class="check-item">
                <span class="step-badge">1</span>
                <div>
                  <strong>Secure the default admin account</strong>
                  <p>Fresh databases seed <code class="gdhcp-mono">admin</code> / <code class="gdhcp-mono">admin</code>. Change your password right away using the user menu or the button below, then create dedicated <code class="gdhcp-mono">operator</code> and <code class="gdhcp-mono">viewer</code> accounts for your team.</p>
                  <div class="action-links">
                    <button mat-stroked-button type="button" (click)="openChangePassword()">Change my password</button>
                    @if (isAdmin()) {
                      <a mat-stroked-button routerLink="/admin/users">Manage users</a>
                    }
                  </div>
                </div>
              </div>

              <div class="check-item">
                <span class="step-badge">2</span>
                <div>
                  <strong>Plan your address space in IPAM</strong>
                  <p>Open <strong>IPAM</strong> to create or inspect a VRF (Layer-3 isolation), add an Aggregate (<code class="gdhcp-mono">10.0.0.0/8</code>) or Container (<code class="gdhcp-mono">10.10.0.0/16</code>), and carve out <code class="gdhcp-mono">subnet</code> prefixes. Optionally link each subnet to an 802.1Q <strong>VLAN</strong>.</p>
                  <div class="action-links">
                    <a mat-stroked-button routerLink="/ipam">Open IPAM</a>
                    <a mat-stroked-button routerLink="/ipam/vlans">Open VLANs</a>
                  </div>
                </div>
              </div>

              <div class="check-item">
                <span class="step-badge">3</span>
                <div>
                  <strong>Create an HA Cluster (even for a single node)</strong>
                  <p>Every DHCP scope binds to a cluster. Create a cluster under <strong>Clusters</strong>—add a VIP address and interface if you plan to run two or more nodes.</p>
                  <div class="action-links">
                    <a mat-stroked-button routerLink="/ha">Open Clusters</a>
                  </div>
                </div>
              </div>

              <div class="check-item">
                <span class="step-badge">4</span>
                <div>
                  <strong>Create Option Templates &amp; DHCP Scopes</strong>
                  <p>Bundle shared options (DNS servers, Domain Name, NTP) into a <strong>Template</strong>, then create a <strong>Scope</strong> on any IPAM subnet, define one or more address <strong>Pools</strong>, and attach your template.</p>
                  <div class="action-links">
                    <a mat-stroked-button routerLink="/dhcp/templates">Templates</a>
                    <a mat-stroked-button routerLink="/dhcp/scopes">Scopes</a>
                    <a mat-stroked-button routerLink="/dhcp/options">Option Catalog</a>
                  </div>
                </div>
              </div>

              <div class="check-item">
                <span class="step-badge">5</span>
                <div>
                  <strong>Monitor leases, telemetry, and audit trail</strong>
                  <p>Watch live DORA counters on the <strong>Dashboard</strong>, search or pin leases in <strong>Leases</strong>, and review every configuration change in <strong>Admin → Audit log</strong>.</p>
                  <div class="action-links">
                    <a mat-stroked-button routerLink="/dhcp/leases">View Leases</a>
                    @if (isAdmin()) {
                      <a mat-stroked-button routerLink="/admin/audit">Audit Log</a>
                    }
                  </div>
                </div>
              </div>
            </div>
          </section>
        }

        @if (showSection('architecture')) {
          <section id="sec-architecture" class="doc-section gdhcp-card">
            <div class="sec-header">
              <mat-icon>account_tree</mat-icon>
              <div>
                <h2>2. System Architecture</h2>
                <p class="sec-lead">One static Go binary with PostgreSQL as the single source of truth—no local lease files, no keepalived, and no split-brain sync scripts.</p>
              </div>
            </div>

            <app-architecture-diagram />

            <div class="info-grid">
              <div class="info-box">
                <h3>Stateless Nodes, Shared Truth</h3>
                <p>Every lease, reservation, option, and heartbeat lives in PostgreSQL. Any node can answer API or UI requests at any time, while only the elected <strong>PRIMARY</strong> node holds the VIP and answers DHCP broadcasts.</p>
              </div>
              <div class="info-box">
                <h3>Real-Time Propagation</h3>
                <p>Writing a scope, pool, or option fires PostgreSQL <code class="gdhcp-mono">LISTEN/NOTIFY</code> so all standby nodes invalidate their option cache immediately without needing a service restart.</p>
              </div>
              <div class="info-box">
                <h3>Observability Built In</h3>
                <p>Live updates stream over SSE (<code class="gdhcp-mono">/api/v1/events</code>), and Prometheus counters expose DHCP transaction rates, DB pool saturation, and HA heartbeat latency on <code class="gdhcp-mono">/metrics</code>.</p>
              </div>
            </div>
          </section>
        }

        @if (showSection('ipam')) {
          <section id="sec-ipam" class="doc-section gdhcp-card">
            <div class="sec-header">
              <mat-icon>lan</mat-icon>
              <div>
                <h2>3. IPAM, VRFs, Prefixes &amp; VLANs</h2>
                <p class="sec-lead">IPAM is the spine of gdhcp: DHCP scopes always live on an IPAM subnet so inventory and live leases never drift apart.</p>
              </div>
            </div>

            <app-ipam-hierarchy-diagram />

            <table class="doc-table">
              <thead>
                <tr>
                  <th>Concept</th>
                  <th>Purpose</th>
                  <th>Rules &amp; Tips</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>VRF</strong></td>
                  <td>Isolated Layer-3 routing domain.</td>
                  <td>Allows overlapping space (e.g. <code class="gdhcp-mono">10.0.0.0/8</code> in two customer or lab VRFs).</td>
                </tr>
                <tr>
                  <td><strong>Aggregate</strong></td>
                  <td>Top-level supernet block.</td>
                  <td>Represents your RIR or RFC1918 root allocation; tracks allocated child space.</td>
                </tr>
                <tr>
                  <td><strong>Container</strong></td>
                  <td>Regional, campus, or site grouping.</td>
                  <td>Automatically nests under its parent CIDR; offers a <em>Find next available subnet</em> helper.</td>
                </tr>
                <tr>
                  <td><strong>Subnet</strong></td>
                  <td>Leaf Layer-3 broadcast domain.</td>
                  <td>Only <code class="gdhcp-mono">subnet</code> prefixes can host a DHCP scope and bind to an 802.1Q VLAN.</td>
                </tr>
                <tr>
                  <td><strong>VLAN</strong></td>
                  <td>Layer-2 broadcast domain (1–4094).</td>
                  <td>Track which VLANs serve which subnets across VRFs; organize duplicate IDs using VLAN Groups.</td>
                </tr>
              </tbody>
            </table>

            <div class="callout">
              <mat-icon>calculate</mat-icon>
              <div>
                <strong>Honest Subnet Utilization Math:</strong> Subnet capacity counts the entire subnet (<code class="gdhcp-mono">network + broadcast</code> + static space outside pools + DHCP pool addresses). Narrowing a DHCP pool never artificially inflates subnet utilization, and an address that is both reserved and actively leased is counted once—never double-counted.
              </div>
            </div>
          </section>
        }

        @if (showSection('dhcp')) {
          <section id="sec-dhcp" class="doc-section gdhcp-card">
            <div class="sec-header">
              <mat-icon>dns</mat-icon>
              <div>
                <h2>4. DHCP Engine, Options &amp; Leases</h2>
                <p class="sec-lead">Concurrent-safe address allocation, seven reservation matching keys, and predictable option inheritance.</p>
              </div>
            </div>

            <app-dora-options-diagram />

            <div class="two-col">
              <div class="info-box">
                <h3>Reservation Matching Precedence</h3>
                <p>When a client sends <code class="gdhcp-mono">DISCOVER</code>, gdhcp checks enabled reservations in strict deterministic order:</p>
                <ol class="compact-list">
                  <li><strong>MAC address</strong> (<code class="gdhcp-mono">mac:...</code>)</li>
                  <li><strong>Client Identifier</strong> — Option 61 (<code class="gdhcp-mono">client_id:...</code>)</li>
                  <li><strong>Circuit ID</strong> — Option 82 sub-option 1</li>
                  <li><strong>Remote ID</strong> — Option 82 sub-option 2</li>
                  <li><strong>Hostname</strong> — Option 12</li>
                  <li><strong>Vendor Class</strong> — Option 60</li>
                  <li><strong>User Class</strong> — Option 77</li>
                </ol>
              </div>
              <div class="info-box">
                <h3>Address Lifecycle &amp; Pinning</h3>
                <ul class="compact-list">
                  <li><strong>Free:</strong> Available in a pool (or expired/released and eligible for reclaim).</li>
                  <li><strong>Assigned:</strong> Actively leased by a client; renews automatically on <code class="gdhcp-mono">REQUEST</code>.</li>
                  <li><strong>Reserved:</strong> Pinned to a client identifier—takes immediate visual precedence over dynamic state.</li>
                  <li><strong>Abandoned:</strong> Marked conflicted after a client <code class="gdhcp-mono">DECLINE</code> or operator action; held back from immediate reassignment.</li>
                </ul>
                <p class="tip">Tip: Click the <strong>Pin</strong> icon on any active lease to convert it into a reservation in one click.</p>
              </div>
            </div>
          </section>
        }

        @if (showSection('ha')) {
          <section id="sec-ha" class="doc-section gdhcp-card">
            <div class="sec-header">
              <mat-icon>hub</mat-icon>
              <div>
                <h2>5. High Availability &amp; Failover</h2>
                <p class="sec-lead">PostgreSQL-coordinated leader election with Linux netlink VIP assignment and Gratuitous ARP.</p>
              </div>
            </div>

            <app-ha-failover-diagram />

            <div class="code-block">
              <div class="code-header">
                <span>Example HA node configuration (<code class="gdhcp-mono">config.yaml</code>)</span>
                <button mat-button type="button" (click)="copySnippet(haSnippet, 'HA config copied')">
                  <mat-icon>content_copy</mat-icon>
                  Copy
                </button>
              </div>
              <pre class="gdhcp-mono">{{ haSnippet }}</pre>
            </div>

            <div class="callout">
              <mat-icon>info</mat-icon>
              <div>
                <strong>Requirements for VIP Failover:</strong> All nodes in the same cluster must share the same PostgreSQL database and <code class="gdhcp-mono">server.jwt_secret</code>, run on the same Layer-2 broadcast domain as the VIP, and grant <code class="gdhcp-mono">CAP_NET_ADMIN</code> + <code class="gdhcp-mono">CAP_NET_RAW</code> (already configured in the systemd unit and Docker Compose stack).
              </div>
            </div>
          </section>
        }

        @if (showSection('security')) {
          <section id="sec-security" class="doc-section gdhcp-card">
            <div class="sec-header">
              <mat-icon>shield</mat-icon>
              <div>
                <h2>6. Security, Passwords &amp; Access Control</h2>
                <p class="sec-lead">Least-privilege roles, hashed API tokens, live session enforcement, and full auditability.</p>
              </div>
            </div>

            <app-security-rbac-diagram />

            <table class="doc-table">
              <thead>
                <tr>
                  <th>Capability</th>
                  <th>Admin</th>
                  <th>Operator</th>
                  <th>Viewer</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>View Dashboard, IPAM, Scopes, Leases, Clusters, Docs</td>
                  <td>Yes</td>
                  <td>Yes</td>
                  <td>Yes</td>
                </tr>
                <tr>
                  <td>Create / edit / delete VRFs, Prefixes, VLANs, Scopes, Pools, Options, Templates</td>
                  <td>Yes</td>
                  <td>Yes</td>
                  <td>No</td>
                </tr>
                <tr>
                  <td>Pin, renew, release, abandon, or delete DHCP leases</td>
                  <td>Yes</td>
                  <td>Yes</td>
                  <td>No</td>
                </tr>
                <tr>
                  <td>Create / edit / delete HA Clusters, register servers, trigger failover</td>
                  <td>Yes</td>
                  <td>No</td>
                  <td>No</td>
                </tr>
                <tr>
                  <td>Manage Users, Reset Passwords, Issue/Revoke API Tokens</td>
                  <td>Yes</td>
                  <td>No</td>
                  <td>No</td>
                </tr>
                <tr>
                  <td>View Audit Log &amp; Running Server Configuration</td>
                  <td>Yes</td>
                  <td>No</td>
                  <td>No</td>
                </tr>
                <tr>
                  <td>Change own password (<code class="gdhcp-mono">POST /api/v1/auth/change-password</code>)</td>
                  <td>Yes</td>
                  <td>Yes</td>
                  <td>Yes</td>
                </tr>
              </tbody>
            </table>

            <div class="callout warn">
              <mat-icon>security</mat-icon>
              <div>
                <strong>Hardening Checklist:</strong> Always enable TLS (or place gdhcp behind a TLS reverse proxy), restrict <code class="gdhcp-mono">server.api_addr</code> to management subnets, set an explicit <code class="gdhcp-mono">server.jwt_secret</code> across HA nodes, use <code class="gdhcp-mono">sslmode=require</code> for remote PostgreSQL, and enable DHCP snooping on access switches.
              </div>
            </div>
          </section>
        }

        @if (showSection('cli')) {
          <section id="sec-cli" class="doc-section gdhcp-card">
            <div class="sec-header">
              <mat-icon>terminal</mat-icon>
              <div>
                <h2>7. CLI Cheatsheet &amp; Troubleshooting</h2>
                <p class="sec-lead">The <code class="gdhcp-mono">gdhcp</code> binary doubles as both the server daemon and a full REST CLI client.</p>
              </div>
            </div>

            <div class="code-block">
              <div class="code-header">
                <span>Common CLI commands (<code class="gdhcp-mono">--output json|yaml|table</code> supported everywhere)</span>
                <button mat-button type="button" (click)="copySnippet(cliSnippet, 'CLI commands copied')">
                  <mat-icon>content_copy</mat-icon>
                  Copy
                </button>
              </div>
              <pre class="gdhcp-mono">{{ cliSnippet }}</pre>
            </div>

            <table class="doc-table">
              <thead>
                <tr>
                  <th>Symptom</th>
                  <th>Likely Cause</th>
                  <th>How to Fix</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Clients send DISCOVER but receive no OFFER</td>
                  <td><code class="gdhcp-mono">dhcp.interfaces</code> empty, scope disabled, or node is STANDBY.</td>
                  <td>Check <strong>Admin → Server settings</strong> for bound interfaces, confirm scope is enabled, and verify this node is <strong>PRIMARY</strong> in <strong>Clusters</strong>.</td>
                </tr>
                <tr>
                  <td>Pool exhausted (<code class="gdhcp-mono">no_leases</code> counter rising)</td>
                  <td>All pool IPs are assigned, reserved, or abandoned.</td>
                  <td>Expand the pool range, release stale leases, or inspect abandoned addresses in <strong>DHCP → Leases</strong>.</td>
                </tr>
                <tr>
                  <td>VIP did not move after failover</td>
                  <td>Missing <code class="gdhcp-mono">CAP_NET_ADMIN</code> / <code class="gdhcp-mono">CAP_NET_RAW</code> capability or wrong interface name.</td>
                  <td>Verify systemd/Docker capabilities and confirm <code class="gdhcp-mono">vip_interface</code> matches the host NIC (<code class="gdhcp-mono">ip link</code>).</td>
                </tr>
                <tr>
                  <td>Signed-in user keeps getting 401</td>
                  <td>Account deactivated by an admin or mismatched <code class="gdhcp-mono">jwt_secret</code> across nodes.</td>
                  <td>Check account status in <strong>Admin → Users</strong> and verify all nodes share the same <code class="gdhcp-mono">server.jwt_secret</code>.</td>
                </tr>
              </tbody>
            </table>
          </section>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .docs-layout {
        display: grid;
        grid-template-columns: 240px 1fr;
        gap: 16px;
        align-items: start;
      }

      .docs-nav {
        position: sticky;
        top: 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px;
      }

      .topic-filter {
        width: 100%;
      }

      .topic-list {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .topic-btn {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--text-secondary);
        font: inherit;
        font-size: 13px;
        font-weight: 500;
        text-align: left;
        padding: 8px 10px;
        cursor: pointer;
      }

      .topic-btn:hover {
        background: var(--hover-bg);
        color: var(--text-primary);
      }

      .topic-btn.active {
        background: var(--active-bg);
        color: var(--primary-color);
        font-weight: 600;
      }

      .topic-btn mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
        flex: 0 0 auto;
      }

      .docs-content {
        display: flex;
        flex-direction: column;
        gap: 16px;
        min-width: 0;
      }

      .doc-section {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .sec-header {
        display: flex;
        align-items: flex-start;
        gap: 12px;
      }

      .sec-header mat-icon {
        color: var(--primary-color);
        margin-top: 2px;
        flex: 0 0 auto;
      }

      .sec-header h2 {
        margin: 0;
        font-size: 17px;
        font-weight: 600;
      }

      .sec-lead {
        margin: 2px 0 0;
        font-size: 13px;
        color: var(--text-secondary);
      }

      .checklist {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .check-item {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 12px;
        border: 1px solid var(--divider-color);
        border-radius: 8px;
        background: var(--bg-secondary);
      }

      .check-item p {
        margin: 4px 0 8px;
        font-size: 13px;
        color: var(--text-secondary);
      }

      .step-badge {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: var(--primary-color);
        color: #fff;
        font-size: 12px;
        font-weight: 700;
        flex: 0 0 auto;
        margin-top: 1px;
      }

      .action-links {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .info-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 12px;
      }

      .two-col {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 12px;
      }

      .info-box {
        padding: 12px;
        border: 1px solid var(--border-color);
        border-radius: 8px;
        background: var(--bg-secondary);
      }

      .info-box h3 {
        margin: 0 0 6px;
        font-size: 14px;
        font-weight: 600;
      }

      .info-box p {
        margin: 0 0 6px;
        font-size: 13px;
        color: var(--text-secondary);
      }

      .info-box p:last-child {
        margin-bottom: 0;
      }

      .compact-list {
        margin: 6px 0;
        padding-left: 18px;
        font-size: 13px;
        color: var(--text-secondary);
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .tip {
        margin-top: 8px !important;
        color: var(--text-primary) !important;
      }

      .doc-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }

      .doc-table th {
        text-align: left;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.03em;
        color: var(--text-secondary);
        border-bottom: 1px solid var(--border-color);
        padding: 8px;
      }

      .doc-table td {
        padding: 8px;
        border-bottom: 1px solid var(--divider-color);
        vertical-align: top;
      }

      .callout {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 12px;
        border-radius: 8px;
        background: var(--bg-highlight);
        font-size: 13px;
        color: var(--text-primary);
      }

      .callout mat-icon {
        color: var(--primary-color);
        flex: 0 0 auto;
        margin-top: 1px;
      }

      .callout.warn {
        background: color-mix(in srgb, var(--status-warn) 14%, var(--bg-primary));
        border: 1px solid color-mix(in srgb, var(--status-warn) 40%, var(--border-color));
      }

      .callout.warn mat-icon {
        color: var(--status-warn);
      }

      .code-block {
        border: 1px solid var(--border-color);
        border-radius: 8px;
        overflow: hidden;
        background: var(--bg-secondary);
      }

      .code-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 6px 12px;
        border-bottom: 1px solid var(--border-color);
        font-size: 12px;
        color: var(--text-secondary);
      }

      .code-block pre {
        margin: 0;
        padding: 12px;
        font-size: 12px;
        line-height: 1.5;
        overflow-x: auto;
        color: var(--text-primary);
      }

      @media (max-width: 960px) {
        .docs-layout {
          grid-template-columns: 1fr;
        }
        .docs-nav {
          position: static;
        }
        .topic-list {
          flex-direction: row;
          flex-wrap: wrap;
        }
        .topic-btn {
          width: auto;
        }
      }
    `,
  ],
})
export class DocsComponent {
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly isAdmin = this.auth.isAdmin;
  readonly haSnippet = HA_CONFIG_SNIPPET;
  readonly cliSnippet = CLI_SNIPPET;

  readonly filter = signal('');
  readonly activeTopic = signal<TopicId>('quickstart');

  readonly visibleTopics = computed(() => {
    const q = this.filter().trim().toLowerCase();
    if (!q) return TOPICS;
    return TOPICS.filter((t) => t.label.toLowerCase().includes(q) || t.keywords.includes(q));
  });

  showSection(id: TopicId): boolean {
    const q = this.filter().trim();
    if (!q) return true;
    return this.visibleTopics().some((t) => t.id === id);
  }

  selectTopic(id: TopicId): void {
    this.activeTopic.set(id);
    const el = document.getElementById(`sec-${id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  openChangePassword(): void {
    this.dialog.open(ChangePasswordDialogComponent, { width: '440px' });
  }

  copySnippet(text: string, label: string): void {
    navigator.clipboard?.writeText(text).then(
      () => this.snackBar.open(label, 'Dismiss', { duration: 2500 }),
      () => this.snackBar.open('Could not copy to clipboard', 'Dismiss', { duration: 2500 }),
    );
  }
}
