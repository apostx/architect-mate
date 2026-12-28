# Challenge format

> **Status:** Implemented in Iteration 1 (format version 1); `summary` added in Iteration 2, `walkthrough` in Iteration 4, network types and `meta.size` in Iteration 5. Delegated to the developer AI ([design.md §15](design.md#15-challenge-file-format--decided-2026-11-12-delegated)); the product owner may ask for changes.

A challenge is one JSON file in `src/challenges/`, listed in `src/challenges/index.ts`. It contains a SolutionValidator task, which the library validates unchanged with `parseTask`, and the game-only content next to it. The game does not repeat what the task already says: the title, the provided components, the roles and the requirements come from the task.

```json
{
  "formatVersion": 1,
  "difficulty": "introductory",
  "summary": "A small online shop wants its customers to place orders through a public HTTPS API …",
  "scenario": ["A small online shop wants …", "How would you design it?"],
  "analysis": { "assumptions": "pack-defaults" },
  "palette": [
    { "type": "aws.api-gateway", "properties": ["endpoint", "routes"] },
    { "type": "aws.dynamodb", "properties": [] }
  ],
  "task": { "schemaVersion": 1, "id": "serverless-orders-api", "title": "Serverless orders API", … }
}
```

| Field | Meaning |
|---|---|
| `formatVersion` | Always `1`. |
| `difficulty` | A short label shown with the challenge, such as `introductory`. It has no other effect. |
| `summary` | One or two sentences for the challenge's card in the challenge list. |
| `scenario` | The story, one paragraph per entry, in the style of an AWS certification exam question. |
| `analysis` | The options of SolutionValidator's `analyze` for every evaluation: `level` (`logical` or `detailed`) and `assumptions` (`strict` or `pack-defaults`). Challenges use `pack-defaults`, so that settings the player does not touch take the pack's documented defaults, and the challenge stays decidable ([design.md §12](design.md#12-scoring-and-decidability--decided-2026-11-12)). |
| `palette` | The component types the player may add, in display order, and for each type the properties the player may edit. Every type and property must exist in the loaded packs, and the type's pack must be one the task uses. Other properties stay unset (the pack default applies under `pack-defaults`). A listed on/off property without a default in the pack (such as an RDS database's `requireTls`) starts off on a component the player adds, so that it is decided; a listed whole-number property (such as `backupRetentionDays`) is a number box with the schema's range, and one without a default starts at its minimum (such as a backup plan's `retentionDays`) ([design.md §26](design.md#26-number-settings--decided-2026-12-27)). Decimal numbers, free text outside a list item and lists of strings cannot be edited yet, except regions (below). Network types are edited through their traits, not their listed properties ([design.md §20](design.md#20-network-editing--decided-2026-12-24)): a `zone` type (VPC, subnet) is a frame on the canvas and a `gateway` type a small card, both added from the palette; a `router` type (route table) or a `traffic-filter` type (security group, network ACL) is not on the canvas and not in the palette, and listing it enables the Routes or Security groups section of the inspector. List them with no properties. A zone type whose `zone` trait binds a `failureDomain` property (a subnet's availability zone) may have `failureDomains`: the values the editor offers, such as `["eu-west-1a", "eu-west-1b", "eu-west-1c"]`. New zones of the type get one of them, and the player changes it in the zone's header ([design.md §21](design.md#21-high-availability-editing--decided-2026-12-25)); without the list, zones get none. An entry may have `references`: for a listed property that refers to one component (an `x-component-ref` string, such as a table's `kmsKey` or an API's `authorizer`), to a list of them (such as a gateway endpoint's `services`), or a list of items with a field that refers to one (such as a Route 53 record's `targets`), the component types its select or checklist offers, such as `{"kmsKey": ["aws.kms-key"]}`; without it, every other component is offered ([design.md §22](design.md#22-encryption-keys--decided-2026-12-26), [§25](design.md#25-gateway-endpoints--decided-2026-12-27), [§29](design.md#29-failover-records--decided-2026-12-27)). An on/off field of a list item, such as a target's `healthCheck`, is a checkbox in the item. A type whose `redundancy` trait binds a region (a DynamoDB table's `region`) may have `regions`: the regions the editor offers, such as `["eu-west-1", "eu-central-1", "us-east-1"]`, as a select for the listed region property and as a checklist for the listed replica regions (`replicaRegions`). A type whose `backup` trait binds copy regions (a backup plan's `copyToRegions`) may have them too, for that checklist. New components of a type with a region get the first ([design.md §28](design.md#28-regions--decided-2026-12-27)). |
| `walkthrough` | Optional: the guided walkthrough ([below](#walkthrough)). Every challenge has one. |
| `task` | A SolutionValidator task (the library's `docs/formats.md`, section "Task", at the installed release tag; see [CLAUDE.md](../CLAUDE.md#solutionvalidator-dependency)). Its `id` is the challenge id and its `title` the challenge title. Requirements need a `description`: it is the text the player reads. |

Game data inside the task and the solution uses the library's free-form `meta`, which the library returns unchanged and never interprets:

- `task.provided[].meta.position` (required): `{ x, y }`, where the provided component starts on the canvas.
- In the player's solution, `components[].meta.position` keeps where each component is on the canvas, and `meta.size` (`{ width, height }`) the size of each zone's frame, or of a card the player stretched (only its width is used: the card's height follows its content). Route tables and security groups are not drawn and have neither. The editor's state is a SolutionValidator solution; there is no separate game model. Placement in zones is the components' `placement`, derived from the drawing: keep the positions and sizes of a walkthrough step consistent with it (a test checks this). A card placed in several subnets is drawn stretched over them, with its middle line across each.

## Walkthrough

The walkthrough ([design.md §17](design.md#17-guided-solution-walkthrough--decided-2026-12-24)) is checked by `src/challenges/walkthrough.ts`:

```json
"walkthrough": {
  "problems": [
    { "text": "Customers need a public HTTPS entry point.", "requirements": ["https-api"], "step": 2 }
  ],
  "steps": [
    {
      "title": "Store the orders in a DynamoDB table",
      "explanation": ["DynamoDB is a managed NoSQL database …"],
      "concepts": ["managed-service", "eventual-consistency"],
      "solution": { "schemaVersion": 1, "packs": ["core", "aws"], "components": [ … ], "intents": [] }
    }
  ],
  "mistakes": [
    { "title": "The function has no permission", "explanation": "…", "solution": { … } }
  ]
}
```

| Field | Meaning |
|---|---|
| `problems` | What a solution has to cover, in the player's words: an interpretation of the scenario. `requirements` are the task's requirement ids that check it (together they must cover every requirement), and `step` is the step that deals with it, counted from 1. A problem counts as covered when all its requirements pass. |
| `steps` | The reference solution, built up. Each `solution` is a complete SolutionValidator solution with the task's provided components, `meta.position` on every drawn component and `meta.size` on every zone; keep ids and positions stable between steps, because the game derives "New in this step" from the difference to the previous step. `explanation` is one paragraph per entry; `concepts` are glossary ids. |
| `mistakes` | Optional typical mistakes, shown after the last step: a `title`, an `explanation` and a `solution` that fails. Take them from the failing fixtures. |

Tests require that every step and mistake is evaluated (complete) with no `undecidable` verdict, that each step meets more requirements than the one before, that the last step passes and that every mistake fails.

The glossary, `src/challenges/glossary.json`, is shared by all challenges: `formatVersion` 1 and `terms`, each with a kebab-case `id`, the `term` and a `definition`. Add `"checked": false` to a term whose subject SolutionValidator does not check, so that the game says so.

## Rules for challenge content

- Every requirement maps to a SolutionValidator requirement; the requirement's `description` says only what the library checks.
- What the palette leaves out cannot be used. A challenge may use this to keep the design space small, but it must not claim that the library checked it. For example, C1 offers no servers, which makes "no servers to manage" true by construction. Since SolutionValidator 0.16.0 a requirement can forbid components (`uses` with `max: 0`), which a challenge can use instead when the palette offers them as distractors.
- When the scenario says that something must happen *through* a component ("the order logic runs in Lambda", "reads go through the cache"), say it with `via` on the `reachable` requirement: a `uses` requirement only counts components, which an unconnected one satisfies.
- The challenge must be decidable: for a complete solution every requirement is `pass` or `fail`.
- A walkthrough explains only what the steps show; when it mentions something the library does not check, link a glossary term marked `"checked": false`.

## Fixtures and tests

Every challenge has fixture solutions in `test/fixtures/challenges/<challenge id>/*.solution.json`. Each is a SolutionValidator solution whose `meta` holds a `note` (what the solution shows) and `expected`:

```json
"meta": {
  "note": "The function has no permission on the table, so it cannot write the orders.",
  "expected": { "status": "evaluated", "verdict": "fail", "requirements": { "place-orders": "fail", "https-api": "pass", "private-orders": "pass", "uses-lambda": "pass" } }
}
```

`status` is `evaluated` or `incomplete` (with `unassignedRoles`). `test/challenges.test.ts` validates every challenge file, evaluates every fixture through the same `evaluate` function the game uses, and checks the result, including that no requirement and no connection is `undecidable`. Each challenge needs at least one passing and one failing fixture; add one fixture per typical mistake, and one per alternative correct design.

## Evaluation

`src/game/evaluate.ts` parses the solution, runs `analyze` with the challenge's `analysis` options and `checkRequirements` with the task. Before showing verdicts it checks, from the library's own findings, whether the solution is complete:

- a role of the task that no component has (`TASK_ROLE_UNASSIGNED`);
- errors in the solution (`model-validity` findings with severity `error`, or schema findings).

An incomplete solution is not evaluated: the game says what is missing instead (design.md §12). Otherwise the game shows the task's verdict, each requirement's verdict and evidence, and the access verdict of every connection.
