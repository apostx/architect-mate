# Design decisions

> **Status:** Iterations 1 and 2 released (0.2.0), Iteration 3 in review · last updated 2026-12-24

This document records the decisions about ArchitectMate. Items marked **Decided** are settled by the product owner. Items marked **Proposed** are suggestions and are not requirements until approved. The [product vision](product-vision.md) states the intent; where a decision here is more specific, this document wins.

## 1. Relationship with SolutionValidator — Decided

From the vision: ArchitectMate is a separate application that consumes [SolutionValidator](https://github.com/apostx/solution-validator).

- The library owns the solution model, the component types (packs), the analyses and the requirement verdicts (`pass`, `fail`, `undecidable`, with findings and evidence).
- The game owns the player experience: showing challenges, editing a solution visually, presenting results and, once its rules are approved, scoring.
- The game uses the library's solution and task formats and packs. It does not define a competing data model and does not reimplement validation.
- The game never shows `undecidable` as `fail` and never claims that something was verified when the library could not establish it.
- Game-specific content that the library does not model, such as a challenge's scenario text, lives in the game's own files next to the library's task (see the open question about the challenge format).

## 2. Technology stack — Decided (2026-11-12)

| Area | Choice | Why |
|---|---|---|
| Language | TypeScript | Same as SolutionValidator and Domain Map |
| UI | React | Used by the SolutionValidator demo and the Domain Map viewer |
| Diagram canvas | `@xyflow/react` | Proven in both existing projects; added in Iteration 1. The canvas follows the SolutionValidator demo's approach (controlled nodes, positions in `meta`) |
| Build | Vite | Same as both existing projects; static output for GitHub Pages |
| Tests | Vitest | Same as both existing projects |
| Lint and format | Biome | Same as SolutionValidator |
| Commit checks | commitlint with the conventional config | Same as both existing projects |

Proposed, not decided: `elkjs` for automatic layout (Domain Map uses it) only if a feature needs automatic layout.

The Domain Map viewer has more UI experience to reuse (navigation, zoom, layout). Before building a comparable UI feature, review how Domain Map solves it, and reuse what fits. Domain Map is Apache-2.0; code taken from it keeps its notice.

## 3. SolutionValidator dependency — Decided (2026-11-12), updated 2026-12-24

The product owner chose to depend on a release of the library rather than waiting for an npm package. Until 0.13.0 the game installed the source tarball of the release tag from `codeload.github.com` and compiled the library from source, because an npm `github:` dependency does not build it (`dist` is not committed).

Since 0.14.0 every SolutionValidator release has its built package attached ([solution-validator#29](https://github.com/apostx/solution-validator/issues/29)). With the upgrade to 0.17.0 (approved by the product owner on 2026-12-24), the game installs that release asset and imports the built library; the Vite aliases and TypeScript paths to the source are gone. Upgraded to 0.22.0 on 2026-12-24 (Iteration 5 starts on it) to 0.26.0 on 2026-12-25 (Iteration 7) to 0.28.0 on 2026-12-25 (Iteration 8) to 0.30.0 on 2026-12-26 (Iteration 10), to 0.31.0 on 2026-12-27 (Iteration 13), to 0.39.0 on 2026-12-27 (Iteration 15), to 0.42.0 on 2026-12-27 (Iteration 16) and to 0.44.0 on 2026-12-28 (Iteration 25). The lockfile pins the asset's integrity hash. See [CLAUDE.md](../CLAUDE.md#solutionvalidator-dependency) for the upgrade procedure.

When SolutionValidator is published to npm, switch to the npm package.

## 4. Hosting — Decided (2026-11-12)

A static site on GitHub Pages, built and deployed by GitHub Actions on every push to `main`. No backend. Asset URLs are relative, so the build works under `/architect-mate/`.

## 5. Versioning and releases — Decided (2026-11-12)

- Semantic Versioning, managed by release-please from Conventional Commits on `main`.
- Versions stay at `0.x`, one minor version per iteration. The first release, `0.1.0`, comes with the first `feat` commit (Iteration 1); Iteration 0 has no `feat` commits.
- Pull requests are rebase-merged (or squash-merged with a Conventional Commit title).
- The app shows its own version and the SolutionValidator version.

## 6. License — Decided (2026-11-12)

`AGPL-3.0-only`, the same as SolutionValidator. The game bundles the library into the browser build and is served publicly, so the combined work is distributed under the AGPL. The app links to its source code.

## 7. Language — Decided (2026-11-12)

Everything in the repository and the product is in English: code, documentation, UI text, commit messages, pull requests. Only the chat with the product owner is in Hungarian.

## 8. Design validation — Decided (2026-11-12), procedure Proposed

**Decided:** UI work is validated with designs before it is implemented. Claude Design may be used for this.

**Proposed procedure:** before an iteration that changes the UI, prepare two or three design variants of the affected screens (for example as Claude Design prototypes). The product owner chooses one or asks for changes. Record the decision here with a link to the chosen design **and** a short written description of it, so that sessions that cannot open the link still know what was decided. If Claude Design is not available in the session, use another form the product owner can look at, such as static HTML mockups or screenshots of prototype builds. Where an interaction can only be judged in use, build the competing variants behind a switch, let the product owner try them, and remove the one that is not chosen (the approach Domain Map uses for its views).

**Used in Iteration 1 (2026-11-12):** three variants of the challenge screen as a Claude Design canvas: <https://claude.ai/artifact/83pwgpueQG7z8RaG1vjsVe> (private to the product owner). The chosen one is recorded in §16. The same canvas holds the diagram styles (page 2, §18) and the challenge list variants of Iteration 2 (page 3, §19).

**Delegated for iterations 21 to 40 (2026-12-28):** the product owner decided that every question in these iterations is answered with the developer AI's recommended option ("for every question we can go with the recommended solution"). Designs are still made on the design canvas, with two variants and a recommendation, as before. The recommended variant is implemented without waiting, and its section here says that it was chosen this way. The owner can still ask for a change.

## 9. Challenge content — Decided (2026-11-12)

The product owner lets the developer AI write the challenges. See [challenges.md](challenges.md) for the candidates and the validation gaps.

- The first challenges are simple.
- Challenges read like scenario questions from AWS certification exams ("Company X wants … How would you design it?"), but the player designs the solution instead of picking an answer.
- Later, challenges may also resemble system design interview problems, where they can be checked.
- A challenge uses only checks SolutionValidator supports. A challenge that needs an unsupported check is not added; the gap is reported to SolutionValidator as an issue ([CLAUDE.md](../CLAUDE.md#reporting-to-solutionvalidator), [validator-issues.md](validator-issues.md)).
- Every challenge ships with a reference solution that passes and typical wrong solutions that fail, as test fixtures, so that a library upgrade cannot silently change a challenge's outcome. Where the vision's "several different architectures can be correct" applies, include more than one passing solution. (Proposed on 2026-11-12, adopted with Iteration 1.)

## 10. Iteration 0 shell — Decided (2026-11-12)

Iteration 0 publishes a placeholder page: the name, a one-line description, an "under construction" note, the versions of the app, the library and its packs, and a link to the source. It is not a UI design; the game UI is designed in Iteration 1. **Replaced in Iteration 1** by the challenge screen (§16); the versions and the source link stay in its footer.

## 11. First challenge — Decided (2026-11-12)

The first playable challenge is C1, "Serverless orders API" ([challenges.md](challenges.md#c1-serverless-orders-api)).

## 12. Scoring and decidability — Decided (2026-11-12)

- **No points.** The game shows each requirement's result and the overall result; it does not award points. Points may come later, only with the product owner's approval.
- **Challenges are always decidable.** A challenge must be built so that, for a solution the player has completed, every requirement evaluates to `pass` or `fail`, never `undecidable`. The challenge and the game supply what a decision needs: the analysis options (proposed default: the `pack-defaults` assumption policy, so that ordinary settings the challenge does not ask about take the pack's defaults), the roles the requirements select, and the properties the challenge asks the player to set. The tests of every challenge assert that its reference and wrong solutions are decidable. **Adopted with Iteration 1:** every challenge so far uses `pack-defaults` ([challenge-format.md](challenge-format.md)).
- If the player's solution is still incomplete (for example a role is not assigned yet), the game tells the player what is missing instead of evaluating it as `fail`.
- If the library returns `undecidable` for a complete solution anyway, the game shows it as `undecidable` with the library's reason, never as `fail` or `pass`. It is a defect: fix the challenge, or, if the library could decide it, report it to SolutionValidator.

## 13. Evaluation timing — Decided (2026-11-12)

The solution is evaluated when the player asks for it (a button), not continuously.

## 14. Editing interactions — Decided (2026-11-12): delegated

The product owner delegated the editing interactions and the logical properties exposed in the first version to the developer AI. Build a working version; the product owner gives feedback on it, and the interactions are refined in further rounds. Record what was built and the feedback in this document. Keep the vision's constraints: clean and minimal, the whole architecture visible, details accessible, no mandatory IP addresses or full infrastructure configuration for conceptual challenges.

**Built in Iteration 1 (2026-11-13), awaiting the product owner's feedback:**

- **Adding components:** drag a type from the palette onto the canvas, or click it to place it to the right of the others (the view pans to it). New components are named after their type ("Lambda function 1"); the player can rename them.
- **Connecting:** drag from a component's right handle to another component's left handle. The connection's action comes from what the target's type accepts (its `accepts` rules in the pack, from any source, so the player can draw a wrong connection and the library explains why it fails). One possible action is set directly; with several (for example read or write), a small chooser asks. The port is set when the action implies a single one (API Gateway: https), so the connection's label shows it. Since SolutionValidator 0.15.0 the library implies such a port itself ([solution-validator#43](https://github.com/apostx/solution-validator/issues/43)), so this is only for the label. Since Iteration 5 the chooser also asks for the port when there are several (§20). A connection's action, and then its port, can be changed in the inspector.
- **Inspector:** selecting a component shows its type's description, its name, the challenge's roles as checkboxes, and the properties the challenge's palette exposes, edited from the pack's property schemas (enumerations as selects with the default marked, booleans as checkboxes, lists such as routes and permissions as rows with Add and Remove). A new list row is filled in, preferring the components this one connects to; optional free text, such as the filter of an event rule, starts empty, and clearing it removes it. Provided components are locked: they can be moved, but not edited or deleted.
- **Deleting:** the inspector's Delete button, or Delete/Backspace on the canvas. Deleting a component also deletes its connections and the references to it in other components' settings (for example a permission on a deleted table), so the solution stays valid.
- **Evaluating:** the Evaluate button. The results drawer opens below the canvas and the view fits the whole design. An incomplete solution (a role not assigned, or errors the library reports) is not evaluated; the drawer says what is missing. Otherwise it shows the overall result, each requirement's verdict with the library's evidence, and every connection's verdict with the evidence of the checks that did not pass; the connections on the canvas take their verdict's color (pass solid, fail dashed, undecidable dotted). After any change other than moving a component, the results are kept but marked as outdated and the canvas colors are removed, until the next evaluation.
- **Wording:** evidence is rendered from the library's codes and parameters with the player's names, and says "connection" and "permission" where the library says "intent" and "grant" (`src/game/messages.ts`). No reason is added that the library did not give.
- **Undo and redo:** the top bar's buttons, or Ctrl+Z and Ctrl+Shift+Z (§32).
- **Not built:** saving the design (persistence is not approved), keyboard-only connecting.

## 15. Challenge file format — Decided (2026-11-12): delegated

The product owner delegated the format to the developer AI. Constraints:

- A challenge contains (or references) a SolutionValidator task that the library validates unchanged with `parseTask`. The game does not duplicate what the task already expresses (requirements, provided components, roles).
- Game-only content sits next to it: for example the scenario text, a difficulty, and the component types the player may use.
- Document the format in this document (or a `docs/challenge-format.md` it links to) when it is implemented, and validate challenge files in tests.

**Implemented (2026-11-12):** [challenge-format.md](challenge-format.md). One JSON file per challenge with the task inline; the palette lists the types and the editable properties; positions on the canvas live in the library's `meta`; fixture solutions carry their expected result in `meta.expected`.

## 16. Challenge screen layout — Decided (2026-11-13)

The product owner chose **variant B, "canvas first, results drawer"**, from the three Iteration 1 designs (§8). Implemented in `src/ui/`:

- **Top bar:** the game's name, the challenge title and difficulty, a Show/Hide brief button, and the Evaluate solution button.
- **Brief:** a strip under the top bar with the scenario on the left and the numbered requirements on the right, with the roles to assign. It can be hidden to give the canvas more room.
- **Canvas:** fills the rest of the screen. The palette floats at its top left; the inspector of the selected component or connection floats at its top right and closes with its close button or by clicking the empty canvas. Zoom controls sit at the bottom left.
- **Results drawer:** appears under the canvas after the first evaluation: the overall result and how many requirements are met on one line, then the requirements and the connections in two columns. It can be collapsed to that one line.
- **Footer:** the versions of the app, SolutionValidator and its packs, and the source link.
- On narrow screens the palette becomes a scrolling row at the top of the canvas and the inspector a sheet at its bottom.

## 17. Guided solution walkthrough — Decided (2026-12-24)

The product owner raised the idea on 2026-11-13, approved it as Iteration 4 on 2026-12-24 and chose the layout the same day: **variant A, the walkthrough panel beside a read-only canvas, with the "Show how" hints of variant C**, the developer AI's recommendation. The designs are on page 4 of the design canvas (§8); the others were a dedicated walkthrough page with a stepper (B) and hints per problem alone (C).

**The idea:** a step-by-step solver that first lists the problems the solution has to cover (an interpretation of the scenario), then builds the solution one step at a time, showing the diagram with each new component and its settings and explaining why. It makes both the game's expectations and the architect's way of thinking visible, and anchors the key concepts in a concrete design.

**How it keeps the rules:**

- The walkthrough is written content in the challenge file (`walkthrough`, [challenge-format.md](challenge-format.md#walkthrough)), authored and reviewed like the scenario. Nothing is generated at run time: no AI in the product.
- Each step is a complete SolutionValidator solution. The game evaluates it with the library when it is shown and lists what the library says, so the walkthrough goes through the same checks as the player's design. What a step adds is described from the difference between the solutions, not written by hand. Tests assert that every step is decidable, that each meets more requirements than the one before, that the last one passes and that every typical mistake fails.
- A concept is only presented as checked when the library checks it. Glossary terms the library cannot check (for example eventual consistency, [solution-validator#40](https://github.com/apostx/solution-validator/issues/40)) carry `"checked": false` and the panel says "Not checked by the game".

**Decisions on the open questions** (the developer AI's proposals, accepted with the layout):

- **When:** after the player's first evaluation of the challenge (a Walkthrough button in the top bar, disabled with a tooltip before). It is a help for a player who has tried, not a replacement for trying. There is no separate learning mode.
- **Typical mistakes:** yes, after the last step. Each mistake is a solution shown on the canvas with its explanation and the library's failing requirements and evidence.
- **Glossary:** one glossary shared by all challenges (`src/challenges/glossary.json`); steps link to its terms by id, and the panel shows the definition when a concept is chosen.

**Implemented** in `src/challenges/walkthrough.ts`, `glossary.ts`, `src/game/walkthrough.ts`, `src/ui/WalkthroughPanel.tsx`, `Brief.tsx`, `ChallengeScreen.tsx` and `Canvas.tsx`:

- **Walkthrough mode:** a banner ("You are looking at a reference solution, built step by step. Your own design is kept.") with "Back to my design". The canvas shows the step's solution, read-only (nothing can be moved, connected, selected or deleted; no minimap); components and connections the step adds are marked "New" with a dashed accent border or a thicker line, and lines take their verdict colors. Evaluate is disabled, and the results drawer and the brief are hidden while the walkthrough is open; both come back as they were.
- **Panel** on the right (at the bottom on narrow screens): "Problems to cover", collapsed, with how many the shown step covers and a link to each problem's step; "Step N of M" with a progress bar, the title and the explanation; "New in this step"; the concepts as chips that open their definition; "Checked by SolutionValidator · N of M" with every requirement's verdict and, for the unmet ones, the library's evidence in the game's wording; previous and next buttons, and after the last step "Typical mistakes".
- **Hints in the brief:** after the first evaluation the brief adds "Problems to cover" with each problem's status after the last evaluation (✓, ✗, or ○ when the design was not evaluated or has changed since) and a "Show how" link that opens the walkthrough at the step that deals with it.
- A problem is covered when all of its requirements pass; the status never claims more than the requirements' verdicts.

## 18. Diagram style — Decided (2026-12-24): map cards

The product owner suggested drawing the canvas in the style of DomainMap's architecture views (2026-11-13), approved it as Iteration 3, and on 2026-12-24 chose **DomainMap's map cards** over its C4 boxes. Designs on the "Diagram styles" page of the design canvas (§8). Implemented in `src/ui/ComponentNode.tsx`, `RegionNode.tsx`, `regions.ts`, `ConnectionEdge.tsx`, `Palette.tsx` and `styles.css`:

- **Cards:** white cards with a strip on the left in the category's color (edge teal, compute amber, data store indigo, external gray), the type's icon in that color above the name, "type · category" below it, and a tag in the corner: "Provided" with a lock for the challenge's provided components, otherwise the provider ("AWS"). Roles are pills under the type. A selected card gets a thick accent border and a ring. The connection handles sit on the card's left and right edges.
- **Regions:** a tinted region with a large title behind the components of each provider pack ("AWS") and behind the parties on the internet ("Internet"), around the cards' bounding box; it follows the cards while they are dragged. Regions are only a drawing, computed from the component types: they are not network zones and nothing is validated by them. Network zones (VPCs, subnets) are components of their own, drawn as frames inside the regions (§20).
- **Connections:** a dot where a line starts, the arrowhead in the line's color, and the label as a small pill. After an evaluation the lines take their verdict's color, as before.
- **Overview:** a minimap at the bottom right, in the strips' colors; hidden on narrow screens.
- **Palette:** each type with a strip and an icon in its category's color.
- Light and dark themes have their own tokens. The app keeps its system font: DomainMap's own font (Inter in the designs) is not loaded, so the page makes no requests to font services.
- Cards added by clicking the palette go 360 px to the right of the rightmost card, so that connection labels fit between them.

## 19. Challenge list — Decided (2026-12-24)

The product owner chose **variant A, "home with challenge cards"**, from three designs on page 3 of the design canvas (§8); the others were a list with a preview pane and a picker in the challenge screen's top bar. Implemented in `src/ui/ChallengeHome.tsx` and `src/App.tsx`:

- **Home:** the game opens on a list of the challenges in play order. A short introduction above a grid of cards; each card shows "Challenge N", the difficulty, the title, the challenge's `summary` (a field of the challenge format), the component types its palette offers, how many requirements it has, and a Start challenge button.
- **In a challenge:** a "Challenges" button at the left of the top bar goes back to the list. If the design has changed (anything but positions), a dialog asks first: "Leave this challenge? Your design is not saved." with Leave challenge and Stay (the default, also on Escape).
- Opening a challenge always starts it over. Nothing is remembered between challenges or visits: persistence and progress are not approved.
- No address per challenge yet: the browser's Back button does not go back to the list.

## 20. Network editing — Decided (2026-12-24)

The product owner chose **variant A, "nested zones with drop-to-place"**, on 2026-12-24 from three designs on page 5 of the design canvas (§8); the others kept zones as cards with placement chips (B) and drew a separate network view beside the components (C). With it, C3 ships in a reduced form (below), as proposed with the designs.

The editor reads everything from the types' traits in the packs, so it has no AWS knowledge of its own (`src/game/network.ts`): a type with the `zone` trait is a frame, one with `gateway` a small gateway card, `router` and `traffic-filter` types are edited in the inspector, and every other type is a card as before. The solution stays a SolutionValidator solution: placement is the components' `placement`, attachment and routes are the pack's properties, and the frames' sizes are in `meta.size`.

**Implemented** in `src/game/network.ts`, `src/ui/ZoneNode.tsx`, `GatewayNode.tsx`, `NetworkSections.tsx`, `Canvas.tsx`, `Inspector.tsx` and `ChallengeScreen.tsx`:

- **Zones as frames:** a VPC or a subnet is a tinted frame with its type and name in a header, under the cards and the connections. It is moved by its header (what is in it moves along) and resized from its corners and edges when selected. Nested zones are drawn a shade darker. A new VPC is 640 × 420; a zone dropped into another is 280 × 300.
- **Placement comes from the drawing:** when a card or a zone is dropped, it is placed in the innermost zone around its center (a zone only in a larger one); moved out of every zone, it is no longer placed. While something is dragged, the zone it would go into is highlighted with "Drop to place it in …". A zone grows to hold what is dropped near its edge, and never shrinks by itself. The inspector shows the placement as a chain ("Private subnet in Orders VPC"). Provided and external components are never placed. Since §21, a card stretched over several frames runs in each of them.
- **Gateways:** a type whose gateway trait `connects` zones (an internet gateway) is attached to the outermost zone it is dropped on; one without (a NAT gateway) is placed like a card. The gateway card says "attached to …" or "not attached".
- **Routes in the zone's inspector:** each zone has at most one route table, created by "Add route" and shown as rows of destination and gateway. A zone without its own takes its parent's ("Routes of Orders VPC"), and a zone with neither has "Local routes only". The zone's header shows its routes as a chip. "Add route" is disabled until there is a gateway; deleting a gateway removes its routes.
- **Security groups in the inspector:** a card's inspector lists its security groups (a zone's, its network ACLs), each with its name, its rules and "Detach"/"Remove". "Add security group" creates one with the pack's default rules; "Attach existing…" shares one. A rule reads as a sentence: direction, "from"/"to" the peer (anywhere, the internet, a security group, a zone or a component), "on" a port or all ports, and the effect where the type has one. Rules are numbered from 1, and the evidence says "(rule 1)" for them; the library counts from 0. Attached groups are chips on the card. A group is removed with the last component it is attached to.
- **Palette:** route tables and security groups are not on the canvas, so the palette leaves them out even when the challenge lists them; listing them is what enables the inspector sections. Zones say "A frame: drop things into it", gateways "Drop it onto a network".
- **Ports on connections:** when the target accepts the action on more than one port (a load balancer: HTTP or HTTPS), the chooser asks for the port after the action, and the connection's inspector has a Port select. Security group rules are per port, so a connection without one would leave the check undecidable. This also changes C2: Visitors → the CDN now asks for HTTP or HTTPS.
- **Regions and zones:** the provider regions of §18 stay a drawing around the cards and frames of a provider; zones are drawn inside them.
- **Deleting** a zone removes its route table, the placement of what was in it and the rules and routes that name it.

**C3 in the reduced form** ([challenges.md](challenges.md#c3-three-tier-web-application)): the endpoint setting of the servers and the database is not in the palette, so they stay private (by the pack's default), because [solution-validator#64](https://github.com/apostx/solution-validator/issues/64) would let a public database with an open security group pass `not-reachable`. Security groups are optional: added ones are checked, and a design without them passes, because the pack does not model the VPC's default group ([#65](https://github.com/apostx/solution-validator/issues/65)); the walkthrough says so. C5 waits for [#66](https://github.com/apostx/solution-validator/issues/66).

**Since SolutionValidator 0.26.0** (Iteration 7), the reduced form is lifted: the three issues are fixed. The servers' and the database's endpoint setting is back in C3 and C4, security groups are needed (a component without one gets the VPC's default group, which lets in only its own members), and evidence names the default group: "Orders LB has no security group of its own, so the default one of Orders VPC applies", "No rule of the default security group of Orders VPC matches …". A card's inspector says when the default group applies to it.

**Not built:** network ACLs in a challenge (the editor supports them through their traits, no challenge uses them yet; NAT gateways came with C5 in Iteration 7, gateway endpoints with §25, interface endpoints with §30 and VPC peering with §31), IP address ranges (`level: "detailed"`), and automatic layout of what is placed. Availability zones came with §21.

## 21. High availability editing — Decided (2026-12-25)

The product owner chose **variant A, "stretch a card across subnets"**, on 2026-12-25 from three designs on page 6 of the design canvas (§8); the others kept a card in its main subnet with linked copies in the others (B) and split the VPC into availability zone columns (C). It extends §20: placement still comes from the drawing.

**Implemented** in `src/game/network.ts`, `src/ui/ComponentNode.tsx`, `ZoneNode.tsx`, `NetworkSections.tsx`, `Canvas.tsx`, `ChallengeScreen.tsx`, `src/game/evaluate.ts` and `walkthrough.ts`:

- **A card runs in every frame it is stretched over.** A selected card that can be placed has grips on its left and right sides; dragging one makes the card wider (at least 180 pixels), and its width is kept in `meta.size`. The card is placed in the innermost frames that hold a part of its horizontal middle line: the frame around its center, and every frame that holds at least 48 pixels of the line; a frame that holds another one found (the VPC around two subnets) is left out. Its `placement` lists them left to right. While a card is stretched or dragged, every frame it would run in is highlighted. Zones and gateways stay in one zone, as in §20. The middle line is horizontal, so the subnets of a tier must be side by side, as in AWS diagrams, where the zones are columns.
- **Frames hold a stretched card together:** each frame it runs in grows to hold it from top to bottom, and only the leftmost and the rightmost grow to hold its sides. Dragging one of those frames leaves the card where it is (placement then follows the drawing again); dragging a frame around all of them moves it along.
- **Where a card runs:** the card shows a pill with its frames and their availability zones ("2 subnets · eu-west-1a, eu-west-1b"), only from the model; it claims nothing about redundancy. The inspector's Placement becomes "Runs in", one row per frame with its zone.
- **An availability zone on every subnet:** a challenge lists the values in its palette entry for the subnet type (`failureDomains`, [challenge-format.md](challenge-format.md)), read from the zone trait's `failureDomain` property, so the editor has no AWS knowledge. A new subnet gets the value that the fewest subnets of its network use, the first on a tie (a, b, c, then a again), so that a design is never undecidable only because a zone is missing. The subnet's header has it as a select chip, and its inspector as an Availability zone select; neither can unset it. Challenges without the list (C3) show no zones.
- **Multi-AZ** is an ordinary setting of the database that the palette lists (`multiAz`), a checkbox in the inspector. The design's dashed "Standby" card in the second zone was left out: SolutionValidator decides a database's redundancy from its placement and `multiAz` together, so the database is stretched over the subnets of its subnet group like the other tiers, and a standby card in a subnet the database is not placed in would show something the model does not contain.
- **Why a tier is not redundant:** the results and the walkthrough show the reasons with a `redundant` requirement's evidence: the zones the component runs in, "runs one instance", "does not set Multi-AZ", "not placed in any zone". Since SolutionValidator 0.26.1 the requirement's own evidence carries them; until then the game added the evidence of the component's availability fact ([solution-validator#79](https://github.com/apostx/solution-validator/issues/79)).
- **Walkthrough changes** name the zones a new component is placed in ("App servers, an Auto Scaling group, in Private subnet A and Private subnet B"), and say when a placement changes.
- **Property titles** in evidence keep their abbreviations ("Multi-AZ", "KMS key").

**C4, "Highly available web tier"** ([challenges.md](challenges.md#c4-highly-available-web-tier)), uses it: C3's requirements and `redundant` for the load balancer, the application servers and the database. A card left outside every subnet makes its `redundant` requirement `undecidable` (the library does not know where it runs); such a design also fails `use-app`, so the overall verdict is still decided, and the evidence says that the component is not placed.

**Not built:** zones in vertical stacks (a card stretched downwards) and a sandbox for trying failures. Regions and copies in another region came later (§28).

## 22. Encryption keys — Decided (2026-12-26)

The product owner chose **variant B, "a select and a key badge on the card"**, on 2026-12-26 from three designs on page 7 of the design canvas (§8); the others had only the select (A) and a dashed "encrypted with" line from the store to its key (C).

**Implemented** in `src/ui/PropertyEditor.tsx`, `Inspector.tsx`, `ComponentNode.tsx`, `Canvas.tsx`, `icons.tsx`, `src/game/references.ts` and `src/challenges/challenge.ts`:

- **A property that refers to one component** (an `x-component-ref` string, such as a table's KMS key) is a select in the inspector: "None (default)" and the components it may refer to. The pack's help text says what unset means ("a key AWS manages"). Removing the component clears the reference, as for list items.
- **The types it offers** come from the challenge: a palette entry's `references` names them per property (C7: only `aws.kms-key` for the table's `kmsKey`). Without `references`, every other component is offered. SolutionValidator accepted any store with read or write access levels as a key, so the challenge names the type ([solution-validator#86](https://github.com/apostx/solution-validator/issues/86)); the game does not decide which components are keys. Since 0.28.1 a function or a queue no longer counts as a key, but a bucket or a table still does ([solution-validator#97](https://github.com/apostx/solution-validator/issues/97)), so `references` stays. With no component of those types, the select says to add one from the palette.
- **On the canvas:** a store whose pack `encryption` trait binds a key property shows a key badge with its key's name, and a key's card says what it encrypts ("Encrypts Orders table"). Both only repeat the setting; no line is drawn.
- **The function's grant on the key** stays in its Permissions list (Resource: the key, Access: `encrypt-decrypt`), as before.
- **The security category** (KMS keys) has its own colour and a key icon in the palette, on cards and in the inspector.
- **Wording:** evidence names controls by their labels from the pack ("has deletion protection on"), and a store's own backups are said once ("Orders table keeps no backups", for the library's "{source} keeps no backups of {component}" when both are the same). Hyphenated words in property titles read in lower case inside a sentence ("point-in-time recovery").
- **Walkthrough changes** of the first step no longer list the task's provided components (Customers) as new.

**C7, "Protect the orders data"** ([challenges.md](challenges.md#c7-protect-the-orders-data)), uses it.

**Not built:** editing integers (a table's recovery period) and lists of references (an AWS Backup plan's resources), a key on the S3 bucket, and key rotation, which no requirement checks. Integers came with §26 and lists of references with §25. C18 offers the KMS key's rotation as a setting no requirement checks, next to the secret's rotation, which one does ([challenges.md](challenges.md#c18-keep-the-payment-key-in-a-secret)); the secret's card has a lock icon.

## 23. Sign-in — Decided (2026-12-26)

The product owner chose **variant A, "a select and a badge on the API card"**, on 2026-12-26 from two designs on page 8 of the design canvas (§8). The other, B, also showed a lock on every connection into an API with an authorizer.

**Implemented** in `src/game/references.ts`, `src/ui/Canvas.tsx`, `ComponentNode.tsx` and `icons.tsx`. It reuses §22:

- **The select:** an API's authorizer refers to one component, so the inspector shows the select of §22: "None (default)" and the components of the types the palette entry's `references` lists. C8 lists only Cognito user pools, although the pack also accepts a Lambda authorizer function. With no user pool on the canvas, the select says "Add a Cognito user pool from the palette first." The pack's help text says what unset means ("callers need not authenticate").
- **On the canvas:**
  - The card of a component whose pack `endpoint.authentication` trait binds a property (the API's `authorizer`) shows a badge with the user pool's name and a person icon. Its tooltip reads "Callers sign in with …".
  - The user pool's card says what it signs in for ("Signs in callers of Orders API").
  - Both only repeat the setting: no line is drawn, and nothing says that a requirement passed.
  - A card can have both a key badge and a sign-in badge, and both notes.
- **Cognito user pools** have the security colour and a person icon.
- **No connection to the user pool is needed:** SolutionValidator checks the sign-in on the way through the API. A design that also connects Customers to the user pool works (`pass-customers-connect-to-user-pool`).
- **Walkthrough changes** list new components before the changes to the others, so that a setting never names a component before it is added ("Customer accounts, a Cognito user pool" before "On Orders API, Authorizer: Customer accounts"). This changes the order in every challenge's walkthrough where a step adds a component and also changes another one.

**C8, "Only signed-in customers see their orders"** ([challenges.md](challenges.md#c8-only-signed-in-customers-see-their-orders)), uses it.

**Not built:** Lambda authorizers in the select, locks on connections (variant B), and what a user pool's accounts allow (MFA, sign-up), which no requirement checks.

## 24. Queues — Decided (2026-12-26)

The product owner chose **variant A, "the arrow as connected, with chevrons for the data"**, on 2026-12-26 from two designs on page 9 of the design canvas (§8). The other, B, drew a receive from the queue to the function, the way the orders flow, and stored it the library's way round.

**Implemented** in `src/ui/ConnectionEdge.tsx`, `edgeGeometry.ts`, `Canvas.tsx`, `Inspector.tsx` and `icons.tsx`, and in `src/game/solution.ts` and `messages.ts`:

- **The messaging category** (SQS queues, SNS topics) has a magenta colour in the palette, on cards, in the inspector, on the challenge cards and in the minimap. Queues have a tray icon, topics a broadcast icon. The minimap also gets the security colour, which it lacked.
- **A connection whose data flows to its source**, such as a function that receives from a queue:
  - The arrow still points from the function to the queue, as SolutionValidator models it.
  - Two magenta chevrons on the line point back to the function.
  - The pack decides which actions these are (`flow: "reverse"` on the core pack's `receive`); the game does not.
- **The inspector** of such a connection says "The data flows the other way: from Order queue to Process orders.", and that the function opens the connection.
- **Drawing is unchanged:** drag from the function to the queue and choose Receive. A connection from the queue to the function gets Invoke, the only action a function accepts, and SolutionValidator rejects it: the first typical mistake of C9.
- **Results name chains the way the data flows** ("… → Order queue → Process orders → Orders table"), as the library's chain steps say (`flow: "reverse"`).

**C9, "Absorb order spikes with a queue"** ([challenges.md](challenges.md#c9-absorb-order-spikes-with-a-queue)), uses it.

**Not built:** drawing a receive in the data's direction (variant B), and other connection points for such connections: the receive arrow meets the send arrow at the queue's left side.

## 25. Gateway endpoints — Decided (2026-12-27)

The product owner chose **variant A, "each setting where the model keeps it"**, on 2026-12-27 from two designs on page 10 of the design canvas (§8). The other, B, set everything on the endpoint: its services as chips, and a checklist of subnets whose route tables it wrote, which the subnets showed read-only.

**Implemented** in `src/ui/PropertyEditor.tsx`, `Inspector.tsx`, `NetworkSections.tsx`, `GatewayNode.tsx` and `Canvas.tsx`, and in `src/game/network.ts`, `messages.ts` and `src/challenges/challenge.ts`:

- **A list of references** (an array of `x-component-ref` strings, such as a gateway endpoint's `services`) is a checklist in the inspector: each component it may refer to, with its type ("Reports bucket · S3 bucket"). Unchecking the last one removes the property, so the pack default applies. A chosen component the challenge does not offer stays listed, so that it can be unchecked. With `maxItems`, the other boxes are disabled once the list is full.
- **The types it offers** come from the palette entry's `references`, as for a single reference (§22); `references` now also accepts a list of references. C6 offers only S3 buckets.
- **A gateway's services** (the pack's `gateway.services` trait) get a note under the checklist: each subnet that uses them needs a route to them.
- **Routes to a service:** the Destination select of a zone's routes offers, besides the internet, each component that a gateway attached to the zone or to a zone it is in serves, under "Served by an endpoint". Choosing one sets the gateway to an endpoint that serves it, unless the route already uses one. The help text says when a bucket or table becomes a destination. Whether the route works is decided by SolutionValidator.
- **On the canvas:** a gateway endpoint's card says what it serves ("serves Reports bucket") under where it is attached. The subnet's route chip shows the route ("Reports bucket → S3 endpoint"), as for other routes.
- **Wording:** the evidence of a private chain says "No connection of the chain goes through the internet", for the library's "intent".

**C6, "Private access to object storage"** ([challenges.md](challenges.md#c6-private-access-to-object-storage)), uses it.

**Not built:** setting routes from the endpoint (variant B), endpoint policies, and the prefix lists AWS uses for these routes: a route names the bucket, as the pack models it. Interface endpoints came with §30.

## 26. Number settings — Decided (2026-12-27)

The product owner chose **variant A, "a number box with the unit"**, on 2026-12-27 from two designs on page 11 of the design canvas (§8), for the backup retention of C13's database. The other, B, was a slider over the allowed range with a mark at the default; it made exact values hard to hit and only suits small ranges. The owner also decided how an on/off setting without a pack default starts.

**Implemented** in `src/ui/PropertyEditor.tsx`, `ChallengeScreen.tsx` and `src/styles.css`, and in `src/game/settings.ts`, `walkthrough.ts` and `messages.ts`:

- **A whole-number setting** (a property of type `integer`) is a number box. Its unit comes from the pack's title ("days" from "Backup retention (days)") and stands after the box; the range and the default from the schema stand under it ("From 0 to 35. The default is 1."), then the pack's help.
- **Only valid values are stored:** a whole number within the schema's `minimum` and `maximum`. While the box holds anything else, it and the range are marked invalid, and leaving the box shows the stored value again. An empty box, or "Use the default" (shown while a value is set), removes the property, so the pack default applies; the box then shows the default as its placeholder.
- **On/off settings without a pack default start off.** When the player adds a component, every boolean property that the challenge lists for its type and that has no default in the pack is set to off, as a new subnet gets an availability zone (§21), so that a design is never undecidable only because the player has not touched a checkbox, and an unchecked box means what it shows. Only RDS's TLS only is such a setting so far. The walkthrough's solutions set it explicitly.
- **Whole-number settings without a pack default start at their minimum** (iteration 27, chosen under the delegation of §8 for C25): a new AWS Backup plan's retention starts at 1 day, so that its backup requirements are decided (as failing) instead of `undecidable`. The box cannot be emptied, and "Use the default" is not offered, because there is no default to fall back to; an empty box shows the stored value again. The other option, leaving it unset with a "Not set" note, would let a completed design be `undecidable` (§12).
- **Wording:** the walkthrough says "Backup retention: 7 days", and evidence names a setting without its unit ("does not set backup retention") and says "1 day" for one.

**C13, "A database that survives a zone failure"** ([challenges.md](challenges.md#c13-a-database-that-survives-a-zone-failure)), uses it.

**Not built:** decimal numbers (`number`), whole-number settings without a default or a minimum, and free text outside a list item and lists of strings other than regions (§28); the editor still says "this kind of setting cannot be edited yet" for them.

## 27. Results per component — Decided (2026-12-27)

The product owner chose **variant A, "the components as rows under the requirement"**, on 2026-12-27 from two designs on page 12 of the design canvas (§8). The other, B, marked the components on the canvas after a click on the requirement, with the rest of the diagram faded; it added a canvas state and kept the reasons in the drawer, away from the marks.

**Implemented** in `src/ui/ResultsDrawer.tsx`, `VerdictBadge.tsx`, `ChallengeScreen.tsx` and `src/styles.css`, and in `src/game/results.ts`:

- **Which requirements:** those that SolutionValidator checks for each matching component on its own (`redundant` without `together`, `failover`, `encrypted`, `recoverable` and `configured`). Their results carry `items` (since 0.27.0): one per matching component, sorted by id, with its own verdict and evidence.
- **When two or more components match,** the requirement's text is followed by "1 of 2 components meet it." and one row per component: a smaller badge with the component's own verdict (Pass, Fail or Undecidable), its name and its evidence. Undecidable components are named apart ("1 of 3 components meet it; 1 is undecidable."), never counted as passing or failing.
- **Clicking a component's name** selects it on the canvas and opens it in the inspector, as clicking a connection does.
- **With one matching component, or none,** the requirement looks as before: its own evidence says everything, and a requirement that matches nothing keeps its `SELECTOR_EMPTY` evidence.
- The requirement's own verdict and the count of requirements met are unchanged: they are SolutionValidator's.

It works in every challenge without changes to their files, whenever a player gives a role to two components or adds two components of a selected type. C14 has a fixture for it: a second web application that runs in one zone.

**Not built:** `any-of` groups (`members`) would use the same rows, one per alternative, but no challenge uses `any-of` yet. The walkthrough's "Checked by SolutionValidator" list shows only the requirements' verdicts, as before.

## 28. Regions — Decided (2026-12-27)

The product owner chose **variant A, "the region as a setting, shown on the card"**, on 2026-12-27 from two designs on page 13 of the design canvas (§8), for C15's orders table. The other, B, split the AWS area into a lane per region, with a card's lane as its region and a dashed ghost card for each replica; it needed more room and a new canvas logic, and every listed region would have had a lane, even an empty one.

**Implemented** in `src/game/region.ts`, `src/challenges/challenge.ts`, `src/ui/PropertyEditor.tsx`, `Inspector.tsx`, `ComponentNode.tsx`, `Canvas.tsx`, `ChallengeScreen.tsx`, `icons.tsx` and `src/styles.css`:

- **The challenge lists the regions.** A palette entry of a type whose pack's `redundancy` trait binds a region (`region`) may have `regions`, such as `["eu-west-1", "eu-central-1", "us-east-1"]`, like `failureDomains` for subnets (§21).
- **The region is a select** in the inspector, with those regions. A component the player adds gets the first one, as a new subnet gets an availability zone, so that a design is never undecidable for want of a region.
- **Replica regions** (the trait's `replicaRegions`, a list of strings) are a checklist of the same regions, and so are the regions a backup plan copies to (the `backup` trait's `copyRegions`, iteration 27). A type with copy regions but no region of its own, such as the backup plan, may list `regions` too. The component's own region is marked "its own region" but stays offered: a replica there is a typical mistake, and SolutionValidator says why it fails.
- **The card shows its region** (a pin) and, with a dashed border, each replica region ("Replica in eu-central-1"). The canvas layout does not change: every AWS component stays in the one AWS area (§18).
- The properties come from the pack's trait, so the game knows no provider. Whether a component survives the loss of a region is SolutionValidator's verdict (`redundant` with `level: "region"`).

**C15, "Keep a copy of the orders in another region"** ([challenges.md](challenges.md#c15-keep-a-copy-of-the-orders-in-another-region)), uses it, and C25 uses the copy regions ([challenges.md](challenges.md#c25-one-backup-plan-for-every-store)).

**Copies through other components:** S3 replication's `replicateTo` is a list of references, a checklist (§25), and needs no new control. Since SolutionValidator 0.44.0 it is one-way ([solution-validator#131](https://github.com/apostx/solution-validator/issues/131)), and C15 uses it (iteration 25).

**Not built:** a read replica's `replicaOf`. Regions of components in zones (a VPC's region) and region lanes on the canvas (variant B) are not built either.

## 29. Failover records — Decided (2026-12-27)

C16 needs a Route 53 record's targets, a list of items, each with a reference and an on/off health check. The roadmap planned designs only if the health check needed more than a checkbox like the others; it did not, so this was built without designs:

- **An on/off field of a list item is a checkbox** in the item, next to its other fields ("Health check"). Off removes the field, because an item without it means off, as the pack documents.
- **`references` covers lists of items** that have a field referring to a component, such as `{"targets": ["aws.api-gateway"]}`: the item's select offers only those types. Before an API exists, "Add target" is disabled with "Add an API Gateway from the palette first." SolutionValidator accepts any component as a record's target ([solution-validator#133](https://github.com/apostx/solution-validator/issues/133)), so the challenge names the type, as it does for keys (§22).
- **The record's card** has a signpost icon. It shows no targets or routing, like an API's card shows no routes. Route 53 is global, so the card has no region.

Implemented in `src/ui/PropertyEditor.tsx`, `src/challenges/challenge.ts` and `src/ui/icons.tsx`.

**C16, "Survive a region outage"** ([challenges.md](challenges.md#c16-survive-a-region-outage)), uses it. The candidate's two web tiers behind load balancers became two regional APIs: a load balancer's region comes from its VPC, which would need a VPC and subnets in each region, while an API's region is the setting of §28.

**Not built:** the domain name (free text outside a list item), and the targets' order or failover role on the card.

## 30. Interface endpoints — Decided (2026-12-28)

**Variant A, "a card that says what it reaches"**, was chosen on 2026-12-28 under the delegation for iterations 21 to 40 (§8), from two designs on page 14 of the design canvas, for C26's Secrets Manager endpoint. The other, B, also drew each connection whose target the endpoint serves through the endpoint card, labelled "through the endpoint", and listed those connections in the inspector. It showed the path at a glance, but the game would draw it, not SolutionValidator: the line would go through the endpoint even when its security group or private DNS makes the read fail, which claims more than the library established.

**Implemented** in `src/game/network.ts`, `src/ui/Canvas.tsx` and `src/ui/icons.tsx`:

- **An interface endpoint is an ordinary card** (its type has no zone, gateway, router or filter trait), placed in subnets by geometry like a function, so it can stretch over a subnet in each zone (§21). Its security groups are edited in the inspector like any card's (§20).
- **Its services are a checklist** (§25), offering the types the palette's `references` names (C26: Secrets Manager secrets), and **Private DNS is a checkbox**, on by default as in the pack.
- **The card says what it reaches** ("Reaches Payment key") and whether private DNS is on, read from the pack's `private-endpoint` trait (its `services` and `resolves` properties, or the schema default), so the game knows no provider.
- **Connections stay direct:** the player connects the function to the secret, as the model has no connection to the endpoint. Whether the read goes through the endpoint, and so stays off the internet, is SolutionValidator's verdict (`reachable` with `private: true`).
- **Icon:** a plug, in the network colour.

**C26, "Read a secret without the internet"** ([challenges.md](challenges.md#c26-read-a-secret-without-the-internet)), uses it.

**Not built:** connections drawn through the endpoint (variant B), endpoint policies, and the endpoint's own DNS names, which the model does not follow.

## 31. VPC peering — Decided (2026-12-28)

**Variant A, "routes in the subnets, the peering as a card"**, was chosen on 2026-12-28 under the delegation for iterations 21 to 40 (§8), from two designs on page 15 of the design canvas, for C27's two VPCs. The other, B, drew the peering connection as a bridge on the boundary between the two VPCs, with the connection passing through it, and its inspector set a route to the other VPC in each checked subnet ("Route from these subnets"). It was quicker, but the game would write routes for the player and hide the step the challenge teaches, the route back, and the line through the bridge would be drawn by the game, not established by SolutionValidator. It also departed from §25, where routes are set in the zone, not from the endpoint.

**Implemented** in `src/game/network.ts`, `src/ui/NetworkSections.tsx`, `src/ui/Canvas.tsx` and `src/ui/icons.tsx`:

- **A network link is an ordinary card** (its type has the `network-link` trait and no zone, gateway, router or filter trait), drawn outside the VPCs. The networks it connects are a checklist (§25), offering the types the palette's `references` names (C27: VPCs).
- **The card says what it connects** ("Connects Reporting VPC and Shop VPC"), read from the trait's `networks` property, so the game knows no provider.
- **Routes stay in the zone's inspector** (§20). Once a link names the zone's network, or a zone it is in, the destination select offers the link's other networks under "Linked networks", and choosing one picks a link that connects it as the gateway. The gateway select offers network links next to gateways, and a zone can add a route when the solution has either.
- **The help text** of the routes says "Another network is a destination once a VPC peering connection connects it to this one" when the palette offers a network link, with the type's label from the pack.
- **Icon:** a chain link, in the network colour.

Whether traffic crosses the link is SolutionValidator's verdict: without the route back it fails (`LINK_RETURN_ROUTE_MISSING`), and without a route through the link too (`LINK_ROUTE_MISSING`).

**C27, "Connect two VPCs"** ([challenges.md](challenges.md#c27-connect-two-vpcs)), uses it.

**Not built:** subnets of the other network as destinations (the pack allows them; the select offers whole networks), transit gateways and hubs, VPN connections, and the links drawn on the canvas between the card and its networks.

## 32. Undo and redo — Decided (2026-12-28)

**Variant A, "two buttons in the top bar"**, was chosen on 2026-12-28 under the delegation for iterations 21 to 40 (§8), from two designs on page 16 of the design canvas. The other, B, was a floating bar at the bottom of the canvas. It named what Undo would take back ("Moved Shop–Reporting peering") and counted the steps. It told the player what would happen, but every kind of change would need a name written for it, and the bar covered the canvas where designs grow.

**Implemented** in `src/game/history.ts` and `src/ui/ChallengeScreen.tsx`:

- **Buttons:**
  - Undo and Redo are icon buttons in the top bar, before Show brief.
  - Their tooltips give the shortcut ("Undo (Ctrl+Z)"; "⌘Z" on a Mac).
  - Each is disabled when there is nothing to undo or redo.
- **Shortcuts:**
  - Undo: Ctrl+Z.
  - Redo: Ctrl+Shift+Z or Ctrl+Y.
  - On a Mac, ⌘Z and ⇧⌘Z.
  - In a text or number field, the field's own undo applies.
- **One step:**
  - adding or removing a component or a connection;
  - a move or a resize, when the drag ends;
  - a change in the inspector.

  Typing in one field (a name, a number, an item's text) is one step until another change. Selecting, evaluating and opening the walkthrough are not steps.
- **History:**
  - Undo goes back up to 100 steps.
  - A new change after an undo drops the steps that could be redone.
  - The history ends with the challenge: nothing is saved, because persistence is not approved (§19).
- **In the walkthrough** both buttons are disabled, because the player's own design is kept as it was.
- **After an undo,** the results say that the design changed since the evaluation, as after any change. Leaving after undoing every change does not ask, because the design is back at the start.

**Not built:** naming the step in the button (variant B), a list of the steps, and undo inside the walkthrough.

## 33. Open questions

These come from the vision or from the work so far. None is decided; ask the product owner before building anything that depends on them.

| # | Question | Notes |
|---|---|---|
| Q5 | Is a sandbox (free design) mode wanted later? | Not a first-release requirement. |
| Q8 | Should GitHub Pages serve every `main` push or only releases? | Currently every push to `main`. |

Decided: Q1 (§11), Q2 (§12), Q3 (§14), Q4 (§13), Q6 (§15), Q7 (§16), Q9 (§17), Q10 (§18). The network editor's layout, the high availability editing, the encryption key select, the sign-in badge, the receive chevrons, the gateway endpoint controls, the number box, the rows per component, the region setting, the failover record's targets, the interface endpoint's card, the VPC peering card and undo were chosen without an open question (§20 to §32).
