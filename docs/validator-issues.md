# SolutionValidator issues

Issues that ArchitectMate reported to [SolutionValidator](https://github.com/apostx/solution-validator/issues), following [CLAUDE.md](../CLAUDE.md#reporting-to-solutionvalidator). Update the status when an issue is resolved or the library version that fixes it is adopted.

Installed version: **0.22.0** (2026-12-24).

| Issue | Summary | Blocks | Workaround | Status |
|---|---|---|---|---|
| [#29](https://github.com/apostx/solution-validator/issues/29) | Released versions cannot be installed: not on npm, and Git installs lack `dist/` | Nothing | None needed: the built package is attached to every release since 0.14.0, and the game installs it ([design.md §3](design.md#3-solutionvalidator-dependency--decided-2026-11-12-updated-2026-12-24)) | Resolved in 0.14.0, adopted |
| [#30](https://github.com/apostx/solution-validator/issues/30) | Requirements cannot forbid components: `uses` has no maximum | Nothing now | `uses` with `max` since 0.16.0; C1 forbids EC2 with `max: 0` | Resolved in 0.16.0, adopted |
| [#31](https://github.com/apostx/solution-validator/issues/31) | Requirements cannot require a path through a component (`via`) | Nothing now | `reachable` with `via` since 0.16.0; C1 requires the order path to go through Lambda | Resolved in 0.16.0, adopted |
| [#32](https://github.com/apostx/solution-validator/issues/32) | `aws` pack: messaging types (SQS, SNS, EventBridge) | Nothing now | SQS, SNS and EventBridge in the `aws` pack 0.10.0; actions may flow in reverse (`send`, `receive`) | Resolved in 0.18.0, no challenge yet |
| [#33](https://github.com/apostx/solution-validator/issues/33) | `aws` pack: caching types (ElastiCache, DAX) | Nothing now | ElastiCache and DAX in the `aws` pack 0.9.0 | Resolved in 0.17.0, no challenge yet |
| [#34](https://github.com/apostx/solution-validator/issues/34) | DNS routing and failover (Route 53) | Nothing now | Route 53 records and the `failover` requirement | Resolved in 0.22.0, no challenge yet |
| [#35](https://github.com/apostx/solution-validator/issues/35) | Authenticated callers: identity providers and authorizers (Cognito) | Nothing now | Cognito user pools, API Gateway authorizers, load balancer authentication and the `authenticated` requirement | Resolved in 0.20.0, no challenge yet |
| [#36](https://github.com/apostx/solution-validator/issues/36) | Configuration requirements: encryption and secrets (KMS, Secrets Manager) | Nothing now | KMS keys, Secrets Manager secrets, encryption settings and the `encrypted` requirement | Resolved in 0.19.0, no challenge yet |
| [#37](https://github.com/apostx/solution-validator/issues/37) | `aws` pack: containers, streaming and file storage (ECS, EKS, Kinesis, EFS) | Nothing now | ECS, EKS and EFS in the `aws` pack 0.9.0 (0.17.0); Kinesis and Data Firehose in 0.10.0 (0.18.0) | Resolved in 0.18.0, no challenge yet |
| [#38](https://github.com/apostx/solution-validator/issues/38) | Disaster recovery: regions, cross-region replication, backups, RPO and RTO | Backup and recovery-objective challenges | Regions, cross-region copies and `redundant` with `level: "region"` since 0.21.0; backups and point-in-time recovery are proposed as the library's Iteration 23; RPO and RTO are not computed | Partly resolved in 0.21.0 |
| [#39](https://github.com/apostx/solution-validator/issues/39) | Comparative qualities: cost, operational overhead and latency | "Most cost-effective" or "least overhead" challenges | None; mostly out of the library's scope | Open (library backlog) |
| [#40](https://github.com/apostx/solution-validator/issues/40) | Capacity and data distribution for system design interview problems | Interview-style challenges | None; mostly out of the library's scope | Open (library backlog) |
| [#41](https://github.com/apostx/solution-validator/issues/41) | `not-reachable`: a `role` selector combined with other fields reports `ROLE_UNASSIGNED` although the role is assigned (bug) | Nothing now | None needed | Resolved in 0.14.0, adopted |
| [#42](https://github.com/apostx/solution-validator/issues/42) | Authorization evidence for a forwarder without a route to the target only says `NOT_PRINCIPAL` (bug) | Nothing now | None needed: `FORWARDER_NOT_AUTHORIZED` explains it | Resolved in 0.14.0, adopted |
| [#43](https://github.com/apostx/solution-validator/issues/43) | `reachable` with `port`: an intent without a port does not count, although its checks pass and the target listens only on that port | Nothing now | None needed (`PORT_IMPLIED`); the editor still sets the port so that the label shows it | Resolved in 0.15.0, adopted |
| [#44](https://github.com/apostx/solution-validator/issues/44) | `aws` pack: API Gateway AWS service integrations (DynamoDB, S3) are not accepted | Nothing now | None needed. It made C1 need `via`: an unconnected Lambda would otherwise pass | Resolved in 0.15.0, adopted |
| [#45](https://github.com/apostx/solution-validator/issues/45) | Path evidence has only a preformatted string, so consumers cannot show component labels | Nothing now | None needed: the game renders the result's `chain` | Resolved in 0.14.0, adopted |
| [#64](https://github.com/apostx/solution-validator/issues/64) | `not-reachable` passes, or is `undecidable`, when a security group opens only some of the target's ports, although `exposure` says `exposed` (bug) | C3: a database or servers with a public endpoint and a security group that opens their port to the internet look private | C3 keeps the endpoint setting out of the palette, so the database and servers stay private | Open (reported 2026-12-24); C3 ships without the setting |
| [#65](https://github.com/apostx/solution-validator/issues/65) | `aws` pack: a component in a VPC without a security group is not filtered, but AWS applies the VPC's default security group | C3: a design without security groups passes, so the challenge cannot require them | Security groups are optional in C3: added ones are checked, missing ones are not; the fixture `pass-without-security-groups` fails once it is fixed | Open (reported 2026-12-24); C3 ships with optional groups |
| [#66](https://github.com/apostx/solution-validator/issues/66) | A component without a public endpoint reaches the internet through an internet gateway route, without a NAT gateway (bug) | C5: routing a private subnet straight to the internet gateway passes, so the challenge cannot teach the NAT gateway | None: C5 waits | Open (reported 2026-12-24) |

## Drafts not filed

Issues a session could not file itself. The product owner files them, then they move to the table above.

(none)
