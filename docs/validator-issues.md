# SolutionValidator issues

Issues that ArchitectMate reported to [SolutionValidator](https://github.com/apostx/solution-validator/issues), following [CLAUDE.md](../CLAUDE.md#reporting-to-solutionvalidator). Update the status when an issue is resolved or the library version that fixes it is adopted.

Installed version: **0.17.0** (2026-12-24).

| Issue | Summary | Blocks | Workaround | Status |
|---|---|---|---|---|
| [#29](https://github.com/apostx/solution-validator/issues/29) | Released versions cannot be installed: not on npm, and Git installs lack `dist/` | Nothing | None needed: the built package is attached to every release since 0.14.0, and the game installs it ([design.md §3](design.md#3-solutionvalidator-dependency--decided-2026-11-12-updated-2026-12-24)) | Resolved in 0.14.0, adopted |
| [#30](https://github.com/apostx/solution-validator/issues/30) | Requirements cannot forbid components: `uses` has no maximum | Nothing now | `uses` with `max` since 0.16.0. C1 still keeps servers out through its palette; checking it with `max: 0` instead is proposed in [challenges.md](challenges.md#c1-serverless-orders-api) | Resolved in 0.16.0, not used yet |
| [#31](https://github.com/apostx/solution-validator/issues/31) | Requirements cannot require a path through a component (`via`) | Nothing now | `reachable` with `via` since 0.16.0; C1 requires the order path to go through Lambda | Resolved in 0.16.0, adopted |
| [#32](https://github.com/apostx/solution-validator/issues/32) | `aws` pack: messaging types (SQS, SNS, EventBridge) | Decoupling and fan-out challenges | None | Open (library backlog, needs a trait proposal for polling consumers) |
| [#33](https://github.com/apostx/solution-validator/issues/33) | `aws` pack: caching types (ElastiCache, DAX) | Nothing now | ElastiCache and DAX in the `aws` pack 0.9.0 | Resolved in 0.17.0, no challenge yet |
| [#34](https://github.com/apostx/solution-validator/issues/34) | DNS routing and failover (Route 53) | DNS and failover challenges | None | Open (library backlog) |
| [#35](https://github.com/apostx/solution-validator/issues/35) | Authenticated callers: identity providers and authorizers (Cognito) | "Only signed-in users" challenges | None | Open (library backlog) |
| [#36](https://github.com/apostx/solution-validator/issues/36) | Configuration requirements: encryption and secrets (KMS, Secrets Manager) | Encryption and secrets challenges | None | Open (library backlog) |
| [#37](https://github.com/apostx/solution-validator/issues/37) | `aws` pack: containers, streaming and file storage (ECS, EKS, Kinesis, EFS) | Streaming challenges (Kinesis) | ECS, EKS and EFS in the `aws` pack 0.9.0; Kinesis waits for the same proposal as #32 | Partly resolved in 0.17.0 |
| [#38](https://github.com/apostx/solution-validator/issues/38) | Disaster recovery: regions, cross-region replication, backups, RPO and RTO | Disaster recovery challenges | None | Open (library backlog) |
| [#39](https://github.com/apostx/solution-validator/issues/39) | Comparative qualities: cost, operational overhead and latency | "Most cost-effective" or "least overhead" challenges | None; mostly out of the library's scope | Open (library backlog) |
| [#40](https://github.com/apostx/solution-validator/issues/40) | Capacity and data distribution for system design interview problems | Interview-style challenges | None; mostly out of the library's scope | Open (library backlog) |
| [#41](https://github.com/apostx/solution-validator/issues/41) | `not-reachable`: a `role` selector combined with other fields reports `ROLE_UNASSIGNED` although the role is assigned (bug) | Nothing now | None needed | Resolved in 0.14.0, adopted |
| [#42](https://github.com/apostx/solution-validator/issues/42) | Authorization evidence for a forwarder without a route to the target only says `NOT_PRINCIPAL` (bug) | Nothing now | None needed: `FORWARDER_NOT_AUTHORIZED` explains it | Resolved in 0.14.0, adopted |
| [#43](https://github.com/apostx/solution-validator/issues/43) | `reachable` with `port`: an intent without a port does not count, although its checks pass and the target listens only on that port | Nothing now | None needed (`PORT_IMPLIED`); the editor still sets the port so that the label shows it | Resolved in 0.15.0, adopted |
| [#44](https://github.com/apostx/solution-validator/issues/44) | `aws` pack: API Gateway AWS service integrations (DynamoDB, S3) are not accepted | Nothing now | None needed. It made C1 need `via`: an unconnected Lambda would otherwise pass | Resolved in 0.15.0, adopted |
| [#45](https://github.com/apostx/solution-validator/issues/45) | Path evidence has only a preformatted string, so consumers cannot show component labels | Nothing now | None needed: the game renders the result's `chain` | Resolved in 0.14.0, adopted |

## Drafts not filed

Issues a session could not file itself. The product owner files them, then they move to the table above.

(none)
