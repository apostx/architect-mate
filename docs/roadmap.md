# Roadmap

> **Status:** 2026-12-26 · **Current iteration: 10 (Decouple with a queue), implemented, in review**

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
| 10 | Decouple with a queue | 0.10.0 | Implemented, in review |

On 2026-12-24 the product owner approved iterations 2 to 5 together ("all of them can go"). The order is the developer AI's: the smallest and most independent first; the diagram style before the walkthrough and the networks, because both draw diagrams and network zones can reuse DomainMap's regions. Each iteration that changes the UI starts with designs for the product owner to choose from (design.md §8).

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

## Iteration 10 — Decouple with a queue (approved 2026-12-26)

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

## Later (not scheduled; each item needs approval)

- More challenges from [challenges.md](challenges.md), from simple to harder.
- System design interview–style challenges, once SolutionValidator can check what they need.
- Scoring, if the product owner wants points later (§12).
- A sandbox mode (Q5).
- Other providers (Azure, on-premises, hybrid), which SolutionValidator already has packs for.
