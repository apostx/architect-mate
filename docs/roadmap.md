# Roadmap

> **Status:** 2026-12-28 · **Current iteration: 31 (SolutionValidator 0.49.0 in C16 and C23)**, approved together with iterations 31 to 40 on 2026-12-28

Only the current iteration is a commitment. Later iterations are proposals: their scope is confirmed with the product owner before each one starts. Decisions and open questions are in [design.md](design.md).

| # | Iteration | Version | Status |
|---|---|---|---|
| 0 | Foundations | none (no `feat` commits) | Done |
| 1 | First playable challenge | 0.1.0 | Done (released 2026-12-24) |
| 2 | More challenges and a challenge list | 0.2.0 | Done (released 2026-12-24) |
| 3 | Diagram style after DomainMap | 0.3.0 | Done (released 2026-12-24) |
| 4 | Guided solution walkthrough | 0.4.0 | Done (released 2026-12-24) |
| 5 | Networks in the editor | 0.5.0 | Done (released 2026-12-24) |
| 6 | High availability | 0.6.0 | Done (released 2026-12-25) |
| 7 | Private subnets that reach out | 0.7.0 | Done (released 2026-12-25) |
| 8 | Protect the data | 0.8.0 | Done (released 2026-12-26) |
| 9 | Sign in | 0.9.0 | Done (released 2026-12-26) |
| 10 | Decouple with a queue | 0.10.0 | Done (released 2026-12-26) |
| 11 | Stream events to a data lake | 0.11.0 | Done (released 2026-12-27) |
| 12 | Fan out every order | 0.12.0 | Done (released 2026-12-27) |
| 13 | Store contact messages without code | 0.13.0 | Done (released 2026-12-27) |
| 14 | Private access to object storage | 0.14.0 | Done (released 2026-12-27) |
| 15 | A database that survives a zone failure | 0.15.0 | Done (released 2026-12-27) |
| 16 | Containers in two zones | 0.16.0 | Done (released 2026-12-27) |
| 17 | Results per component | 0.17.0 | Done (released 2026-12-27) |
| 18 | Regions and copies in another region | 0.18.0 | Done (released 2026-12-27) |
| 19 | Survive a region outage | 0.19.0 | Done (released 2026-12-27) |
| 20 | Keep the payment key in a secret (C17 still blocked) | 0.20.0 | Done (released 2026-12-27) |
| 21 | Every order reaches every service | 0.21.0 | Done (released 2026-12-28) |
| 22 | Shield the public API | 0.22.0 | Done (released 2026-12-28) |
| 23 | Never lose a failed order | 0.23.0 | Done (released 2026-12-28) |
| 24 | Keep sessions in a shared cache | 0.24.0 | Done (released 2026-12-28) |
| 25 | Share files between servers in two zones | 0.25.0 | Done (released 2026-12-28) |
| 26 | Route order events with EventBridge | 0.26.0 | Done (released 2026-12-28) |
| 27 | One backup plan for every store | 0.27.0 | Done (released 2026-12-28) |
| 28 | Read a secret without the internet | 0.28.0 | Done (released 2026-12-28) |
| 29 | Connect two VPCs | 0.29.0 | Done (released 2026-12-28) |
| 30 | Undo and redo | 0.30.0 | Done (released 2026-12-28) |
| 31 | SolutionValidator 0.49.0 in C16 and C23 | 0.31.0 | Approved 2026-12-28 |
| 32 | Grant only what each function needs | 0.32.0 | Approved 2026-12-28 |
| 33 | Encrypt every hop | 0.33.0 | Approved 2026-12-28 |
| 34 | Keep the shop up when a zone fails | 0.34.0 | Approved 2026-12-28 |
| 35 | Connect three VPCs through a transit gateway | 0.35.0 | Approved 2026-12-28 |
| 36 | Show a requirement's chain on the canvas | 0.36.0 | Approved 2026-12-28 |
| 37 | Connect without dragging | 0.37.0 | Approved 2026-12-28 |
| 38 | Find a challenge | 0.38.0 | Approved 2026-12-28 |
| 39 | An internal API only the VPC can call | 0.39.0 | Approved 2026-12-28 |
| 40 | SolutionValidator follow-ups | 0.40.0 | Approved 2026-12-28 |

On 2026-12-24 the product owner approved iterations 2 to 5 together ("all of them can go"). The order is the developer AI's: the smallest and most independent first; the diagram style before the walkthrough and the networks, because both draw diagrams and network zones can reuse DomainMap's regions. Each iteration that changes the UI starts with designs for the product owner to choose from (design.md §8).

On 2026-12-27 the product owner approved the next ten iterations that the developer AI proposed, together ("the next 10 proposed iterations can go"). The proposal is iterations 11 to 20 below. The rules for the batch:
- The order is the developer AI's: content that the editor can already build first, then the iterations that need new editor controls or a new look, simple challenges before harder ones.
- Each challenge is verified against the installed SolutionValidator at the start of its iteration: a reference passes, the typical mistakes fail, and nothing is `undecidable`. If a check turns out to be impossible, the gap is reported to SolutionValidator ([CLAUDE.md](../CLAUDE.md#reporting-to-solutionvalidator)) and the iteration takes the next candidate of [challenges.md](challenges.md) that can be checked; the change is recorded here.
- An iteration that changes the UI starts with designs, and the product owner chooses one ([design.md §8](design.md#8-design-validation--decided-2026-11-12-procedure-proposed)).
- A new SolutionValidator release is adopted in its own pull request within the current iteration ([CLAUDE.md](../CLAUDE.md#solutionvalidator-dependency)).
- Each iteration ends with its release, as before.

On 2026-12-28 the product owner approved the next ten iterations that the developer AI proposed, iterations 21 to 30 below, together ("Mehet", go). This includes undo and redo (iteration 30), a new UI flow that the proposal named as such. The rules of the batch of iterations 11 to 20 apply. In addition, when a SolutionValidator release resolves one of these issues, the release is adopted in its own pull request within the current iteration, and the affected challenge changes with it:
- [#101](https://github.com/apostx/solution-validator/issues/101): C17 joins the next iteration.
- [#131](https://github.com/apostx/solution-validator/issues/131): the invoices bucket joins C15.
- [#133](https://github.com/apostx/solution-validator/issues/133) and [#134](https://github.com/apostx/solution-validator/issues/134): C16 lets the library decide the targets and checks that the standby works.

The same day the product owner made two more decisions ("after that, ten more proposals, and their implementation can go too; for every question we can go with the recommended solution"):
- **Iterations 31 to 40:** after iteration 30, the developer AI proposes ten more iterations, records them here and implements them under the same rules. They are approved with this decision.
- **Recommended options:** in iterations 21 to 40, every question, including the choice between designs, is answered with the developer AI's recommended option ([design.md §8](design.md#8-design-validation--decided-2026-11-12-procedure-proposed)).

After iteration 30 the developer AI proposed iterations 31 to 40 below, approved by that decision. The rules of the batches before apply. The order: the library's new checks first, because SolutionValidator 0.45.0 to 0.49.0 were released during iterations 28 to 30; then a challenge that the editor can build since iteration 29; then three editor features, each with designs; then a challenge that needs a private API, and the library's next release last. In addition:
- **Library releases:** a release that resolves [#101](https://github.com/apostx/solution-validator/issues/101) brings C17 into the next iteration; any other release is adopted in its own pull request within the current iteration.
- **Out of scope for iterations 31 to 40:** new modes, scoring, accounts and persistence; packs other than `core` and `aws` (Azure, Google Cloud, on-premises).

## Iteration 0 — Foundations (done)

- Repository setup: Vite, React, TypeScript, Vitest, Biome, commitlint.
- SolutionValidator installed from its `v0.13.0` release tag ([design.md §3](design.md#3-solutionvalidator-dependency--decided-2026-11-12-updated-2026-12-24)), with a test that checks a sample solution against a sample task through the library.
- GitHub Actions: CI (typecheck, lint, tests, build), commit message checks, release-please, GitHub Pages deployment.
- Placeholder page ([design.md §10](design.md#10-iteration-0-shell--decided-2026-11-12)).
- Documentation for online sessions: `CLAUDE.md`, `docs/design.md`, this roadmap, `docs/challenges.md`, `docs/validator-issues.md`.

## Iteration 1 — First playable challenge (done, 0.1.0)

Goal: the first challenge can be played end to end in the browser.

Decided for this iteration: the challenge is C1, "Serverless orders API" (§11); no points, and the challenge is always decidable (§12); evaluation on a button press (§13); editing interactions and the challenge file format are up to the developer AI (§14, §15).

Scope:

1. **Layout designs first** ([design.md §8](design.md#8-design-validation--decided-2026-11-12-procedure-proposed)): two or three variants of the challenge screen (scenario and requirements, the canvas with the component palette, property editing, results). The product owner chooses one before the UI is implemented (Q7).
2. **Challenge C1** in the chosen file format, with its scenario text, a SolutionValidator task, and test fixtures: at least one reference solution that passes, typical wrong solutions that fail, all decidable. Verify C1 against the library first; report any gap or bug to SolutionValidator.
3. **Visual editing** with `@xyflow/react`: add components from the challenge's palette, connect them with intents (with an action or port where needed), assign roles, and set the properties the challenge needs. Provided components marked `locked` cannot be changed or removed.
4. **Evaluation on a button press** through SolutionValidator: each requirement's `pass` or `fail` with the library's findings and evidence in plain language, the overall result, and a clear message when the solution is incomplete (§12).
5. Placeholder page replaced by the game; app and library versions and the source link stay visible.

Out of scope: points, accounts, persistence, progression, timers, a sandbox mode, more challenges. After the product owner's feedback on the working version, refinements are planned as follow-up work.

Done (2026-11-13):

1. Three layout variants on a Claude Design canvas; the product owner chose B, "canvas first, results drawer" ([design.md §16](design.md#16-challenge-screen-layout--decided-2026-11-13)).
2. C1 verified against SolutionValidator v0.13.0 and implemented in the [challenge format](challenge-format.md), with 15 fixture solutions (3 pass, 11 fail, 1 incomplete), all decidable. Reported [solution-validator#41](https://github.com/apostx/solution-validator/issues/41) to [#45](https://github.com/apostx/solution-validator/issues/45) ([validator-issues.md](validator-issues.md)).
3. Visual editing as described in [design.md §14](design.md#14-editing-interactions--decided-2026-11-12-delegated).
4. Evaluation on the Evaluate button, with the incomplete, evaluated and outdated states.
5. The placeholder page is replaced; the footer keeps the versions and the source link.

Follow-up (2026-12-24): SolutionValidator upgraded to 0.17.0 and installed from its release asset ([design.md §3](design.md#3-solutionvalidator-dependency--decided-2026-11-12-updated-2026-12-24)); C1 now requires the order path to go through Lambda, and paths are shown from the library's chain data.

Released as `0.1.0` on 2026-12-24. The product owner's feedback on the editing interactions (§14) is still welcome and becomes follow-up work.

## Iteration 2 — More challenges and a challenge list (done, 0.2.0)

Goal: more than one challenge to play, and a way to choose between them.

1. **C1 with a checked "no servers" requirement:** EC2 in the palette as a distractor, and `uses` `aws.ec2` with `max: 0` (approved 2026-12-24). Done.
2. **C2, "Static website with a private bucket"** ([challenges.md](challenges.md#c2-static-website-with-a-private-bucket)), verified against SolutionValidator 0.17.0 with fixtures, all decidable. Done.
3. **Challenge list:** three designs on the design canvas; the product owner chose the home with challenge cards ([design.md §19](design.md#19-challenge-list--decided-2026-12-24)). Done. Persistence stays out of scope, so the list does not remember what the player solved.

Out of scope: progress tracking, points, accounts, persistence.

## Iteration 3 — Diagram style after DomainMap (done, 0.3.0)

Restyle the canvas after one of DomainMap's architecture views (Q10). The product owner chose the map cards on 2026-12-24 ([design.md §18](design.md#18-diagram-style--decided-2026-12-24-map-cards)): cards with a category strip and a provider tag, regions for the internet and each provider, connection start dots and colored arrowheads, a minimap and a matching palette. Done.

## Iteration 4 — Guided solution walkthrough (done, 0.4.0)

The step-by-step solver of design.md §17 (Q9), for C1 and C2. The product owner chose the walkthrough panel beside a read-only canvas with per-problem "Show how" hints on 2026-12-24 ([design.md §17](design.md#17-guided-solution-walkthrough--decided-2026-12-24)).

1. **Format and content:** an optional `walkthrough` in the challenge file (problems, steps as SolutionValidator solutions, typical mistakes) and a shared glossary, for both challenges, with tests that every step is decidable and meets more requirements than the one before, that the last passes and that every mistake fails. Done.
2. **UI:** the Walkthrough button after the first evaluation, the read-only step canvas with "New" marks, the panel, the typical mistakes, and the problems with "Show how" in the brief. Done.

Out of scope: remembering that a walkthrough was seen, hints that depend on the player's design beyond the requirements' verdicts.

## Iteration 5 — Networks in the editor (done, 0.5.0)

Starts on SolutionValidator 0.22.0 (upgraded first, in its own pull request; done).

VPCs, subnets, route tables, gateways and security groups on the canvas: placing components into zones and attaching filters, as SolutionValidator models them. It unlocks the three-tier (C3), high-availability (C4), private-subnet (C5) and VPC endpoint (C6) candidates, and caching (DAX, ElastiCache), file storage (EFS) and container (ECS, EKS) challenges, whose endpoints are private. Designs first.

1. **Designs:** three variants on page 5 of the design canvas; the product owner chose nested zones with drop-to-place on 2026-12-24 ([design.md §20](design.md#20-network-editing--decided-2026-12-24)). Done.
2. **Network editing:** zones as frames with placement from the drawing, gateways attached by dropping, a route table per zone and security groups in the inspector, and a port chooser on connections. Done.
3. **C3, "Three-tier web application"** ([challenges.md](challenges.md#c3-three-tier-web-application)), verified against SolutionValidator 0.22.0, with fixtures and a walkthrough, in the reduced form of design.md §20: the endpoints stay private and security groups are optional, because of [solution-validator#64](https://github.com/apostx/solution-validator/issues/64) and [#65](https://github.com/apostx/solution-validator/issues/65). Done.

Out of scope: C4 to C6 (C5 waits for [#66](https://github.com/apostx/solution-validator/issues/66)), IP address ranges, automatic layout.

## Iteration 6 — High availability (done, 0.6.0)

The product owner approved it on 2026-12-24 as the next step after the networks. It teaches spreading a tier over availability zones, which SolutionValidator 0.22.0 already decides (the `redundancy` trait and the subnets' `availabilityZone`). Designs first.

1. **Designs:** three variants on page 6 of the design canvas for running one component in several subnets (the Auto Scaling group, the load balancer and the RDS subnet group) and for showing the availability zone of each subnet; the product owner chose stretching a card across subnets on 2026-12-25 ([design.md §21](design.md#21-high-availability-editing--decided-2026-12-25)). Done.
2. **Editor:** placing a component in more than one subnet by stretching its card; an availability zone on every subnet, set for new subnets so that a design is never undecidable only because a zone is missing, and changeable in the subnet's header; the RDS Multi-AZ setting. The results explain `redundant` with the library's availability facts ([solution-validator#79](https://github.com/apostx/solution-validator/issues/79)). Done.
3. **C4, "Highly available web tier"** ([challenges.md](challenges.md#c4-highly-available-web-tier)), verified against SolutionValidator 0.22.0, with nine fixtures and a walkthrough of three steps and four typical mistakes. Done.

Out of scope: C5 (waits for [#66](https://github.com/apostx/solution-validator/issues/66)) and C6, regions and cross-region copies, IP address ranges, automatic layout.

Release (every iteration): its `feat` commits produce the next minor version; merge the release pull request when the iteration is complete.

## Iteration 7 — Private subnets that reach out (done, 0.7.0)

The product owner approved it on 2026-12-25 (option A of three: the others were a challenge on protecting data with encryption, backups and deletion protection, and the upgrade alone). SolutionValidator 0.23.1 to 0.24.0 fixed the three issues that limited C3 and blocked C5 ([#64](https://github.com/apostx/solution-validator/issues/64), [#65](https://github.com/apostx/solution-validator/issues/65), [#66](https://github.com/apostx/solution-validator/issues/66)).

1. **Upgrade to SolutionValidator 0.26.0**, in its own pull request. The VPC's default security group is modeled, so C3 and C4 need security groups: a design without them fails, and the walkthroughs say so. C3 and C4 get the servers' and the database's endpoint setting back, because a public database with an open security group now fails `not-reachable`. Done.
2. **C5, "Private servers that download updates"** ([challenges.md](challenges.md#c5-private-servers-that-download-updates)): a NAT gateway in a public subnet and a route from the private subnet to it, verified against 0.26.0, with ten fixtures and a walkthrough of two steps and four typical mistakes. It needed no new UI: the editor supports NAT gateways through their traits. Done.

Out of scope: C6, regions, IP address ranges, and challenges for the checks added in 0.23.0 and 0.26.0 (backups, configuration controls).

Release (every iteration): its `feat` commits produce the next minor version; merge the release pull request when the iteration is complete.

## Iteration 8 — Protect the data (done, 0.8.0)

The product owner approved it on 2026-12-25 (option A of three: the others were a challenge that accepts alternative designs with `any-of`, and per-component results in the results panel; both need new UI).

1. **Upgrade to SolutionValidator 0.28.0**, in its own pull request. 0.26.1 explains in the `redundant` evidence why a component is not redundant ([#79](https://github.com/apostx/solution-validator/issues/79)), so the game stops adding the availability facts' evidence; 0.27.0 returns per-component results and 0.28.0 adds `any-of`, which no challenge uses yet. Done.
2. **C7, "Protect the orders data"** ([challenges.md](challenges.md#c7-protect-the-orders-data)): encryption with a customer-managed key (and the function's grant on it), point-in-time recovery, deletion protection, and a versioned, TLS-only, private bucket, verified against 0.28.0, with fixtures and a walkthrough. It needed one new control, the select for a store's KMS key: the product owner chose design B (a select and a key badge on the card) on 2026-12-26 ([design.md §22](design.md#22-encryption-keys--decided-2026-12-26)). Twelve fixtures, a walkthrough of five steps and five typical mistakes, and five glossary terms. Done.

Out of scope: `any-of` and per-component results in the UI, C6, regions and cross-region copies of backups.

Release (every iteration): its `feat` commits produce the next minor version; merge the release pull request when the iteration is complete.

## Iteration 9 — Sign in (done, 0.9.0)

The product owner approved it on 2026-12-26 (option A of three: the others were C9, a queue for order spikes, which can promise only a path through the queue until [solution-validator#87](https://github.com/apostx/solution-validator/issues/87) is resolved, and both challenges together). SolutionValidator 0.28.0 stays; no newer version exists.

1. **Designs first** for the API's authorizer ([design.md §8](design.md#8-design-validation--decided-2026-11-12-procedure-proposed)): the authorizer refers to one component, so it uses the select of [design.md §22](design.md#22-encryption-keys--decided-2026-12-26); the designs show how the canvas says which user pool signs callers in. The product owner chose design A, a badge on the API card, on 2026-12-26 ([design.md §23](design.md#23-sign-in--decided-2026-12-26)). Done.
2. **C8, "Only signed-in customers see their orders"** ([challenges.md](challenges.md#c8-only-signed-in-customers-see-their-orders)): an API with a Cognito user pool as its authorizer in front of a function that reads the orders table, verified against 0.28.0. It has nine fixtures, a walkthrough of three steps and three typical mistakes, and three glossary terms. Access logging replaced the candidate's `not-reachable` check, which could not fail. Done.

Out of scope: C9 and C6 (they wait for [solution-validator#87](https://github.com/apostx/solution-validator/issues/87) and [#88](https://github.com/apostx/solution-validator/issues/88)), Lambda authorizers in the select, per-component results and `any-of` in the UI.

Release (every iteration): its `feat` commits produce the next minor version; merge the release pull request when the iteration is complete.

## Iteration 10 — Decouple with a queue (done, 0.10.0)

The product owner approved it on 2026-12-26 (option A of three). The others were:
- C6, private access to object storage, which needs two new editor controls;
- both challenges together.

SolutionValidator 0.28.1 to 0.30.0 resolved the three issues that limited C7 and C9 and blocked C6 ([#86](https://github.com/apostx/solution-validator/issues/86), [#87](https://github.com/apostx/solution-validator/issues/87), [#88](https://github.com/apostx/solution-validator/issues/88)).

1. **Upgrade to SolutionValidator 0.30.0**, in its own pull request:
   - 0.28.1 treats a key property that names something other than a key as no customer-managed key (`KEY_NOT_A_KEY`).
   - 0.29.0 adds `viaEvery` and `private` to `reachable`.
   - 0.30.0 adds VPC peering connections and transit gateways (`aws` pack 0.18.0), which no challenge uses yet.

   The game's tests pass unchanged. A store still qualifies as a key ([#97](https://github.com/apostx/solution-validator/issues/97), reported), so C7 keeps `references`. Done.
2. **C9, "Absorb order spikes with a queue"** ([challenges.md](challenges.md#c9-absorb-order-spikes-with-a-queue)): an SQS queue between the function that accepts orders and the one that writes them. It uses `viaEvery`, so orders reach the table only through the queue. It is verified against 0.30.0, with fixtures and a walkthrough. It needed no new editor controls. The queue did need a look of its own: the product owner chose design A, chevrons on a receive connection that point back to the function ([design.md §24](design.md#24-queues--decided-2026-12-26)). Done.

Out of scope:
- C6;
- peering and transit gateways;
- per-component results and `any-of` in the UI.

Release (every iteration): its `feat` commits produce the next minor version; merge the release pull request when the iteration is complete.

## Iteration 11 — Stream events to a data lake (done, 0.11.0)

1. **C10, "Stream events to a data lake"** ([challenges.md](challenges.md#c10-stream-events-to-a-data-lake)): a function puts the shop's click events into a Kinesis data stream, encrypted with the shop's key, and Data Firehose delivers them to an S3 bucket that the internet cannot reach. It uses `reachable` with `viaEvery`, `encrypted` with a customer-managed key and `not-reachable`, verified against 0.30.0, with eleven fixtures, a walkthrough of three steps and three typical mistakes, and three glossary terms. It needed no new editor controls: Kinesis and Firehose have the messaging look of [design.md §24](design.md#24-queues--decided-2026-12-26), and Firehose's receive from the stream has its chevrons. Done.

## Iteration 12 — Fan out every order (done, 0.12.0)

1. **C11, "Fan out every order"** ([challenges.md](challenges.md#c11-fan-out-every-order)): an SNS topic delivers every order both to the function that writes the orders table and to the one that records analytics. It uses `reachable` with `viaEvery` through the topic to both stores, verified against 0.30.0, with ten fixtures, a walkthrough of three steps and three typical mistakes, and three glossary terms. SQS stays out of its palette: one queue that both functions receive from would pass, although each order would reach only one of them ([solution-validator#99](https://github.com/apostx/solution-validator/issues/99), reported). Done.

## Iteration 13 — Store contact messages without code (done, 0.13.0)

The planned challenge, "Undo mistakes on the orders data", was replaced when the iteration started: point-in-time recovery, deletion protection and versioning are already C7's requirements.

1. **Upgrade to SolutionValidator 0.31.0**, in its own pull request. 0.31.0 adds VPN and Direct Connect connections to on-premises networks (`aws` pack 0.19.0), which no challenge uses yet. The game's tests pass unchanged, and the open issues [#98](https://github.com/apostx/solution-validator/issues/98) to [#101](https://github.com/apostx/solution-validator/issues/101) behave the same. Done.
2. **C12, "Store contact messages without code"** ([challenges.md](challenges.md#c12-store-contact-messages-without-code)): an API Gateway route writes the contact messages to a DynamoDB table through a service integration, with no Lambda function (`uses` with `max: 0`), a customer-managed key and access logging. It is verified against 0.31.0, with seven fixtures, a walkthrough of three steps and three typical mistakes, and two glossary terms, and needed no new editor controls. Done.

## Iteration 14 — Private access to object storage (done, 0.14.0)

1. **Designs first** for two editor controls: the endpoint's services, a list of components, and a route to a service, where the Routes section offered only the internet. The product owner chose variant A on 2026-12-27 ([design.md §25](design.md#25-gateway-endpoints--decided-2026-12-27)): a checklist of services on the endpoint, and the served buckets as destinations in the subnet's routes. Done.
2. **C6, "Private access to object storage"** ([challenges.md](challenges.md#c6-private-access-to-object-storage)): a function in a VPC writes reports to an S3 bucket through a gateway endpoint (`reachable` with `private`). It is verified against 0.31.0, with eight fixtures, a walkthrough of two steps and three typical mistakes, and a glossary term. Done.

## Iteration 15 — A database that survives a zone failure (done, 0.15.0)

1. **Upgrade to SolutionValidator 0.39.0**, in its own pull request. Between 0.31.0 and 0.39.0 the library added interface VPC endpoints, the web application firewall, dead-letter queue and rotation controls, a warning for unconnected components, Azure types and an API review before 1.0; it fixed [#98](https://github.com/apostx/solution-validator/issues/98) and [#100](https://github.com/apostx/solution-validator/issues/100), gave DAX its ports ([#101](https://github.com/apostx/solution-validator/issues/101), still open) and documented [#104](https://github.com/apostx/solution-validator/issues/104) as intended. The game's tests pass unchanged. Done.
2. **Designs first** for a number setting, the database's backup retention, which the inspector could not edit. The product owner chose variant A on 2026-12-27 ([design.md §26](design.md#26-number-settings--decided-2026-12-27)): a number box with its unit, range and default. They also decided that an on/off setting without a pack default, such as TLS only, starts off. Done.
3. **C13, "A database that survives a zone failure"** ([challenges.md](challenges.md#c13-a-database-that-survives-a-zone-failure)): RDS with Multi-AZ in private subnets of two zones, encrypted, with deletion protection, TLS only and a week of backups (`redundant`, `encrypted`, `configured`, `recoverable`). It uses the network editor of C3 and C4. A key of the shop's own cannot be checked for RDS ([solution-validator#124](https://github.com/apostx/solution-validator/issues/124), reported), so C13 requires encryption at rest without one. It is verified against 0.39.0, with twelve fixtures, a walkthrough of three steps and three typical mistakes, and two glossary terms. Done.

## Iteration 16 — Containers in two zones (done, 0.16.0)

1. **Upgrade to SolutionValidator 0.42.0**, in its own pull request. 0.40.0 evaluates the security groups of one component together, 0.41.0 adds `everyMessage` to `reachable`, which resolves [#99](https://github.com/apostx/solution-validator/issues/99), and 0.42.0 adds a Google Cloud pack. The game's tests pass unchanged; [#101](https://github.com/apostx/solution-validator/issues/101) and [#124](https://github.com/apostx/solution-validator/issues/124) behave the same. Done.
2. **C14, "Containers in two zones"** ([challenges.md](challenges.md#c14-containers-in-two-zones)): an ECS service on Fargate behind a load balancer, in private subnets of two zones (`redundant`, `reachable`, `not-reachable`). It reuses the placement of C4's Auto Scaling group and needed no new editor controls. The number of tasks stays out of the palette, because a service with one task in two zones passes `redundant` ([solution-validator#130](https://github.com/apostx/solution-validator/issues/130), reported). It is verified against 0.42.0, with twelve fixtures, a walkthrough of three steps and three typical mistakes, and two glossary terms. Done.

## Iteration 17 — Results per component (done, 0.17.0)

1. **Designs first** for showing which components meet a requirement that checks each matching component (`items` since SolutionValidator 0.27.0), for example which of three stores is not encrypted. Two designs are on page 12 of the design canvas; the product owner chose A, the components as rows under the requirement, on 2026-12-27 ([design.md §27](design.md#27-results-per-component--decided-2026-12-27)). Done.
2. **Use it in the challenges where it helps; no new challenge is planned.** The rows appear in every challenge whenever two or more components match, with no change to the challenge files. C14 has a new fixture for it, a second web application in one zone. `any-of` groups are left until a challenge uses them. Done.

## Iteration 18 — Regions and copies in another region (done, 0.18.0)

1. **Designs first** for regions: a component's region, a list of regions (DynamoDB replicas) and how the canvas shows components in different regions. Two designs are on page 13 of the design canvas; the product owner chose A, the region as a setting shown on the card, on 2026-12-27 ([design.md §28](design.md#28-regions--decided-2026-12-27)). Done.
2. **C15, "Keep a copy of the orders in another region"** ([challenges.md](challenges.md#c15-keep-a-copy-of-the-orders-in-another-region)): `redundant` with `level: "region"` for the orders table, and `recoverable`, because a replica is not a backup. The bucket is left out: S3 replication counts both ways in 0.42.0, so a bucket that only receives replication passes ([solution-validator#131](https://github.com/apostx/solution-validator/issues/131), reported). It is verified against 0.42.0, with ten fixtures, a walkthrough of three steps and three typical mistakes, and two glossary terms. Done.

## Iteration 19 — Survive a region outage (done, 0.19.0)

1. **C16, "Survive a region outage"** ([challenges.md](challenges.md#c16-survive-a-region-outage)): a Route 53 record with health checks and failover routing in front of two regional APIs, each with a Lambda function, and the orders table with a replica in the second region:
   - `failover` with `level: "region"` for the record;
   - `redundant` with `together: true` for the functions;
   - `redundant` with `level: "region"` for the table;
   - `reachable` through the record.

   The health check is a checkbox in the target's list item, like the others, so it needed no designs. The record's targets are limited to APIs with `references` ([design.md §29](design.md#29-failover-records--decided-2026-12-27)).

   The candidate's web tiers behind load balancers became regional APIs. A load balancer's region would need a VPC in each region.

   Verified against 0.42.0, with eleven fixtures, a walkthrough of four steps and three typical mistakes, and three glossary terms. Reported:
   - which function each API calls is not checked ([solution-validator#134](https://github.com/apostx/solution-validator/issues/134)), so the requirement says only that the functions run in two regions;
   - a record accepts any target ([solution-validator#133](https://github.com/apostx/solution-validator/issues/133));
   - the wording of `together` ([solution-validator#135](https://github.com/apostx/solution-validator/issues/135)).

   Done.

## Iteration 20 — Keep the payment key in a secret (done, 0.20.0)

1. **C17, "Cache the product catalog"** ([challenges.md](challenges.md#c17-cache-the-product-catalog-candidate)): a DAX cluster in two zones between the function and the catalog table, so every read passes the cache. Checked again against 0.42.0 when the iteration started: still blocked. The cluster cannot reach its table from private subnets ([#101](https://github.com/apostx/solution-validator/issues/101), open), so the iteration took the next candidate, as planned.
2. **C18, "Keep the payment key in a secret"** ([challenges.md](challenges.md#c18-keep-the-payment-key-in-a-secret)): the payment provider's API key in a Secrets Manager secret.
   - `reachable` with a read through a Lambda function;
   - `encrypted` with a customer-managed key;
   - `configured` with `rotation`, possible since [#100](https://github.com/apostx/solution-validator/issues/100) was resolved in 0.35.0.

   The candidate's database password became an API key, because a database would need a VPC and a way out to Secrets Manager. Verified against 0.42.0, with eleven fixtures, a walkthrough of three steps and three typical mistakes, and two glossary terms. Done.

Out of scope for iterations 11 to 20: new modes, scoring, accounts and persistence; providers other than AWS; Lambda authorizers in the sign-in select.

## Iteration 21 — Every order reaches every service (done, 0.21.0)

1. **C19, "Every order reaches every service"** ([challenges.md](challenges.md#c19-every-order-reaches-every-service)): an SNS topic delivers each order to a queue for each service. `reachable` with `everyMessage` catches the typical mistake, one queue that both services receive from. Verified against 0.42.0, with ten fixtures, a walkthrough of three steps and three typical mistakes. The results now name the receivers of a queue by their labels. Also in this pull request: the batch recorded here, and iteration 20 marked done.

## Iteration 22 — Shield the public API (done, 0.22.0)

1. **C20, "Shield the public API"** ([challenges.md](challenges.md#c20-shield-the-public-api)): a web application firewall and access logs on every public API (`configured`). Verified against 0.42.0, with nine fixtures, a walkthrough of three steps and three typical mistakes, and one glossary term. A second API without protection is the third mistake: `configured` checks every API.

## Iteration 23 — Never lose a failed order (done, 0.23.0)

1. **C21, "Never lose a failed order"** ([challenges.md](challenges.md#c21-never-lose-a-failed-order)): dead-letter queues for the orders and the receipts that fail (`configured` with `dead-letter-queue`): on the order queue, and on the function that the topic invokes asynchronously. Verified against 0.42.0, with nine fixtures, a walkthrough of three steps and three typical mistakes, and two glossary terms.

## Iteration 24 — Keep sessions in a shared cache (done, 0.24.0)

1. **C22, "Keep sessions in a shared cache"** ([challenges.md](challenges.md#c22-keep-sessions-in-a-shared-cache)): ElastiCache for Redis in two zones behind C14's containers, reachable from them on the Redis port, with Multi-AZ and encryption in transit. Verified against 0.42.0, with eleven fixtures, a walkthrough of four steps and three typical mistakes, and one glossary term. ElastiCache clusters get a lightning bolt icon.

## Iteration 25 — Share files between servers in two zones (done, 0.25.0)

1. **Upgrade to SolutionValidator 0.44.0**, in its own pull request. 0.43.0 changed only the Google Cloud pack. 0.44.0 resolves [#124](https://github.com/apostx/solution-validator/issues/124) (keys of RDS and EFS), [#130](https://github.com/apostx/solution-validator/issues/130) (group size), [#131](https://github.com/apostx/solution-validator/issues/131) (one-way S3 replication), [#132](https://github.com/apostx/solution-validator/issues/132) and [#135](https://github.com/apostx/solution-validator/issues/135) (wording). C15 gains the invoices bucket, replicated to a second region, with the typical mistake of setting replication on the copy. The game labels the ids of the library's lists with "and" too.
2. **C23, "Share files between servers in two zones"** ([challenges.md](challenges.md#c23-share-files-between-servers-in-two-zones)): an EFS file system for an Auto Scaling group in two zones: Regional, encrypted with the shop's key (possible since 0.44.0) and backed up. Verified against 0.44.0, with eleven fixtures, a walkthrough of four steps and three typical mistakes, and one glossary term. The zones of the mount targets are not checked ([#142](https://github.com/apostx/solution-validator/issues/142), reported). EFS file systems get a folder icon.

## Iteration 26 — Route order events with EventBridge (done, 0.26.0)

1. **C24, "Route order events with EventBridge"** ([challenges.md](challenges.md#c24-route-order-events-with-eventbridge)): each order becomes an event on an EventBridge bus, and a rule for each service delivers it to the warehouse and to the invoicing; every path to a store must pass the bus. Verified against 0.44.0, with nine fixtures, a walkthrough of three steps and three typical mistakes, and two glossary terms. EventBridge buses get an icon, and the optional free text of a new list item starts empty.

## Iteration 27 — One backup plan for every store (done, 0.27.0)

1. **C25, "One backup plan for every store"** ([challenges.md](challenges.md#c25-one-backup-plan-for-every-store)): one AWS Backup plan backs up the orders table and the invoices bucket for 35 days and copies the backups to a second region. Verified against 0.44.0, with twelve fixtures, a walkthrough of three steps and three typical mistakes, and one glossary term. The plan's copy regions are a checklist of the challenge's regions, and a new plan's retention starts at its minimum (chosen under the delegation, design.md §26).

## Iteration 28 — Read a secret without the internet (done, 0.28.0)

1. **Designs first** for interface VPC endpoints: the endpoint in subnets, its security group, the services it reaches and private DNS. Two designs on page 14 of the design canvas; variant A, a card that says what it reaches, was chosen under the delegation ([design.md §30](design.md#30-interface-endpoints--decided-2026-12-28)).
2. **C26, "Read a secret without the internet"** ([challenges.md](challenges.md#c26-read-a-secret-without-the-internet)): a checkout function in a private subnet reads the payment key through an interface VPC endpoint for Secrets Manager (`reachable` with `private`). Verified against 0.44.0, with ten fixtures, a walkthrough of two steps and three typical mistakes, and two glossary terms.

## Iteration 29 — Connect two VPCs (done, 0.29.0)

1. **Designs first** for two VPCs on one canvas and the peering connection between them, with routes to the other VPC. Two designs on page 15 of the design canvas; variant A, routes in the subnets with the peering as a card, was chosen under the delegation ([design.md §31](design.md#31-vpc-peering--decided-2026-12-28)).
2. **C27, "Connect two VPCs"** ([challenges.md](challenges.md#c27-connect-two-vpcs)): the report server in one VPC reads the orders database in another through a VPC peering connection, with a route in each direction (`reachable` and `not-reachable`). Verified against 0.44.0, with eight fixtures, a walkthrough of two steps and three typical mistakes, and one glossary term.

## Iteration 30 — Undo and redo (done, 0.30.0)

1. **Designs first** for undo and redo in the editor:
   - where the buttons go;
   - the keyboard shortcuts;
   - what one step is: adding or removing a component or a connection, a setting, a move.

   Two designs are on page 16 of the design canvas. Variant A, two buttons in the top bar, was chosen under the delegation ([design.md §32](design.md#32-undo-and-redo--decided-2026-12-28)).
2. **Within the session only:** nothing is saved, because persistence is not approved. Evaluating and the walkthrough are not steps. Undo goes back up to 100 steps, and typing in one field is one step.

Out of scope for iterations 21 to 30: new modes, scoring, accounts and persistence; providers other than AWS, including the Google Cloud pack of SolutionValidator 0.42.0.

## Iteration 31 — SolutionValidator 0.49.0 in C16 and C23 (approved 2026-12-28)

1. **Upgrade to SolutionValidator 0.49.0** in its own pull request, and update the challenges, fixtures and [validator-issues.md](validator-issues.md) for what 0.45.0 to 0.49.0 decide differently.
2. **C16, "Survive a region outage":** the library decides which targets a DNS record may have ([#133](https://github.com/apostx/solution-validator/issues/133)), and a requirement with `survives: "region"` checks that the standby API still reaches a function in its own region ([#134](https://github.com/apostx/solution-validator/issues/134)), with new typical mistakes for it.
3. **C23, "Share files between servers in two zones":** `redundant` now checks the file system's mount targets ([#142](https://github.com/apostx/solution-validator/issues/142)): a mount target in one zone only becomes a typical mistake.

## Iteration 32 — Grant only what each function needs (approved 2026-12-28)

1. **C28, "Grant only what each function needs"** ([challenges.md](challenges.md#c28-grant-only-what-each-function-needs-candidate)): two functions of the orders API, one that writes orders and one that reads them, with the `least-privilege` requirement of SolutionValidator 0.48.0. Typical mistakes: a permission nothing uses, and write access where reading is enough.

## Iteration 33 — Encrypt every hop (approved 2026-12-28)

1. **C29, "Encrypt every hop"** ([challenges.md](challenges.md#c29-encrypt-every-hop-candidate)): from the customers through a load balancer and the application servers to the database, every connection is encrypted (`reachable` with `encryptedInTransit`, 0.49.0). Typical mistake: HTTPS at the load balancer and HTTP behind it.

## Iteration 34 — Keep the shop up when a zone fails (approved 2026-12-28)

1. **C30, "Keep the shop up when a zone fails"** ([challenges.md](challenges.md#c30-keep-the-shop-up-when-a-zone-fails-candidate)): the whole chain from the customers to the database keeps working after the loss of any availability zone (`reachable` with `survives: "zone"`, 0.46.0). Typical mistakes: a database in one zone behind servers in two.

## Iteration 35 — Connect three VPCs through a transit gateway (approved 2026-12-28)

1. **Designs first, if needed:** the transit gateway's attachments and the routes through it reuse the network link controls of iteration 29 ([design.md §31](design.md#31-vpc-peering--decided-2026-12-28)); designs are made only if the hub needs a control of its own.
2. **C31, "Connect three VPCs through a transit gateway"** ([challenges.md](challenges.md#c31-connect-three-vpcs-through-a-transit-gateway-candidate)): three VPCs reach a shared services VPC through one transit gateway. Typical mistake: two peering connections, which do not carry traffic between the other two VPCs.

## Iteration 36 — Show a requirement's chain on the canvas (approved 2026-12-28)

1. **Designs first** for showing, after an evaluation, the chain that SolutionValidator found for a requirement: selecting a requirement in the results highlights its components and connections on the canvas.
2. Only what the library returned is shown (the `chain` of a `reachable` result, since 0.17.0); a requirement without a chain highlights nothing, and the game adds no path of its own.

## Iteration 37 — Connect without dragging (approved 2026-12-28)

1. **Designs first** for connecting two components from the inspector, with the keyboard: choose the target, then the action and the port, as the drag does.
2. The same rules as a drawn connection: the actions come from what the target accepts, and a wrong connection can be made so that the library explains why it fails.

## Iteration 38 — Find a challenge (approved 2026-12-28)

1. **Designs first** for finding a challenge on the home screen: filter by difficulty and search the titles and summaries. No progress or completion marks, because persistence is not approved.

## Iteration 39 — An internal API only the VPC can call (approved 2026-12-28)

1. **C32, "An internal API only the VPC can call"** ([challenges.md](challenges.md#c32-an-internal-api-only-the-vpc-can-call-candidate)): a private API Gateway API that containers in the VPC call through an interface endpoint, and that the internet cannot reach. Typical mistake: a public API.

## Iteration 40 — SolutionValidator follow-ups (approved 2026-12-28)

1. **Adopt the newest SolutionValidator release** in its own pull request. If it reports what a failed requirement misses (`missing`, planned for 0.50.0), show it in the results, with designs first.
2. **C17, "Cache the product catalog",** joins if [#101](https://github.com/apostx/solution-validator/issues/101) is resolved. If nothing new is released and #101 is still open, the iteration ends without a release, and this is recorded here.

## Later (not scheduled; each item needs approval)

- More challenges from [challenges.md](challenges.md), from simple to harder.
- System design interview–style challenges, once SolutionValidator can check what they need.
- Scoring, if the product owner wants points later (§12).
- A sandbox mode (Q5).
- Other providers (Azure, on-premises, hybrid), which SolutionValidator already has packs for.
