# gdhcp

High-availability DHCP server with integrated IPAM, single binary, Postgres-backed, zero local state.

gdhcp is a DHCPv4 server and IP address management platform for infrastructure that needs more than one DHCP node. It combines a full DHCPv4 engine, a REST API, an embedded web UI, and a CLI client in one static binary. Built on PostgreSQL as the single source of truth, gdhcp eliminates the operational complexity of distributed DHCP cluster state: no local lease files, no keepalived or VRRP daemons, no eventual consistency between nodes.

This is pre-1.0 software (v0.3.0). It is feature-complete, verified end-to-end against PostgreSQL, and covered by unit tests, though the REST API and database schema may still evolve before 1.0.

## Status

[![CI](https://github.com/shamalawy/gdhcp/actions/workflows/ci.yaml/badge.svg)](https://github.com/shamalawy/gdhcp/actions/workflows/ci.yaml)
[![Latest Release](https://img.shields.io/github/v/release/shamalawy/gdhcp)](https://github.com/shamalawy/gdhcp/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Go 1.26+](https://img.shields.io/badge/go-1.26+-00add8.svg)](https://golang.org/doc/devel/release#go1.26)

## Features

| Component | Capabilities |
|---|---|
| **DHCPv4 engine** | DISCOVER/OFFER/REQUEST/ACK, relay agent (option 82) support, per-VRF interface binding, atomic concurrent-safe lease allocation, reservation matching by seven client identifier types (MAC, client-ID, hostname, circuit-ID, remote-ID, vendor class, user class) |
| **IPAM** | Hierarchical prefix tree (aggregate → container → subnet), utilization tracking, tags and labels, global search, DHCP client rollup showing leases and reservations |
| **Option system** | Full IANA DHCPv4 option catalog (codes 1–254) with inheritance: global → template → scope → pool → reservation |
| **HA clustering** | Multi-node clusters with Postgres-backed heartbeat and leader election, VIP failover via netlink and gratuitous ARP, manual failover over CLI/API |
| **REST API** | JWT session auth + rotating refresh tokens, SHA-256 hashed API tokens, RBAC (`admin` / `operator` / `viewer`) with live user status enforcement, in-product password change & admin reset, snake_case JSON, live updates via SSE |
| **Web UI** | Angular 18 standalone components, light & dark themes, responsive mobile navigation, live dashboard with scope telemetry selector and DORA funnel, IPAM prefix tree & VLANs, DHCP scopes/pools/leases/reservations/templates/option catalog, HA status & manual failover, Admin tabs (Users, Tokens, Audit Log, Server Settings), default-password security banner, and built-in **Guide & Diagrams** (`/docs`) |
| **CLI** | Full-featured client over HTTP; same binary as the server. Subcommands: `vrf`, `prefix`, `vlan`, `scope`, `pool`, `lease`, `cluster`, `ha`, `user`, `password`, `search`, and more. |
| **Metrics** | Prometheus endpoint on a separate port; DHCP transaction counters, lease allocation contention, HA heartbeat/election latency, VIP failures, and Go/process/DB pool metrics. |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full design. The file [docs/AMENDMENTS.md](docs/AMENDMENTS.md) contains binding corrections to all documentation — where it conflicts with any other doc, it wins.

## Quickstart

The fastest way to try gdhcp is Docker Compose, which runs the server and PostgreSQL together on your local machine.

```bash
git clone https://github.com/shamalawy/gdhcp.git
cd gdhcp

cp deploy/docker/config.yaml.example deploy/docker/config.yaml
# Edit deploy/docker/config.yaml to review settings:
# - dhcp.interfaces starts empty (API/UI-only mode); add interface bindings to enable DHCP
# - server.jwt_secret is randomly generated at startup; set an explicit value for multi-node clusters

docker compose -f deploy/docker/docker-compose.yml up -d --build
docker compose -f deploy/docker/docker-compose.yml logs -f gdhcp_server
curl http://localhost:8080/api/v1/health
```

Then visit **http://localhost:8080** in your browser.

**Login**: username `admin`, password `admin`. See [First login security note](#security-note-default-credentials) below.

The Docker stack uses `network_mode: host` for real DHCP broadcast traffic and `CAP_NET_ADMIN`/`CAP_NET_RAW` for VIP failover. Both are already configured in `deploy/docker/docker-compose.yml`. For a two-node HA cluster in Docker, see [docs/deploy/docker.md](docs/deploy/docker.md).

## Install

Beyond Docker Compose, gdhcp is available via:

| Platform | Method | Details |
|---|---|---|
| **Linux** | Tarball (.tar.gz) | Pre-built releases for amd64 and arm64 at [GitHub releases](https://github.com/shamalawy/gdhcp/releases). Includes SHA256 checksums. |
| **Linux** | Debian/RPM packages | `.deb` and `.rpm` packages for easy integration with package managers (see releases). |
| **Any** | `go install` | `go install github.com/shamalawy/gdhcp/server/cmd/gdhcp@latest` (embeds a placeholder UI; rebuild with `make web` for the full Angular UI if needed) |
| **Kubernetes** | Kustomize | Overlays for development and production at `deploy/kubernetes/{base,overlays}`. See [docs/deploy/kubernetes.md](docs/deploy/kubernetes.md) for setup. |
| **Any** | Build from source | Requires Go 1.26 and Node 20. Run `make build` to produce `dist/gdhcp`. See [docs/deploy/bare-metal.md](docs/deploy/bare-metal.md) for systemd integration. |

## Architecture & Data Flow

### High-Availability Single-Binary Architecture

```mermaid
flowchart LR
    Clients["DHCP Clients & Relay Agents<br/>(UDP 67/68 + Option 82)"] -->|Broadcast / Unicast| VIP["Cluster VIP<br/>(Netlink + Gratuitous ARP)"]
    VIP --> Primary["gdhcp Node 1 (PRIMARY)<br/>DHCP Engine · REST API · Web UI · SSE"]
    Primary <-->|Atomic Leases, Heartbeats & LISTEN/NOTIFY| PG[("PostgreSQL<br/>Single Source of Truth")]
    Standby["gdhcp Node 2 (STANDBY)<br/>REST API · Web UI · Election Watchdog"] <-->|Heartbeat & Failover| PG
    Ops["Operators & Monitoring<br/>Browser · gdhcp CLI · Prometheus"] --> Primary
    Ops --> Standby
```

### IPAM-to-DHCP Hierarchy & Option Inheritance

```mermaid
flowchart TB
    subgraph L3["Layer-3 IPAM Spine"]
        VRF["VRF (Isolated Address Space)"] --> Agg["Aggregate (e.g. 10.0.0.0/8)"]
        Agg --> Cont["Container (e.g. 10.10.0.0/16)"]
        Cont --> Sub["Subnet (e.g. 10.10.20.0/24)"]
    end
    Sub <-->|802.1Q Mapping| VLAN["VLAN (L2 Broadcast Domain)"]
    Sub --> Scope["DHCP Scope"]
    Scope --> Pool["DHCP Pool(s) + Reservations"]
    Pool --> Lease["Active / Reserved / Abandoned Leases"]

    subgraph Opts["5-Tier Option Inheritance (Right Wins)"]
        direction LR
        G["1. Global"] --> T["2. Templates"] --> S["3. Scope"] --> P["4. Pool"] --> R["5. Reservation"]
    end
```

### DHCPv4 DORA Exchange

```mermaid
sequenceDiagram
    participant C as DHCP Client / Relay
    participant S as gdhcp Primary
    participant DB as PostgreSQL

    C->>S: DISCOVER (MAC / Client-ID / Opt 82)
    S->>DB: Match 7-key Reservation or Claim Free IP (ON CONFLICT DO NOTHING)
    DB-->>S: Candidate IP + Inherited Options
    S-->>C: OFFER (raw AF_PACKET L2 in INIT, or Relay Unicast)
    C->>S: REQUEST (Selected IP + Option 51)
    S->>DB: Persist Lease + Update Utilization Stats
    S-->>C: ACK (Confirmed Lease & Options)
```

## Screenshots

### Dashboard (Light & Dark Themes)

![gdhcp Dashboard](docs/images/dashboard.png)

![gdhcp Dashboard (Dark Theme)](docs/images/dashboard-dark.png)

### IPAM Prefix Tree & Subnet Utilization

![IPAM Prefix Tree and Subnet Accounting](docs/images/ipam-tree.png)

### DHCP Leases, Pinning & Bulk Actions

![DHCP Leases Table](docs/images/dhcp-leases.png)

### HA Cluster Health & Live Heartbeats

![HA Cluster Detail](docs/images/ha-cluster.png)

### Built-in Operator Guide & Diagrams (`/docs`)

![In-App Operator Guide and Diagrams](docs/images/in-app-docs.png)

## Documentation

Start here, in order:

- **[docs/MANUAL.md](docs/MANUAL.md)** — Operator manual with installation, configuration, HA setup, monitoring, backup, troubleshooting (start here if you're deploying gdhcp).
- **[docs/api/endpoints.md](docs/api/endpoints.md)** — Complete REST API reference with request/response examples.
- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** — System design, data model, HA cluster mechanics, and subsystem architecture.
- **[docs/AMENDMENTS.md](docs/AMENDMENTS.md)** — Binding corrections to all documentation; read if you spot conflicts between docs.
- **[CONTRIBUTING.md](CONTRIBUTING.md)** — How to build, test, and submit changes.
- **[SECURITY.md](SECURITY.md)** — Security model, default credentials, and hardening guide.

For deep dives: [docs/design/](docs/design) (frontend, lease allocation, IPAM, HA), [docs/deploy/](docs/deploy) (Docker, bare metal, Kubernetes, troubleshooting), [docs/operations/](docs/operations) (monitoring, backup/recovery, performance tuning).

## Security note: default credentials

Migration `0003_seed_admin.sql` seeds a default account on fresh databases:

- **Username**: `admin`
- **Password**: `admin`

This credential is well known, and it is live the moment `server.api_addr` is reachable. When signed in as `admin` with the default password, the Web UI displays a security warning banner with a one-click **Change password now** dialog.

Rotate the password immediately via the UI, CLI, or API:

```bash
# Option 1: Interactive CLI password rotation (prompts without echo)
gdhcp login --server http://localhost:8080 --username admin
gdhcp password

# Option 2: API call
curl -sX POST http://localhost:8080/api/v1/auth/change-password \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"current_password":"admin","new_password":"<strong-password>"}'
```

Do this before exposing the API, and firewall `server.api_addr` to trusted hosts regardless.
See [SECURITY.md](SECURITY.md) for the full security model and hardening checklist.

## License

MIT. See [LICENSE](LICENSE) for details.
