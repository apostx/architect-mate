# Challenges

> **Status:** 2026-12-28 · C1 to C16, C18, C19, C20, C21, C22, C23, C24, C25, C26 and C27 are implemented, with guided walkthroughs, and checked with SolutionValidator 0.44.0. The others are candidates: C17 is blocked ([#101](https://github.com/apostx/solution-validator/issues/101)), and C28 to C32 are planned for iterations 32 to 39.

This document records the direction for challenge content ([design.md §9](design.md#9-challenge-content--decided-2026-11-12)), candidate challenges, and what SolutionValidator cannot check yet.

## Direction

- The developer AI writes the challenges. The first ones are simple.
- A challenge reads like a scenario question from an AWS certification exam: a short story ("A startup wants … They require …"), then the player designs the solution.
- Later challenges may resemble system design interview problems, where SolutionValidator can check them.
- Every requirement of a challenge maps to a SolutionValidator requirement. A challenge must not promise a check the library cannot make.

## What SolutionValidator can check (v0.44.0)

Requirement types:

| Type | Meaning |
|---|---|
| `reachable` | A matching target can be reached from a matching source through a chain of working intents (optionally for an action or port on the last hop). With `via`, the chain must pass through matching components, in order (since 0.16.0); with `viaEvery`, every chain must (since 0.29.0). With `private`, no hop of the chain may go through the internet, as with a gateway VPC endpoint instead of a NAT gateway (since 0.29.0). With `everyMessage`, the chain may not pass a component that gives each message to one of several receivers, such as a queue that two functions receive from (since 0.41.0). |
| `not-reachable` | No matching target is directly accessible from a matching source, whether or not an intent exists. Each port of the target is tried on its own (since 0.23.1); `port` checks only that one. |
| `uses` | The solution contains at least `min` and at most `max` components that match a selector; `max: 0` forbids them (since 0.16.0). |
| `redundant` | Every matching component runs in more than one failure domain (managed by the provider or spread by the design). With `level: "region"`, in more than one region; with `together`, the matches survive together (since 0.21.0). |
| `authenticated` | Every chain that reaches the target passes an endpoint whose callers must sign in (since 0.20.0). |
| `encrypted` | Every matching component encrypts its data at rest, optionally with a customer-managed key (since 0.19.0). |
| `failover` | Traffic through a matching forwarder (a Route 53 record, a load balancer) still reaches a target when a target, a zone or a region fails (since 0.22.0). |
| `recoverable` | Every matching component can be restored from backups, its own or a backup plan's, optionally with point-in-time recovery, a minimum retention or copies in another region (since 0.23.0). It says nothing about recovery point or recovery time objectives. |
| `configured` | Every matching component has the listed controls on: encryption in transit, versioning, access logging, deletion protection (since 0.26.0). |
| `any-of` | Passes when any of its alternatives (other requirements) passes; each alternative's result is kept (since 0.28.0). No challenge uses it yet. |

Selectors pick components by provided `id`, `type`, `category`, `trait` or a `role` the player assigns. The `aws` pack (0.24.0) has API Gateway (with direct integrations to DynamoDB and S3, and authorizers), Lambda, DynamoDB, S3, SQS, SNS, EventBridge, Kinesis, Data Firehose, CloudFront (with origin access control), Route 53 records, Application Load Balancer, EC2, Auto Scaling groups, ECS services, EKS clusters, RDS (with Multi-AZ), ElastiCache, DAX, EFS, KMS keys, Secrets Manager secrets, Cognito user pools, VPC, subnets, internet, NAT and egress-only gateways, route tables, security groups, network ACLs, gateway VPC endpoints, interface VPC endpoints (since 0.32.0), VPC peering connections and transit gateways (since 0.30.0), and virtual private gateways, Site-to-Site VPN connections and Direct Connect connections to on-premises networks (since 0.31.0). Regions and cross-region copies are modeled since 0.21.0, backups since 0.23.0, and since 0.24.0 the VPC's default security group and internet gateways that carry connections only for components with public addresses. Since 0.27.0, requirements that check each matching component also return each component's result (`items`); the game shows them as rows under the requirement ([design.md §27](design.md#27-results-per-component--decided-2026-12-27)). Since 0.35.0, `configured` can also require a web application firewall (API Gateway, CloudFront, load balancers), a dead-letter queue (functions, queues) and rotation (KMS keys, secrets). Since 0.36.0, components that nothing connects to the solution get a warning (`COMPONENT_UNCONNECTED`). Since 0.40.0, security groups attached to the same component are evaluated together, so traffic passes when any of them allows it. 0.42.0 adds a Google Cloud pack, which the game does not load. Check the library's `docs/formats.md` at the installed release tag before writing a challenge ([CLAUDE.md](../CLAUDE.md#solutionvalidator-dependency)).

## Candidates

Each candidate must be verified against SolutionValidator before it is implemented: a reference solution passes and typical mistakes fail.

### C1. Serverless orders API

**Approved as the first challenge** ([design.md §11](design.md#11-first-challenge--decided-2026-11-12)). **Verified** against SolutionValidator v0.13.0 on 2026-11-12, implemented in [`src/challenges/serverless-orders-api.json`](../src/challenges/serverless-orders-api.json), and checked again with v0.17.0 on 2026-12-24.

*A small online shop wants its customers to place orders through a public HTTPS API. The development team is small and does not want to manage servers, so the order logic must run in AWS Lambda. Every order must be stored, and the order data must not be directly accessible from the internet.*

Palette: API Gateway (endpoint, routes), Lambda (permissions), DynamoDB, S3 (public access), and EC2 (endpoint, permissions) as a distractor since Iteration 2. Provided: Customers (`core.internet`, locked). Role: `order-store`. Analysis: logical level, `pack-defaults`.

| Requirement | SolutionValidator check |
|---|---|
| `place-orders` | `reachable` from Customers to the `order-store` role, `via` a Lambda function, last action `write` |
| `https-api` | `reachable` from Customers to `aws.api-gateway` on port `https` |
| `private-orders` | `not-reachable` from Customers to the `order-store` role (every action it controls) |
| `uses-lambda` | `uses` `aws.lambda`, at least 1 |
| `no-servers` | `uses` `aws.ec2`, at most 0 (since Iteration 2) |

Verification ([fixtures](../test/fixtures/challenges/serverless-orders-api/), [test](../test/challenges.test.ts)):

- Pass: the reference (API Gateway → Lambda → DynamoDB), a private S3 bucket as the order store, and a solution that leaves the API endpoint and the bucket's public access unset (pack defaults: public API, private bucket).
- Fail: no permission or read-only permission on the table; a public bucket; no route; a private API; no API Gateway; no Lambda (the API writes to the table through a service integration); a Lambda in the design that the orders bypass; an EC2 instance instead of the function; the reference with an extra EC2 instance; customers writing into a bucket; a missing connection; a connection that reads instead of writing; the role on the function.
- Incomplete (not evaluated): the role is not assigned.
- Every requirement and every connection is decidable in all of them. Under `strict` assumptions, unset settings would make them `undecidable`; that is why the challenge uses `pack-defaults`.
- **The order path goes through Lambda** (`via`, since 0.16.0). It became necessary with 0.15.0: API Gateway can now write to DynamoDB directly ([#44](https://github.com/apostx/solution-validator/issues/44)), so without `via` a design with an unconnected Lambda function would pass every requirement although the order logic does not run in Lambda (fixture `fail-lambda-bypassed`).
- **No servers** is checked since Iteration 2 (approved 2026-12-24): EC2 is in the palette as a distractor and `no-servers` forbids it (`uses` with `max: 0`, [#30](https://github.com/apostx/solution-validator/issues/30)). An EC2 instance in the order path also fails `place-orders` ("not through a Lambda function").
- Reported while verifying: [#41](https://github.com/apostx/solution-validator/issues/41)–[#45](https://github.com/apostx/solution-validator/issues/45), all resolved by 0.15.0 ([validator-issues.md](validator-issues.md)).

### C2. Static website with a private bucket

**Implemented in Iteration 2** ([`src/challenges/static-website.json`](../src/challenges/static-website.json)), verified against SolutionValidator 0.17.0 on 2026-12-24.

*A marketing team publishes a static website: HTML pages, styles and images. Visitors around the world should load it quickly, so it must be served through a content delivery network. The files are kept in an S3 bucket, and the bucket itself must not be publicly accessible.*

Palette: CloudFront (origins), S3 (public access), and API Gateway and Lambda as distractors. Provided: Visitors (`core.internet`, locked). Role: `site-content`. Analysis: logical level, `pack-defaults`.

| Requirement | SolutionValidator check |
|---|---|
| `load-site` | `reachable` from Visitors to the `site-content` role, `via` a CloudFront distribution, last action `read` |
| `private-bucket` | `not-reachable` from Visitors to the `site-content` role |

Verification ([fixtures](../test/fixtures/challenges/static-website/)):

- Pass: the reference (CloudFront with an origin for a private bucket; origin access control lets the distribution read it), and the same with the bucket's public access left unset (private by default).
- Fail: a public bucket behind the CDN; visitors reading a public bucket without a CDN; visitors reading the private bucket directly; a distribution without an origin; a missing connection; an API Gateway in place of the CDN; a distribution that writes to the bucket; the role on the distribution.
- Incomplete: the role is not assigned.
- Every requirement and every connection is decidable. There is no HTTPS requirement: CloudFront accepts both http and https, so a connection without a port would leave a port requirement `undecidable` (`PORT_NOT_STATED`).

### C3. Three-tier web application

**Implemented in Iteration 5** ([`src/challenges/three-tier-web-app.json`](../src/challenges/three-tier-web-app.json)), verified against SolutionValidator 0.22.0 on 2026-12-24 in the reduced form of [design.md §20](design.md#20-network-editing--decided-2026-12-24), and against 0.26.0 on 2026-12-25 in the full form.

*A growing online shop moves its web application to AWS. The application runs on a group of EC2 instances, and the orders are kept in a PostgreSQL database on RDS. Customers use the shop over HTTPS. Their requests must go through a load balancer, which forwards them to the application servers; the servers use the database. Neither the application servers nor the database may be reachable from the internet.*

Palette: VPC, subnet, internet gateway, route table and security group (no properties: they are edited through the zones' and cards' network sections), an Application Load Balancer (scheme, targets), an Auto Scaling group and an RDS database (endpoint). Provided: Visitors (`core.internet`, locked). Roles: `app-tier`, `database`. Analysis: logical level, `pack-defaults`. Difficulty: intermediate.

| Requirement | SolutionValidator check |
|---|---|
| `https-lb` | `reachable` from Visitors to a type `aws.alb`, `port` https |
| `use-app` | `reachable` from Visitors to the `database` role, `via` an `aws.alb`, then the `app-tier` role |
| `private-app` | `not-reachable` from Visitors to the `app-tier` role |
| `private-db` | `not-reachable` from Visitors to the `database` role |

Verification ([fixtures](../test/fixtures/challenges/three-tier-web-app/)):

- Pass: the reference (the load balancer in a public subnet with a route to the internet gateway, the servers and the database in a private subnet, security groups that let each tier in only from the one in front).
- Fail: the reference without security groups (the VPC's default group lets in only its own members, so visitors cannot reach the load balancer; since 0.24.0, [#65](https://github.com/apostx/solution-validator/issues/65)); the load balancer in the private subnet; no route to the internet gateway; the gateway not attached to the VPC; an internal load balancer; visitors over HTTP; the servers' security group expecting HTTPS from the load balancer; no load balancer target; the database's security group open to the internet instead of the servers; the database with a public endpoint in the public subnet and open to the internet (`private-db`; since 0.23.1, [#64](https://github.com/apostx/solution-validator/issues/64)); the servers likewise (`private-app`).
- Incomplete: the database role is not assigned.
- Every requirement and every connection is decidable. The editor asks for the port of every connection to the load balancer, so its security group's port rules can be checked.

The walkthrough has three steps (a private subnet with the servers and the database; a public subnet, the internet gateway, a route table and the load balancer; the target and the security groups) and four typical mistakes. It explains the VPC's default security group: without its own group, the load balancer turns the visitors away.

Until 0.26.0 (Iteration 7), C3 shipped in a reduced form: the endpoint setting was not in the palette ([#64](https://github.com/apostx/solution-validator/issues/64)) and security groups were optional ([#65](https://github.com/apostx/solution-validator/issues/65)).

### C4. Highly available web tier

**Implemented in Iteration 6** ([`src/challenges/highly-available-web-tier.json`](../src/challenges/highly-available-web-tier.json)), verified against SolutionValidator 0.22.0 and 0.26.0 on 2026-12-25, with the editing of [design.md §21](design.md#21-high-availability-editing--decided-2026-12-25).

*The online shop from C3 runs in one availability zone of eu-west-1, and an outage of that zone stopped it for an afternoon. The load balancer, the application servers and the PostgreSQL database must each run in at least two zones. As before, customers use the shop over HTTPS through the load balancer, and neither the servers nor the database may be reachable from the internet.*

Palette: as C3, with `failureDomains` eu-west-1a, eu-west-1b and eu-west-1c on the subnet, and the RDS database's `multiAz` setting besides its endpoint. Provided: Visitors (locked). Roles: `app-tier`, `database`. Analysis: logical level, `pack-defaults`. Difficulty: intermediate.

| Requirement | SolutionValidator check |
|---|---|
| `https-lb`, `use-app`, `private-app`, `private-db` | As in C3 |
| `ha-lb` | `redundant`, select type `aws.alb` |
| `ha-app` | `redundant`, select the `app-tier` role |
| `ha-db` | `redundant`, select the `database` role |

A component is redundant when its placements span two or more failure domains (`availabilityZone` on `aws.subnet`); an RDS database also needs `multiAz`, or it runs one instance.

Verification ([fixtures](../test/fixtures/challenges/highly-available-web-tier/)):

- Pass: the reference (a public and a private subnet in each of two zones, the load balancer stretched over both public subnets, the servers and a Multi-AZ database over both private ones, one route table associated with both public subnets, security groups as in C3).
- Fail: the reference without security groups (`https-lb`, `use-app`, as in C3); a public Multi-AZ database in the public subnets, open to the internet (`private-db`); the three-tier design in one zone (`ha-*`); the database without Multi-AZ (`ha-db`); Multi-AZ on, but the database in one subnet (`ha-db`); both private subnets in the same zone (`ha-app`, `ha-db`); the servers in one subnet (`ha-app`); the load balancer in one subnet (`ha-lb`); the second public subnet without the internet route (`https-lb`, `use-app`: every zone the load balancer runs in must be reachable).
- Every requirement and every connection of a fixture is decidable. Subnets without a zone would make the tiers in them `undecidable` (`REDUNDANCY_UNKNOWN`), so the editor gives every new subnet one. A card left outside every subnet makes its `redundant` requirement `undecidable` (`NOT_PLACED` in the availability fact); such a design also fails `use-app`, so the overall verdict is decided.

The walkthrough has three steps (private subnets in two zones with the servers and a Multi-AZ database; public subnets in both zones with the internet gateway, the route table and the load balancer; the target, the connections and the security groups) and four typical mistakes (no standby, both private subnets in one zone, the servers in one subnet, the second public subnet without a route).

Since 0.26.1, the library's evidence for `redundant` says why a component is not redundant (one instance, the zones it runs in, not placed); until then the game added the reasons from the availability facts ([#79](https://github.com/apostx/solution-validator/issues/79)).

### C5. Private servers that download updates

**Implemented in Iteration 7** ([`src/challenges/private-servers-download-updates.json`](../src/challenges/private-servers-download-updates.json)), verified against SolutionValidator 0.26.0 on 2026-12-25. It was blocked until 0.24.0: a private subnet routed straight to the internet gateway passed ([#66](https://github.com/apostx/solution-validator/issues/66)).

*A company runs its order processing application on EC2 instances in an Auto Scaling group, in a VPC. The instances must download operating system and security updates from the vendor's update servers on the internet, over HTTPS. The security team requires that the instances have no public IP addresses, and that nothing on the internet can open a connection to them.*

Palette: VPC, subnet, internet gateway, NAT gateway, route table and security group (edited through the zones' and cards' network sections), and an Auto Scaling group (no properties: its endpoint stays private, so the servers have no public addresses and need the NAT gateway). Provided: Update servers (`core.internet`, locked), to the right of the VPC, so that the connection reads from left to right. Role: `app-tier`. Analysis: logical level, `pack-defaults`. Difficulty: intermediate.

| Requirement | SolutionValidator check |
|---|---|
| `updates` | `reachable` from the `app-tier` role to Update servers, `port` https |
| `private-app` | `not-reachable` from Update servers to the `app-tier` role |

`private-app` passes whenever the servers are private, which the palette ensures; it states the scenario's constraint and is the first walkthrough step.

Verification ([fixtures](../test/fixtures/challenges/private-servers-download-updates/)):

- Pass: the reference (the servers in a private subnet routed to a NAT gateway in a public subnet, which is routed to the internet gateway; the servers' security group lets HTTPS out to the internet), and the same without the security group (the VPC's default group allows all outbound traffic).
- Fail (`updates`, `PATH_MISSING`): the private subnet routed straight to the internet gateway (`GATEWAY_NEEDS_PUBLIC_ADDRESS` on the connection); the NAT gateway in the private subnet; the servers in the public subnet; no route in the public subnet; no internet gateway; no route in the private subnet; a security group without an outbound rule; a security group that lets only HTTP out.
- Every requirement and every connection is decidable. The editor asks for the port of the connection to Update servers (HTTP or HTTPS); without one, `updates` would be `undecidable` (`PORT_NOT_STATED`).

The walkthrough has two steps, because there are two requirements and every step must meet more of them (the servers in a private subnet with their security group; the public subnet, the internet gateway, the NAT gateway, both route tables and the connection), and four typical mistakes (the private route to the internet gateway, the NAT gateway in the private subnet, the public subnet without a route, the servers in the public subnet). The glossary has a NAT gateway term.

### C6. Private access to object storage

**Implemented in Iteration 14** ([`src/challenges/private-access-to-object-storage.json`](../src/challenges/private-access-to-object-storage.json)), verified against SolutionValidator 0.31.0 on 2026-12-27, with the gateway endpoint controls of [design.md §25](design.md#25-gateway-endpoints--decided-2026-12-27). It is the twelfth challenge in the list, and advanced.

*Every night, a Lambda function in the online shop's VPC builds sales reports and writes them to an S3 bucket. Nobody on the internet may reach the bucket, and security requires that the reports never cross the internet on their way to it: no NAT gateway, no internet gateway.*

**Setup:**
- **Palette:**
  - VPC, subnet, gateway VPC endpoint (services; only S3 buckets are offered), internet gateway and NAT gateway;
  - the route table (the Routes section);
  - Lambda function (permissions) and S3 bucket (public access).
- **Provided:** Internet (`core.internet`, locked).
- **Roles:** `report-writer` and `report-store`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** advanced.

| Requirement | SolutionValidator check |
|---|---|
| `private-reports` | `not-reachable` from the internet to the `report-store` role |
| `write-reports` | `reachable` from the `report-writer` role to the `report-store` role, action `write` |
| `avoid-the-internet` | the same, with `private: true`: no hop of the chain goes through the internet |

**Verification** ([fixtures](../test/fixtures/challenges/private-access-to-object-storage/)):
- **Pass:** the reference: the function in the private subnet writes through the endpoint, by the subnet's route to the bucket.
- **Fail:**
  - a NAT gateway instead of the endpoint (`avoid-the-internet`, `PATH_THROUGH_INTERNET`);
  - the function outside the VPC (`avoid-the-internet`, `PATH_THROUGH_INTERNET`);
  - an endpoint without a route (`write-reports` and `avoid-the-internet`, `PATH_MISSING`);
  - an endpoint that serves no bucket (`write-reports` and `avoid-the-internet`);
  - no permission on the bucket (`write-reports` and `avoid-the-internet`);
  - public access on the bucket (`private-reports`).
- **Incomplete:** no report store yet.

Every requirement and every connection is decidable. It became checkable with `private` in 0.29.0 ([solution-validator#88](https://github.com/apostx/solution-validator/issues/88)).

**Walkthrough:**
- **Two steps:** build the reports inside the VPC; reach S3 through a gateway endpoint.
- **Three typical mistakes:** a NAT gateway instead of an endpoint, the function outside the VPC, an endpoint without a route.
- **Glossary:** gateway VPC endpoint.

### C7. Protect the orders data

**Implemented in Iteration 8** ([`src/challenges/protect-the-orders-data.json`](../src/challenges/protect-the-orders-data.json)), verified against SolutionValidator 0.28.0 on 2026-12-26, with the key select of [design.md §22](design.md#22-encryption-keys--decided-2026-12-26). It is the sixth challenge in the list.

*The online shop from the serverless orders API keeps its orders in a DynamoDB table, written by a Lambda function behind a public HTTPS API, and the function stores an invoice for every order in an S3 bucket. An audit requires that the orders are encrypted with a key the company manages, can be restored to any point in time within the last 30 days, and cannot be deleted by mistake; the invoices must keep every version, be reached only over encrypted connections, and must not be publicly accessible. Customers must still be able to place orders.*

Palette: API Gateway (routes), Lambda function (permissions), DynamoDB table (KMS key, point-in-time recovery, deletion protection), S3 bucket (public access, versioning, TLS only) and KMS key (no properties). The table's KMS key offers only KMS keys (`references`, [challenge-format.md](challenge-format.md)), because the library accepted any store as a key ([#86](https://github.com/apostx/solution-validator/issues/86)); since 0.28.1 it rejects functions and queues, but still accepts a bucket or a table ([#97](https://github.com/apostx/solution-validator/issues/97)). Provided: Customers (`core.internet`, locked). Roles: `order-store`, `invoice-store`. Analysis: logical level, `pack-defaults`. Difficulty: intermediate.

| Requirement | SolutionValidator check |
|---|---|
| `place-orders` | `reachable` from Customers to the `order-store` role, `via` a Lambda function, action `write` |
| `store-invoices` | `reachable` from Customers to the `invoice-store` role, `via` a Lambda function, action `write` |
| `orders-own-key` | `encrypted`, the `order-store` role, `customerManagedKey: true` |
| `orders-restore` | `recoverable`, the `order-store` role, `pointInTime: true`, `retentionDays: 30` |
| `orders-no-delete` | `configured`, the `order-store` role, `deletion-protection` |
| `invoices-versions` | `configured`, the `invoice-store` role, `versioning` |
| `invoices-tls` | `configured`, the `invoice-store` role, `encryption-in-transit` |
| `invoices-private` | `not-reachable` from Customers to the `invoice-store` role |

Verification ([fixtures](../test/fixtures/challenges/protect-the-orders-data/)):

- Pass: the reference (the table encrypted with a KMS key that the function may use with `encrypt-decrypt`, point-in-time recovery with the default 35 days, deletion protection; the bucket private, with versioning and TLS only).
- Fail: no grant on the key, or only `decrypt` (`place-orders`: the write fails with `KEY_GRANT_MISSING`); the key AWS manages (`orders-own-key`, `CUSTOMER_KEY_MISSING`); deletion protection without point-in-time recovery (`orders-restore`, `BACKUP_OFF`); no deletion protection, no versioning or no TLS only (`CONTROL_OFF`); a public bucket (`invoices-private`, `ACCESSIBLE`); no write permission on the bucket (`store-invoices`); the defaults only (five requirements fail).
- Incomplete: the invoice store role unassigned.
- Every requirement and every connection is decidable. The recovery period (an integer) and AWS Backup plans (a list of references) are not in the palette, because the editor has no fields for them yet; the library also accepts a continuous backup plan that covers the table instead of its own point-in-time recovery, and 7 days of recovery fail (`RETENTION_TOO_SHORT`), checked on 2026-12-25.

The walkthrough has five steps (the two stores with their roles; the API, the function, its permissions and the connections; the KMS key, the table's key and the function's grant; point-in-time recovery and deletion protection; versioning and TLS only), and five typical mistakes (no grant on the key, a decrypt-only grant, the key AWS manages, deletion protection without backups, a public bucket). The glossary has terms for customer-managed keys, point-in-time recovery, deletion protection, versioning and encryption in transit.

### C8. Only signed-in customers see their orders

**Implemented in Iteration 9** ([`src/challenges/only-signed-in-customers-see-their-orders.json`](../src/challenges/only-signed-in-customers-see-their-orders.json)), verified against SolutionValidator 0.28.0 on 2026-12-26, with the sign-in badge of [design.md §23](design.md#23-sign-in--decided-2026-12-26). It is the seventh challenge in the list.

*The online shop from the serverless orders API adds an order history. Customers read their orders through the HTTPS API, and a Lambda function reads them from the orders table in DynamoDB. Only customers who signed in with their shop account may get an answer. Every request to the API must be logged, so that the shop can see who asked for what.*

**Setup:**
- **Palette:**
  - API Gateway (routes, authorizer, access logging);
  - Lambda function (permissions);
  - DynamoDB table (no properties);
  - Cognito user pool (no properties).
- **The authorizer select** offers only Cognito user pools (`references`).
- **Provided:** Customers (`core.internet`, locked).
- **Role:** `order-store`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** introductory.

| Requirement | SolutionValidator check |
|---|---|
| `read-orders` | `reachable` from Customers to the `order-store` role, `via` a Lambda function, action `read` |
| `signed-in` | `authenticated` from Customers to the `order-store` role: something reaches it, and every chain that does passes an endpoint whose callers must sign in |
| `log-requests` | `configured`, every `aws.api-gateway`, `access-logging` |

The table's `not-reachable` check of the candidate was left out: a DynamoDB table is never directly accessible without a permission, so it could not fail. Access logging took its place.

**Verification** ([fixtures](../test/fixtures/challenges/only-signed-in-customers-see-their-orders/)):
- **Pass:**
  - the reference (the API with the user pool as its authorizer and access logging on, and a function that may read the table);
  - the reference with a connection from Customers to the user pool.
- **Fail:**
  - no authorizer (`signed-in`, `PATH_UNAUTHENTICATED`);
  - a second API without an authorizer in front of the same function (`signed-in`, `PATH_UNAUTHENTICATED` with that chain);
  - a function that may only write (`read-orders`; `signed-in` fails too, because nothing reaches the orders);
  - the API reading the table directly (`read-orders`, `PATH_BYPASSES_VIA`);
  - no access logging (`log-requests`);
  - the defaults only (`signed-in` and `log-requests`).
- **Incomplete:** the order store role unassigned.

Every requirement and every connection is decidable. With no API at all, `log-requests` fails (`SELECTOR_EMPTY`) and `signed-in` fails (`PATH_MISSING`), checked on 2026-12-26.

**Walkthrough:**
- **Three steps:** the order path; the user pool as the API's authorizer; access logging.
- **Three typical mistakes:** no authorizer, a second API without sign-in, a function that may only write.
- **Glossary:** user pool, authorizer and access logging.

### C9. Absorb order spikes with a queue

**Implemented in Iteration 10** ([`src/challenges/absorb-order-spikes-with-a-queue.json`](../src/challenges/absorb-order-spikes-with-a-queue.json)), verified against SolutionValidator 0.30.0 on 2026-12-26, with the receive chevrons of [design.md §24](design.md#24-queues--decided-2026-12-26). It is the eighth challenge in the list.

*The online shop from the serverless orders API runs a sale, and orders arrive much faster than usual. The API's function only puts each order in an SQS queue. Another function takes the orders from the queue and writes them to the orders table, and no order may reach the table any other way.*

**Setup:**
- **Palette:**
  - API Gateway (routes);
  - Lambda function (permissions);
  - SQS queue (no properties);
  - SNS topic (subscriptions), for the typical mistake;
  - DynamoDB table (no properties).
- **Provided:** Customers (`core.internet`, locked).
- **Roles:** `order-queue`, `order-store`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** intermediate.

| Requirement | SolutionValidator check |
|---|---|
| `accept-orders` | `reachable` from Customers to the `order-queue` role, `via` a Lambda function, action `send` |
| `hold-orders` | `uses` at least one component that is an `aws.sqs` and has the `order-queue` role |
| `store-orders` | `reachable` from Customers to the `order-store` role, `via` a Lambda function, the `order-queue` role and a Lambda function, with `viaEvery`, action `write` |

The candidate's single `reachable` requirement is split in two:
- each walkthrough step then meets more requirements than the one before;
- a design whose queue works, but whose processing does not, gets credit for the first part.

`hold-orders` selects the role and the type together, so a topic with the role fails even if an unrelated queue is on the canvas.

**Verification** ([fixtures](../test/fixtures/challenges/absorb-order-spikes-with-a-queue/)):
- **Pass:** the reference: Accept order may send to the queue, and Process orders may receive from it and write to the table (`PATH_ONLY_VIA`).
- **Fail:**
  - the queue calls the processing function (`store-orders`, `PATH_MISSING`): the connection fails, because a function does not accept invoke from a queue;
  - the accepting function also writes to the table (`store-orders`, `PATH_BYPASSES_VIA`);
  - an SNS topic instead of the queue (`hold-orders`); `store-orders` passes, because the topic has the role;
  - one function that sends, receives and writes (`store-orders`, `PATH_BYPASSES_VIA`): its write bypasses the queue;
  - the API also routes to Process orders (`store-orders`, `PATH_BYPASSES_VIA`);
  - no send permission (`accept-orders` and `store-orders`);
  - no receive permission (`store-orders`).
- **Incomplete:** the design of C1, with no order queue.

Every requirement and every connection is decidable.

**Walkthrough:**
- **Two steps:** accept the orders into the queue, with the table marked as the order store; then process them from the queue.
- **Three typical mistakes:** the queue calls the function, the accepting function also writes, a topic instead of a queue.
- **Glossary:** message queue, event source mapping and decoupling.

### C10. Stream events to a data lake

**Implemented in Iteration 11** ([`src/challenges/stream-events-to-a-data-lake.json`](../src/challenges/stream-events-to-a-data-lake.json)), verified against SolutionValidator 0.30.0 on 2026-12-27. It is the ninth challenge in the list. It needed no new editor controls: Kinesis and Firehose have the messaging look, and Firehose's receive from the stream has the chevrons of [design.md §24](design.md#24-queues--decided-2026-12-26).

*The online shop wants to learn how visitors use the site. Each page sends click events to an HTTPS API, and a Lambda function puts them into a Kinesis data stream, which must be encrypted with the shop's own key. Data Firehose delivers the events from the stream to an S3 bucket, the data lake. The events may reach the bucket only this way, and nobody on the internet may reach the bucket.*

**Setup:**
- **Palette:**
  - API Gateway (routes);
  - Lambda function (permissions);
  - Kinesis data stream (encrypted, KMS key; the key select offers only KMS keys);
  - Data Firehose stream (destinations, permissions);
  - S3 bucket (public access);
  - KMS key (no properties).
- **Provided:** Visitors (`core.internet`, locked).
- **Roles:** `event-stream`, `data-lake`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** intermediate.

| Requirement | SolutionValidator check |
|---|---|
| `collect-events` | `reachable` from Visitors to the `event-stream` role, `via` a Lambda function, action `send` |
| `own-key` | `encrypted` for the `event-stream` role, with a customer-managed key |
| `deliver-events` | `reachable` from Visitors to the `data-lake` role, `via` the `event-stream` role and a Data Firehose stream, with `viaEvery`, action `write` |
| `private-lake` | `not-reachable` from Visitors to the `data-lake` role |

A Firehose destination also stands for Firehose's permission to write there, so Firehose's own permissions are receive on the stream and decrypt on the key. Whoever uses the stream's data needs a grant on the key: without one, the function's send fails, and so does Firehose's receive.

**Verification** ([fixtures](../test/fixtures/challenges/stream-events-to-a-data-lake/)):
- **Pass:** the reference.
- **Fail:**
  - the function also writes the events to the bucket (`deliver-events`, `PATH_BYPASSES_VIA`);
  - a second Lambda function instead of Firehose (`deliver-events`, `PATH_BYPASSES_VIA`);
  - Firehose without a destination, without receive on the stream, or without a grant on the key (`deliver-events`, `PATH_MISSING`);
  - the function without a grant on the key (`collect-events` and `deliver-events`);
  - the stream encrypted with a key AWS manages (`own-key`, `CUSTOMER_KEY_MISSING`) or not encrypted (`own-key`);
  - public access on the bucket (`private-lake`).
- **Incomplete:** no data lake yet.

Every requirement and every connection is decidable.

**Walkthrough:**
- **Three steps:** collect the events in the stream, with the bucket marked as the data lake; encrypt the stream with the shop's key; deliver the events with Firehose.
- **Three typical mistakes:** the function also writes to the bucket, a key that AWS manages, a public data lake.
- **Glossary:** data stream, Data Firehose stream and data lake.

### C11. Fan out every order

**Implemented in Iteration 12** ([`src/challenges/fan-out-every-order.json`](../src/challenges/fan-out-every-order.json)), verified against SolutionValidator 0.30.0 on 2026-12-27. It is the tenth challenge in the list. It needed no new editor controls.

*The online shop's warehouse and its analytics team both need every order. Publish each order once, to an SNS topic. The topic delivers it to a function that writes the orders table and to another one that writes it to the analytics bucket. Each store may get the orders only through the topic.*

**Setup:**
- **Palette:**
  - API Gateway (routes);
  - Lambda function (permissions);
  - SNS topic (subscriptions);
  - DynamoDB table (no properties);
  - S3 bucket (public access).
- **SQS is left out:** one queue that both functions receive from would pass, although each order would reach only one of them ([solution-validator#99](https://github.com/apostx/solution-validator/issues/99)). Since 0.41.0, `everyMessage` makes it fail (`MESSAGES_SPLIT`). C11 stays as it is; [C19](#c19-every-order-reaches-every-service) teaches that mistake with SQS in the palette.
- **Provided:** Customers (`core.internet`, locked).
- **Roles:** `order-topic`, `order-store`, `analytics-store`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** intermediate.

| Requirement | SolutionValidator check |
|---|---|
| `publish-orders` | `reachable` from Customers to the `order-topic` role, `via` a Lambda function, action `send` |
| `use-a-topic` | `uses` at least one component that is an `aws.sns` and has the `order-topic` role |
| `store-orders` | `reachable` from Customers to the `order-store` role, `via` a Lambda function, the `order-topic` role and a Lambda function, with `viaEvery`, action `write` |
| `record-orders` | the same to the `analytics-store` role |

`use-a-topic` keeps a Lambda function with the topic's role from passing. A subscription also stands for the topic's permission to invoke its target, and a subscription's filter is informational in the pack, so the challenge says nothing about filters.

**Verification** ([fixtures](../test/fixtures/challenges/fan-out-every-order/)):
- **Pass:**
  - the reference: two subscribed functions, one for each store;
  - one subscribed function that writes both stores. Every order still reaches both through the topic, so it meets the requirements.
- **Fail:**
  - the accepting function calls both functions instead of publishing (`publish-orders`; `store-orders` and `record-orders`, `PATH_BYPASSES_VIA`);
  - a connection from the topic to Record order without a subscription (`record-orders`, `PATH_MISSING`);
  - the accepting function also writes the table (`store-orders`, `PATH_BYPASSES_VIA`) or also invokes Record order (`record-orders`, `PATH_BYPASSES_VIA`);
  - a subscription for the bucket itself, which a topic cannot write to (`record-orders`);
  - no send permission on the topic (every requirement but `use-a-topic`);
  - Record order without write on the bucket (`record-orders`).
- **Incomplete:** no analytics store yet.

Every requirement and every connection is decidable.

**Walkthrough:**
- **Three steps:** publish each order to the topic, with both stores marked; deliver the orders to the warehouse; deliver the same orders to analytics.
- **Three typical mistakes:** the accepting function calls both functions, the topic has only one subscription, the accepting function also writes the table.
- **Glossary:** publish-subscribe, subscription and fan-out.

### C12. Store contact messages without code

**Implemented in Iteration 13** ([`src/challenges/store-contact-messages-without-code.json`](../src/challenges/store-contact-messages-without-code.json)), verified against SolutionValidator 0.31.0 on 2026-12-27. It is the eleventh challenge in the list, and introductory. It needed no new editor controls.

*The online shop adds a contact form, and has no one to look after code: the design should have nothing to deploy, patch or scale. The page sends the messages to an HTTPS API, and the API writes them to a DynamoDB table, encrypted with the shop's own key. Every request to the API must be logged.*

**Setup:**
- **Palette:**
  - API Gateway (routes, access logging);
  - Lambda function (permissions), so that a design with code can be built, and fails;
  - DynamoDB table (KMS key; the key select offers only KMS keys);
  - KMS key (no properties).
- **Provided:** Visitors (`core.internet`, locked).
- **Role:** `message-store`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** introductory.

| Requirement | SolutionValidator check |
|---|---|
| `save-messages` | `reachable` from Visitors to the `message-store` role, `via` an API Gateway API, action `write` |
| `no-functions` | `uses` with `max: 0` for Lambda functions |
| `own-key` | `encrypted` for the `message-store` role, with a customer-managed key |
| `log-requests` | `configured`, every `aws.api-gateway`, `access-logging` |

The API's route to the table is a service integration, and it also stands for the API's permission to write there. It needs no grant on the table's key, where a function does ([solution-validator#104](https://github.com/apostx/solution-validator/issues/104), reported); no result of the challenge depends on it.

**Verification** ([fixtures](../test/fixtures/challenges/store-contact-messages-without-code/)):
- **Pass:** the reference.
- **Fail:**
  - a Lambda function between the API and the table (`no-functions`);
  - a connection from the API to the table without a route (`save-messages`, `PATH_MISSING`);
  - a key AWS manages (`own-key`, `CUSTOMER_KEY_MISSING`);
  - no access logging (`log-requests`);
  - the page writing to the table without the API (`save-messages`, and `log-requests` with `SELECTOR_EMPTY`).
- **Incomplete:** no message store yet.

Every requirement and every connection is decidable.

**Walkthrough:**
- **Three steps:** write the messages straight to the table; encrypt them with the shop's key; log every request.
- **Three typical mistakes:** a function between the API and the table, a connection without a route, a key AWS manages.
- **Glossary:** service integration and operational overhead.

It replaced "Undo mistakes on the orders data", planned for iteration 13 on 2026-12-27: point-in-time recovery, deletion protection and versioning are already C7's requirements.

### C13. A database that survives a zone failure

**Implemented in Iteration 15** ([`src/challenges/a-database-that-survives-a-zone-failure.json`](../src/challenges/a-database-that-survives-a-zone-failure.json)), verified against SolutionValidator 0.39.0 on 2026-12-27, with the number box and the on/off settings of [design.md §26](design.md#26-number-settings--decided-2026-12-27). It is the thirteenth challenge in the list, and intermediate.

*The online shop's application servers keep the orders in an RDS database. Last month an availability zone went down for an hour, and so did the shop. The database must keep working when one availability zone fails, refuse connections without TLS, be encrypted, never be deleted by accident, and keep a week of backups. Nobody on the internet may reach it.*

**Setup:**
- **Palette:**
  - VPC and subnet (availability zones eu-west-1a, eu-west-1b and eu-west-1c);
  - Auto Scaling group (no properties);
  - RDS database (Multi-AZ, storage encrypted, TLS only, deletion protection, backup retention).
- **Provided:** Internet (`core.internet`, locked).
- **Roles:** `app-tier`, `database`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** intermediate.

| Requirement | SolutionValidator check |
|---|---|
| `use-db` | `reachable` from the `app-tier` role to the `database` role |
| `private-db` | `not-reachable` from the Internet to the `database` role |
| `ha-db` | `redundant` for the `database` role |
| `tls-only` | `configured`, the `database` role, `encryption-in-transit` |
| `encrypted` | `encrypted` for the `database` role |
| `no-delete` | `configured`, the `database` role, `deletion-protection` |
| `week-of-backups` | `recoverable` for the `database` role, `pointInTime`, `retentionDays: 7` |

A key of the shop's own is left out: until 0.44.0 no component qualified as the customer-managed key of an RDS database ([solution-validator#124](https://github.com/apostx/solution-validator/issues/124), resolved in 0.44.0), so `encrypted` asks for encryption at rest only. Asking for the shop's key is possible now but not planned. TLS only has no default in the pack (it depends on the engine version), so a new database starts with it off ([design.md §26](design.md#26-number-settings--decided-2026-12-27)); unset, `tls-only` would be `undecidable` (`PROPERTY_UNSET`). Security groups are not part of the challenge; without them the application servers reach the database.

**Verification** ([fixtures](../test/fixtures/challenges/a-database-that-survives-a-zone-failure/)):
- **Pass:** the reference; a retention of 35 days.
- **Fail:**
  - Multi-AZ with the database in one subnet, and both subnets in one availability zone (`ha-db`, `NOT_REDUNDANT` with `FAILURE_DOMAINS`);
  - no Multi-AZ (`ha-db`, `SINGLE_INSTANCE`);
  - TLS only off (`tls-only`, `CONTROL_OFF`);
  - storage not encrypted (`encrypted`, `ENCRYPTION_OFF`);
  - no deletion protection (`no-delete`);
  - the default retention of one day (`week-of-backups`, `RETENTION_TOO_SHORT`), and a retention of 0 (`BACKUP_OFF`);
  - no connection from the application servers (`use-db`).
- **Incomplete:** no database yet.

Every requirement and every connection is decidable.

**Walkthrough:**
- **Three steps:** run the database in two availability zones, with TLS only; encrypt the data and protect it from deletion; keep a week of backups.
- **Three typical mistakes:** Multi-AZ in one subnet, both subnets in the same availability zone, backups for one day.
- **Glossary:** encryption at rest and backup retention.

### C14. Containers in two zones

**Implemented in Iteration 16** ([`src/challenges/containers-in-two-zones.json`](../src/challenges/containers-in-two-zones.json)), verified against SolutionValidator 0.42.0 on 2026-12-27. It is the fourteenth challenge in the list, and intermediate. It needed no new editor controls: the ECS service is placed and stretched over subnets like C4's Auto Scaling group, and shares its icon.

*The online shop's web application runs on servers that the team patches by hand. The team has packaged it into containers and wants AWS to run them, with no servers to manage: an ECS service on Fargate. Customers use the shop over HTTPS through an application load balancer. The load balancer and the containers must keep working when one availability zone fails, and nobody on the internet may reach the containers without the load balancer.*

**Setup:**
- **Palette:**
  - VPC and subnet (availability zones eu-west-1a, eu-west-1b and eu-west-1c), internet gateway;
  - the route table (the Routes section) and security groups (the Security groups section);
  - Application Load Balancer (scheme, targets);
  - ECS service (endpoint).
- **Provided:** Visitors (`core.internet`, locked).
- **Role:** `web-app`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** intermediate.

| Requirement | SolutionValidator check |
|---|---|
| `https-lb` | `reachable` from Visitors to an `aws.alb`, port `https` |
| `use-app` | `reachable` from Visitors to the `web-app` role, `via` an `aws.alb` |
| `private-app` | `not-reachable` from Visitors to the `web-app` role |
| `ha-lb` | `redundant`, every `aws.alb` |
| `ha-app` | `redundant` for the `web-app` role |

The number of tasks (`desiredCount`) is left out of the palette: SolutionValidator does not count a group's size towards redundancy, so a service with one task in two zones passed `redundant` ([solution-validator#130](https://github.com/apostx/solution-validator/issues/130), resolved in 0.44.0). Offering it is possible now but not planned. The launch type is left out too, because no requirement checks it; the service runs on Fargate, the pack default.

**Verification** ([fixtures](../test/fixtures/challenges/containers-in-two-zones/)):
- **Pass:** the reference; public addresses for the tasks in the private subnets, which have no route to the internet.
- **Fail:**
  - the service in one subnet, and both private subnets in one availability zone (`ha-app`);
  - the load balancer in one subnet (`ha-lb`);
  - tasks with public addresses in the public subnets, with a security group that also lets HTTPS in from the internet (`private-app`, `ACCESSIBLE`);
  - no security group for the service, so that the VPC's default one shuts the load balancer out (`use-app`);
  - a security group that lets in HTTPS while the load balancer forwards HTTP (`use-app`);
  - no target, and no connection from the load balancer to the service (`use-app`);
  - no route to the internet gateway (`https-lb`, `use-app`);
  - a second web application, the search, in one zone while the shop's containers run in two (`ha-app`); the results list both services, each with its own verdict ([design.md §27](design.md#27-results-per-component--decided-2026-12-27)).
- **Incomplete:** no web application yet.

Every requirement and every connection is decidable.

**Walkthrough:**
- **Three steps:** run the containers in private subnets of two zones; let visitors in through a load balancer in both zones; forward to the containers and let in only the load balancer.
- **Three typical mistakes:** the service in one subnet, containers with public addresses in the public subnets, the service without a security group.
- **Glossary:** container and Fargate.

### C15. Keep a copy of the orders in another region

**Implemented in Iteration 18** ([`src/challenges/keep-a-copy-of-the-orders-in-another-region.json`](../src/challenges/keep-a-copy-of-the-orders-in-another-region.json)), verified against SolutionValidator 0.42.0 on 2026-12-27; the invoices bucket joined in iteration 25, verified against 0.44.0 on 2026-12-28. It is the fifteenth challenge in the list, and intermediate. It brought the region setting ([design.md §28](design.md#28-regions--decided-2026-12-27)).

*The online shop keeps its orders in a DynamoDB table, written by a Lambda function behind a public HTTPS API, which also stores an invoice for each order in an S3 bucket, all in eu-west-1. The orders and the invoices must survive the loss of the whole region, each with a copy in a second region, and a mistake in the orders from the last week must still be undoable.*

**Setup:**
- **Palette:**
  - API Gateway (routes);
  - Lambda function (permissions);
  - DynamoDB table (region, replica regions, point-in-time recovery);
  - S3 bucket (region, replicate to), whose Replicate to checklist offers only buckets.

  The regions are eu-west-1, eu-central-1 and us-east-1.
- **Provided:** Customers (`core.internet`, locked).
- **Roles:** `order-store`, `invoice-store`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** intermediate.

| Requirement | SolutionValidator check |
|---|---|
| `place-orders` | `reachable` from Customers to the order store, `via` a Lambda function, `action: write` |
| `store-invoices` | `reachable` from Customers to the invoice store, `via` a Lambda function, `action: write` |
| `orders-copy` | `redundant` for the order store, `level: "region"` |
| `invoices-copy` | `redundant` for the invoice store, `level: "region"` |
| `orders-restore` | `recoverable` for the order store, `pointInTime`, `retentionDays: 7` |

The invoices bucket waited for [solution-validator#131](https://github.com/apostx/solution-validator/issues/131): until 0.44.0 S3 replication counted both ways, so setting replication on the copy passed. It is one-way now, while the table's global-table replicas really do go both ways. The pack does not ask for versioning, which S3 needs for replication, so the challenge does not either.

**Verification** ([fixtures](../test/fixtures/challenges/keep-a-copy-of-the-orders-in-another-region/)):
- **Pass:**
  - the reference: the table in eu-west-1 with a replica in eu-central-1, and point-in-time recovery;
  - replicas in two other regions;
  - the table in eu-central-1 with its replica in eu-west-1.
- **Fail:**
  - the replica in the table's own region (`orders-copy`);
  - a second table in another region instead of a replica (`orders-copy`);
  - no replica (`orders-copy`);
  - replication set on the copy instead of the invoices bucket (`invoices-copy`);
  - a second bucket that nothing replicates to (`invoices-copy`);
  - the bucket's copy in its own region (`invoices-copy`);
  - no point-in-time recovery, with the replica as the only backup (`orders-restore`);
  - no write permission, and no connection from the function to the table (`place-orders`).
- **Incomplete:** no order store yet.

Every requirement and every connection is decidable: a table the player adds gets the first region. A table without a region would make `orders-copy` `undecidable` (`REGION_UNKNOWN`).

Since 0.44.0 the evidence of a store in one region no longer repeats itself ([solution-validator#132](https://github.com/apostx/solution-validator/issues/132)).

**Walkthrough:**
- **Four steps:** let customers place orders; keep a replica in another region; replicate the invoices to another region; turn on point-in-time recovery.
- **Four typical mistakes:** the replica in the table's own region, a second table instead of a replica, the replica as the only backup, replication set on the copy.
- **Glossary:** region, global table and bucket replication.

### C16. Survive a region outage

**Implemented in Iteration 19** ([`src/challenges/survive-a-region-outage.json`](../src/challenges/survive-a-region-outage.json)), verified against SolutionValidator 0.42.0 on 2026-12-27. It is the sixteenth challenge in the list, and advanced. It brought checkboxes in list items and `references` for a list's items ([design.md §29](design.md#29-failover-records--decided-2026-12-27)).

*The online shop takes orders through an API Gateway API and a Lambda function that writes to a DynamoDB table, all in eu-west-1. Customers reach it at the shop's address, a Route 53 record. The shop must keep taking orders when a region fails: a standby in us-east-1, the orders copied there, and the address switching to the standby by itself.*

The candidate put the record in front of two web tiers behind load balancers. A load balancer's region comes from its VPC, so that would need a VPC and subnets in each region; the challenge uses two regional APIs instead, whose region is a setting ([design.md §28](design.md#28-regions--decided-2026-12-27)).

**Setup:**
- **Palette:**
  - Route 53 record (targets, with a health check each, and failover routing); its targets can only be APIs;
  - API Gateway (region, routes);
  - Lambda function (region, permissions);
  - DynamoDB table (region, replica regions).

  API Gateway, Lambda function and DynamoDB table offer the regions eu-west-1, us-east-1 and eu-central-1.
- **Provided:** Customers (`core.internet`, locked).
- **Role:** `order-store`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** advanced.

| Requirement | SolutionValidator check |
|---|---|
| `place-orders` | `reachable` from Customers to the order store, `via` a Route 53 record and a Lambda function, `action: write` |
| `survive-region` | `failover` for every Route 53 record, `level: "region"` |
| `code-two-regions` | `redundant` for the Lambda functions, `level: "region"`, `together: true` |
| `orders-copy` | `redundant` for the order store, `level: "region"` |

**What the library cannot check yet:**
- **Which function each API calls.** `failover` does not follow what a target depends on, and no requirement checks that a chain still works when a region fails ([solution-validator#134](https://github.com/apostx/solution-validator/issues/134), reported). A standby API that calls the function in eu-west-1, while an unused function runs in us-east-1, passes. The requirement says only what is checked: together, the functions run in two regions. The typical mistake, one function for both APIs, fails. The walkthrough says that each API should call the function in its own region, and that the game cannot check it yet.
- **Which components a record can resolve to.** Any component passes as a target, a Lambda function or a table too ([solution-validator#133](https://github.com/apostx/solution-validator/issues/133), reported). The palette's `references` offers only APIs.

**Verification** ([fixtures](../test/fixtures/challenges/survive-a-region-outage/)):
- **Pass:**
  - the reference: failover routing with health checks on both targets;
  - health checks without failover routing (active-active);
  - failover routing with a health check on the first target only;
  - the standby in eu-central-1, with the table's replica there.
- **Fail:**
  - failover without health checks (`survive-region`);
  - the standby API and function left in eu-west-1 (`survive-region`, `code-two-regions`);
  - one function for both APIs (`code-two-regions`);
  - the record with only the first API as its target (`survive-region`);
  - only the standby API left in eu-west-1 (`survive-region`);
  - no replica (`orders-copy`).
- **Incomplete:** no order store yet.

Every requirement and every connection is decidable: new APIs, functions and tables get the first region. The evidence of `together` reads "Together, Place order run in eu-west-1 only." for one function, with no "and" between several ([solution-validator#135](https://github.com/apostx/solution-validator/issues/135), reported); the verdict is right.

**Walkthrough:**
- **Four steps:** give the shop an address; copy the orders to us-east-1; build a standby in us-east-1; fail over on health checks.
- **Three typical mistakes:** failover without health checks, the standby left in eu-west-1, one function for both APIs.
- **Glossary:** DNS record, health check and failover routing.

### C17. Cache the product catalog (candidate)

*The product pages read the same products again and again. A DAX cluster in two availability zones sits between the function and the catalog table, so that every read goes through the cache.*

- `reachable` from Customers to the `catalog` role, `via` a Lambda function and the `cache` role, with `viaEvery`, action `read`.
- `redundant` and `encrypted` for the `cache` role.

**Checked against 0.30.0 on 2026-12-27:** blocked. A security group on a function in a VPC blocks the API's invocations ([solution-validator#98](https://github.com/apostx/solution-validator/issues/98)), and a DAX cluster has no port and cannot reach its table from private subnets ([#101](https://github.com/apostx/solution-validator/issues/101)). Both are reported. 0.31.1 fixed #98 and gave DAX its ports. The cluster still cannot reach its table from private subnets: checked again against 0.42.0 when iteration 20 started, on 2026-12-27. #101 stays open for that, and the iteration took C18.

### C18. Keep the payment key in a secret

**Implemented in Iteration 20** ([`src/challenges/keep-the-payment-key-in-a-secret.json`](../src/challenges/keep-the-payment-key-in-a-secret.json)), verified against SolutionValidator 0.42.0 on 2026-12-27. It is the seventeenth challenge in the list, and intermediate. C17 was still blocked when the iteration started ([#101](https://github.com/apostx/solution-validator/issues/101)), so the iteration took this candidate, as the roadmap planned.

*The shop's checkout runs in a Lambda function behind a public HTTPS API, and calls a payment provider with an API key written in the function's code. The key must move to Secrets Manager, encrypted with a KMS key the shop manages, and be rotated automatically.*

The candidate kept a database password. A database runs in a VPC, so the function would need a VPC, subnets, and a NAT gateway or an interface endpoint to reach Secrets Manager. The challenge keeps the payment provider's API key instead. The provider is not drawn: an external component would put the internet area on both sides of the AWS area, and no requirement checks the call to it.

**Setup:**
- **Palette:**
  - API Gateway (routes);
  - Lambda function (permissions);
  - Secrets Manager secret (KMS key, automatic rotation), whose key select offers only KMS keys;
  - KMS key (rotation).

  The KMS key's rotation is checked by no requirement. Turning it on instead of the secret's is a typical mistake.
- **Provided:** Customers (`core.internet`, locked).
- **Role:** `payment-key`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** intermediate.

| Requirement | SolutionValidator check |
|---|---|
| `read-key` | `reachable` from Customers to the payment key, `via` a Lambda function, `action: read` |
| `own-key` | `encrypted` for the payment key, `customerManagedKey` |
| `rotate-key` | `configured` for the payment key, `controls: ["rotation"]` |

Reading a secret that the shop's key encrypts needs a grant on the key too. Without it, the read connection fails with "Check out has no grant on the key Shop key that allows read."

**Verification** ([fixtures](../test/fixtures/challenges/keep-the-payment-key-in-a-secret/)):
- **Pass:**
  - the reference;
  - the KMS key rotated as well;
  - encrypt and decrypt on the key.
- **Fail:**
  - no permission on the KMS key (`read-key`);
  - rotating the KMS key instead of the secret (`rotate-key`);
  - a key the secret does not use (`own-key`);
  - the AWS managed key (`own-key`);
  - no permission on the secret, or write only (`read-key`);
  - no connection to the secret (`read-key`).
- **Incomplete:** no payment key yet.

Every requirement and every connection is decidable.

**Walkthrough:**
- **Three steps:** read the key from a secret; encrypt it with the shop's key; rotate it automatically.
- **Three typical mistakes:** no permission on the KMS key, rotating the KMS key instead, a key the secret does not use.
- **Glossary:** secret and secret rotation.

### C19. Every order reaches every service

**Implemented in Iteration 21** ([`src/challenges/every-order-reaches-every-service.json`](../src/challenges/every-order-reaches-every-service.json)), verified against SolutionValidator 0.42.0 on 2026-12-28. It is the eighteenth challenge in the list. It needed no new editor controls.

*The warehouse ships each order and the invoicing writes an invoice for it, so both need every order. Each works at its own pace: when one is slow or down, its orders wait for it without holding up the other, and a new service gets the orders without a change to the accepting function.*

It completes C11: since 0.41.0, `everyMessage` makes a queue with several receivers fail ([#99](https://github.com/apostx/solution-validator/issues/99)), so SQS is in the palette and one shared queue is the typical mistake.

**Setup:**
- **Palette:**
  - API Gateway (routes);
  - Lambda function (permissions);
  - SNS topic (subscriptions);
  - SQS queue;
  - DynamoDB table;
  - S3 bucket.
- **Provided:** Customers (`core.internet`, locked).
- **Roles:** `order-store`, `invoice-store`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** intermediate.

| Requirement | SolutionValidator check |
|---|---|
| `publish-orders` | `reachable` from Customers to an SNS topic, `via` a Lambda function, `action: send` |
| `ship-orders` | `reachable` from Customers to the order store, `via` an SNS topic, an SQS queue and a Lambda function, with `viaEvery` and `everyMessage`, `action: write` |
| `invoice-orders` | the same to the invoice store |

With one queue for both services, both store requirements fail with "Order queue gives each message to one of Invoice order, Ship order, so … carries only some messages." The game now names the components of such a list by their labels.

**Verification** ([fixtures](../test/fixtures/challenges/every-order-reaches-every-service/)):
- **Pass:**
  - the reference: a queue for each service, each with one function;
  - one function that receives from both queues and writes both stores. Every order still reaches both stores through its own queue; the challenge does not check that each service has a function of its own.
- **Fail:**
  - one queue for both services (`ship-orders`, `invoice-orders`, `MESSAGES_SPLIT`);
  - the topic invokes the invoicing's function without a queue (`invoice-orders`);
  - the accepting function sends to each queue instead of publishing (every requirement);
  - no subscription for the invoicing queue (`invoice-orders`);
  - no receive permission on the warehouse queue (`ship-orders`);
  - no send permission on the topic (every requirement);
  - the accepting function also writes the orders table (`ship-orders`, `PATH_BYPASSES_VIA`).
- **Incomplete:** no invoice store yet.

Every requirement and every connection is decidable.

**Walkthrough:**
- **Three steps:** publish each order to a topic; give the warehouse its own queue; give the invoicing its own queue.
- **Three typical mistakes:** one queue for both services, the topic calls the invoicing directly, sending to each queue instead of publishing.
- **Glossary:** no new terms; it uses publish-subscribe, execution role, message queue, subscription, fan-out and decoupling.

### C20. Shield the public API

**Implemented in Iteration 22** ([`src/challenges/shield-the-public-api.json`](../src/challenges/shield-the-public-api.json)), verified against SolutionValidator 0.42.0 on 2026-12-28. It is the nineteenth challenge in the list. It needed no new editor controls: the web ACL and access logging are checkboxes on the API.

*The shop's customers browse the products and place orders through a public HTTPS API. Bots probe it with malicious requests, so the shop wants them filtered before they reach the functions, and a log of every request.*

**Setup:**
- **Palette:**
  - API Gateway (routes, web ACL, access logging);
  - Lambda function (permissions);
  - DynamoDB table.
- **Provided:** Customers (`core.internet`, locked).
- **Roles:** `order-store`, `product-store`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** introductory.

| Requirement | SolutionValidator check |
|---|---|
| `place-orders` | `reachable` from Customers to the order store, `via` an API Gateway API and a Lambda function, `action: write` |
| `browse-products` | the same to the product store, `action: read` |
| `filter-requests` | `configured` for every API Gateway API, `controls: ["web-application-firewall"]` |
| `log-requests` | `configured` for every API Gateway API, `controls: ["access-logging"]` |

The library checks that a web ACL is attached, not which rules it has; the walkthrough says so. Because `configured` checks every matching API, a second API without protection fails, with a row for each API ([design.md §27](design.md#27-results-per-component--decided-2026-12-27)).

A connection from Customers straight to a function was considered as a typical mistake (it would bypass the firewall). The pack does not model function URLs, so that connection fails on its own and no requirement would; it is left out.

**Verification** ([fixtures](../test/fixtures/challenges/shield-the-public-api/)):
- **Pass:**
  - the reference: one API with both routes, a web ACL and access logs;
  - two APIs, each with a web ACL and access logs.
- **Fail:**
  - logs without a firewall (`filter-requests`, `CONTROL_OFF`);
  - a firewall without logs (`log-requests`);
  - a second API without protection (`filter-requests`, `log-requests`);
  - no `/products` route (`browse-products`);
  - the products function may only write (`browse-products`);
  - no permission on the orders table (`place-orders`).
- **Incomplete:** no product store yet.

Every requirement and every connection is decidable.

**Walkthrough:**
- **Three steps:** route the orders and the products; filter the requests with a firewall; log every request.
- **Three typical mistakes:** logs without a firewall, a firewall without logs, a second API without protection.
- **Glossary:** web application firewall (new).

### C21. Never lose a failed order

**Implemented in Iteration 23** ([`src/challenges/never-lose-a-failed-order.json`](../src/challenges/never-lose-a-failed-order.json)), verified against SolutionValidator 0.42.0 on 2026-12-28. It is the twentieth challenge in the list. It needed no new editor controls: the dead-letter queue is a checkbox on queues and functions.

*The shop publishes each order to an SNS topic. A queue holds the orders for the function that processes them, and the topic also invokes a function that writes each customer's receipt. An order that keeps failing is retried until it expires or is dropped; the shop wants it kept for a person to look at.*

A queue's dead-letter queue covers the messages its consumer fails on; a function's covers only asynchronous invocations, such as the topic's. So the challenge has one of each, and putting the setting on the wrong component is the typical mistake.

**Setup:**
- **Palette:**
  - API Gateway (routes);
  - Lambda function (permissions, dead-letter queue);
  - SNS topic (subscriptions);
  - SQS queue (dead-letter queue);
  - DynamoDB table;
  - S3 bucket.
- **Provided:** Customers (`core.internet`, locked).
- **Roles:** `order-store`, `receipt-store`, `order-queue`, `receipt-sender`. The last two let `configured` check the component that needs the setting.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** intermediate.

| Requirement | SolutionValidator check |
|---|---|
| `store-orders` | `reachable` from Customers to the order store, `via` an SNS topic, the order queue and a Lambda function, `action: write` |
| `send-receipts` | `reachable` from Customers to the receipt store, `via` an SNS topic and the receipt sender, `action: write` |
| `keep-failed-orders` | `configured` for the order queue, `controls: ["dead-letter-queue"]` |
| `keep-failed-receipts` | `configured` for the receipt sender, `controls: ["dead-letter-queue"]` |

The pack models a dead-letter queue as a setting, not as a component of its own, so the player does not draw it.

**Verification** ([fixtures](../test/fixtures/challenges/never-lose-a-failed-order/)):
- **Pass:**
  - the reference;
  - a dead-letter queue on the processing function as well, which is never used.
- **Fail:**
  - the dead-letter queue on the processing function instead of the queue (`keep-failed-orders`, `CONTROL_OFF`);
  - no dead-letter queue for the receipts (`keep-failed-receipts`);
  - the dead-letter queue on the accepting function, which the API invokes synchronously (`keep-failed-receipts`);
  - no dead-letter queue at all (both);
  - no subscription for the receipt function (`send-receipts`);
  - the processing function may not receive (`store-orders`).
- **Incomplete:** no receipt store yet.

Every requirement and every connection is decidable.

**Walkthrough:**
- **Three steps:** publish the orders to a queue and a receipt function; keep the failed orders in a dead-letter queue; keep the failed receipts too.
- **Three typical mistakes:** the dead-letter queue on the processing function, no dead-letter queue for the receipts, the dead-letter queue on the accepting function.
- **Glossary:** dead-letter queue and asynchronous invocation (new).

### C22. Keep sessions in a shared cache

**Implemented in Iteration 24** ([`src/challenges/keep-sessions-in-a-shared-cache.json`](../src/challenges/keep-sessions-in-a-shared-cache.json)), verified against SolutionValidator 0.42.0 on 2026-12-28. It is the twenty-first challenge in the list. It needed no new editor controls; ElastiCache clusters get a lightning bolt icon.

*C14's containers keep the shoppers' sessions in their own memory, so a shopper sent to another container, or a replaced one, loses the cart. A shared Redis cache keeps the sessions for every container. It must be reachable only from the containers, keep the carts when one availability zone fails, and carry the sessions encrypted.*

**Setup:**
- **Palette:** C14's (VPC, subnets in three zones, internet gateway, route tables, security groups, application load balancer, ECS service), and an ElastiCache cluster (Multi-AZ, encryption in transit). The engine is informational in the pack, so it is not offered.
- **Provided:** Visitors (`core.internet`, locked).
- **Roles:** `web-app`, `session-store`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** advanced.

| Requirement | SolutionValidator check |
|---|---|
| `use-app` | C14's: `reachable` from Visitors to the web application, `via` an application load balancer |
| `ha-app` | C14's: `redundant` for the web application |
| `share-sessions` | `reachable` from the web application to the session store, `port: "redis"` |
| `ha-sessions` | `redundant` for the session store: Multi-AZ and subnets in two zones |
| `encrypt-sessions` | `configured` for the session store, `controls: ["encryption-in-transit"]` |

**Left out:** `not-reachable` from Visitors to the cache. An ElastiCache endpoint is private by the pack, also in a public subnet, so the requirement could never fail.

**Verification** ([fixtures](../test/fixtures/challenges/keep-sessions-in-a-shared-cache/)):
- **Pass:**
  - the reference;
  - a rule that lets in the containers on every port.
- **Fail:**
  - the cache in one zone, without Multi-AZ (`ha-sessions`, `NOT_REDUNDANT`);
  - Multi-AZ in one subnet (`ha-sessions`);
  - two subnets without Multi-AZ (`ha-sessions`);
  - the cache lets in the load balancer instead of the containers (`share-sessions`);
  - the rule is on HTTPS (`share-sessions`);
  - no security group on the cache (`share-sessions`);
  - no encryption in transit (`encrypt-sessions`);
  - the containers in one zone (`ha-app`).
- **Incomplete:** no session store yet.

Every requirement and every connection is decidable.

**Walkthrough:**
- **Four steps:** start from the containers in two zones (with the cache added); let the containers reach the cache; run the cache in both zones; encrypt the sessions in transit.
- **Three typical mistakes:** the cache in one zone, the cache lets in the load balancer, no encryption in transit.
- **Glossary:** session store (new).

### C23. Share files between servers in two zones

**Implemented in Iteration 25** ([`src/challenges/share-files-between-servers-in-two-zones.json`](../src/challenges/share-files-between-servers-in-two-zones.json)), verified against SolutionValidator 0.44.0 on 2026-12-28. It is the twenty-second challenge in the list. It needed no new editor controls; EFS file systems get a folder icon.

*The shop's web servers run in an Auto Scaling group in two zones, behind a load balancer, and each keeps the uploaded product images on its own disk. A file system that every server mounts must be reachable only from the servers, keep the images when one zone fails, encrypt them with the shop's key, and keep backups for a month.*

**Setup:**
- **Palette:** C4's without the database (VPC, subnets in three zones, internet gateway, route tables, security groups, application load balancer, Auto Scaling group), an EFS file system (Regional, encrypted, KMS key, automatic backups), whose key select offers only KMS keys, and a KMS key.
- **Provided:** Visitors (`core.internet`, locked).
- **Roles:** `app-tier`, `file-store`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** advanced.

| Requirement | SolutionValidator check |
|---|---|
| `use-app` | `reachable` from Visitors to the application servers, `via` an application load balancer |
| `ha-app` | C4's: `redundant` for the application servers |
| `share-files` | `reachable` from the application servers to the file store, `port: "nfs"` |
| `ha-files` | `redundant` for the file store: Regional storage |
| `encrypt-files` | `encrypted` for the file store, `customerManagedKey` |
| `backup-files` | `recoverable` for the file store, `retentionDays: 30` |

The shop's key became possible with 0.44.0 ([solution-validator#124](https://github.com/apostx/solution-validator/issues/124)), and so did a decidable verdict for One Zone storage: in 0.42.0 it was `undecidable`, now it fails. EFS uses the key itself, so the servers need no grant on it.

**Not checked:** the zones of the mount targets. A Regional file system placed in one subnet, or in none, passes `redundant`, although the servers in the other zone would lose it with the first zone ([solution-validator#142](https://github.com/apostx/solution-validator/issues/142), reported). The reference places the file system in both private subnets, and the challenge has no mistake or requirement about it; the walkthrough says only that a mount target in each zone lets every server mount it in its own zone.

**Verification** ([fixtures](../test/fixtures/challenges/share-files-between-servers-in-two-zones/)):
- **Pass:**
  - the reference;
  - a rule that lets in the servers on every port.
- **Fail:**
  - One Zone storage (`ha-files`, `NOT_REDUNDANT`);
  - a key AWS manages (`encrypt-files`, `CUSTOMER_KEY_MISSING`);
  - not encrypted, with a key chosen (`encrypt-files`);
  - no backups (`backup-files`);
  - the file system lets in the load balancer, or the rule is on HTTPS (`share-files`);
  - no connection to the file system (`share-files`);
  - the servers in one zone (`ha-app`).
- **Incomplete:** no file store yet.

Every requirement and every connection is decidable.

**Walkthrough:**
- **Four steps:** start from the web tier in two zones and add a file system; let the servers mount it; encrypt the files with the shop's key; back them up.
- **Three typical mistakes:** One Zone storage, a key AWS manages, no backups.
- **Glossary:** shared file system (new).

### C24. Route order events with EventBridge

**Implemented in Iteration 26** ([`src/challenges/route-order-events-with-eventbridge.json`](../src/challenges/route-order-events-with-eventbridge.json)), verified against SolutionValidator 0.44.0 on 2026-12-28. It is the twenty-third challenge in the list. It needed no new editor controls: the bus's rules are a list like the subscriptions of a topic. EventBridge buses get an icon of their own, and the optional free text of a new list item, such as a rule's filter, now starts empty instead of "/".

*The shop accepts orders through a public HTTPS API and a Lambda function. The warehouse ships each order and the invoicing writes an invoice for it. The accepting function announces each order once, as an event, without knowing who uses it, and a new service can start listening without a change to it.*

**Setup:**
- **Palette:** API Gateway, Lambda function, EventBridge event bus (rules, whose targets are Lambda functions), DynamoDB table, S3 bucket.
- **Provided:** Customers (`core.internet`, locked).
- **Roles:** `order-store`, `invoice-store`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** intermediate.

| Requirement | SolutionValidator check |
|---|---|
| `publish-events` | `reachable` from Customers to an EventBridge bus, `via` a Lambda function, `action: "send"` |
| `ship-orders` | `reachable` from Customers to the order store, `via` an EventBridge bus then a Lambda function, `viaEvery`, `action: "write"` |
| `invoice-orders` | the same for the invoice store |

The bus forwards along its rules: a rule stands for the delivery and for the bus's permission to invoke its target, and a connection without a rule does not work. `viaEvery` makes sure every path to a store passes the bus, so an accepting function that also writes a store, or calls each service directly, fails.

**Not checked:** the rules' patterns. The pack marks the filter as informational, so a rule matches every event; the walkthrough says so. Each service having its own function is not checked either: one function that writes both stores passes, and a fixture records it.

**Verification** ([fixtures](../test/fixtures/challenges/route-order-events-with-eventbridge/)):
- **Pass:**
  - the reference;
  - one rule to a function that writes both stores.
- **Fail:**
  - one rule for both services (`invoice-orders`);
  - a connection without a rule (`invoice-orders`);
  - the accepting function also writes the table (`ship-orders`, `PATH_BYPASSES_VIA`);
  - calling each service directly (all three);
  - the invoicing function may not write (`invoice-orders`);
  - no send permission (all three).
- **Incomplete:** no invoice store yet.

Every requirement and every connection is decidable.

**Walkthrough:**
- **Three steps:** send each order to an event bus; add a rule for the warehouse; add a rule for the invoicing.
- **Three typical mistakes:** one rule for both services, the accepting function also writes the table, calling each service directly.
- **Glossary:** event bus and event rule (new).

### C25. One backup plan for every store

**Implemented in Iteration 27** ([`src/challenges/one-backup-plan-for-every-store.json`](../src/challenges/one-backup-plan-for-every-store.json)), verified against SolutionValidator 0.44.0 on 2026-12-28. It is the twenty-fourth challenge in the list.

*The shop's Lambda function keeps the orders in a DynamoDB table and the invoices in an S3 bucket, both in eu-west-1. The auditors want every order and every invoice restorable for 35 days, also if eu-west-1 is lost, and the team wants one place where the backups of every store are set.*

**Setup:**
- **Palette:**
  - API Gateway and a Lambda function;
  - a DynamoDB table (region, point-in-time recovery) and an S3 bucket (region), both offering eu-west-1, eu-central-1 and us-east-1;
  - an AWS Backup plan: its resources, a checklist of tables and buckets; its retention; and its copy regions, a checklist of the same regions.
- **Provided:** Customers (`core.internet`, locked).
- **Roles:** `order-store`, `invoice-store`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** intermediate.

| Requirement | SolutionValidator check |
|---|---|
| `place-orders` | `reachable` from Customers to the order store, `action: "write"` |
| `store-invoices` | `reachable` from Customers to the invoice store, `action: "write"` |
| `backup-orders` | `recoverable` for the order store, `retentionDays: 35`, `otherRegion: true` |
| `backup-invoices` | the same for the invoice store |

The plan's `resources` decide what it covers. Its `copyToRegions` count as another region only when they differ from the store's own region, so the stores need a region: a new one gets the first the challenge lists.

**Editor:**
- **Copy regions:** the plan's copy regions are a checklist of the challenge's regions, like replica regions ([design.md §28](design.md#28-regions--decided-2026-12-27)).
- **Starting retention:** a new plan's retention starts at its minimum, 1 day, because the pack has no default and unset it would leave every backup requirement `undecidable` ([design.md §26](design.md#26-number-settings--decided-2026-12-27)).
- **Icon:** backup plans get one.
- **Wording:** a store's own backups now read "keeps no backups of its own", so that the sentence next to a plan's evidence does not contradict it.

**Not checked:** that one plan covers both stores. A plan for each store passes, and a fixture records it; the walkthrough explains why one plan is better.

**Verification** ([fixtures](../test/fixtures/challenges/one-backup-plan-for-every-store/)):
- **Pass:**
  - the reference;
  - a plan for each store;
  - copies in two other regions.
- **Fail:**
  - backups kept for a week, and a new plan's 1 day (`RETENTION_TOO_SHORT`);
  - copies in the stores' own region, and no copies (`BACKUP_COPY_MISSING`);
  - point-in-time recovery instead of the plan (`backup-orders`);
  - the plan covers only the table (`backup-invoices`);
  - the copy is in the bucket's region (`backup-invoices`);
  - the function may not write the invoices (`store-invoices`).
- **Incomplete:** no invoice store yet.

Every requirement and every connection is decidable.

**Walkthrough:**
- **Three steps:** accept orders and keep their invoices; back up the orders and copy the backups to a second region; add the invoices to the same plan.
- **Three typical mistakes:** backups kept for a week, copies in the stores' own region, point-in-time recovery instead of the plan.
- **Glossary:** backup plan (new).

### C26. Read a secret without the internet

**Implemented in Iteration 28** ([`src/challenges/read-a-secret-without-the-internet.json`](../src/challenges/read-a-secret-without-the-internet.json)), verified against SolutionValidator 0.44.0 on 2026-12-28. It is the twenty-fifth challenge in the list. Its editor design is [design.md §30](design.md#30-interface-endpoints--decided-2026-12-28).

*The shop's checkout runs as a Lambda function behind a public HTTPS API, attached to a private subnet of the shop's VPC, and reads the payment provider's API key from Secrets Manager. The private subnet has no route to the internet, and the key must reach the function without crossing the internet.*

**Setup:**
- **Palette:**
  - VPC, subnet, route table and security group;
  - interface VPC endpoint (its services, a checklist of secrets, and private DNS);
  - internet gateway and NAT gateway, for the typical mistake;
  - API Gateway, Lambda function and Secrets Manager secret.
- **Provided:** Customers (`core.internet`, locked).
- **Roles:** `checkout`, `payment-key`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** advanced.

| Requirement | SolutionValidator check |
|---|---|
| `take-checkouts` | `reachable` from Customers to the checkout, `via` an API Gateway API |
| `read-key` | `reachable` from the checkout to the payment key, `action: "read"` |
| `avoid-the-internet` | the same with `private: true` |

The function connects to the secret directly. The endpoint makes the connection work when it is in the function's subnet, reaches the secret, has private DNS on, and lets in the function's security group on HTTPS. A NAT gateway instead makes it work too, but through the internet (`PATH_THROUGH_INTERNET`).

**Verification** ([fixtures](../test/fixtures/challenges/read-a-secret-without-the-internet/)):
- **Pass:**
  - the reference;
  - an endpoint open to anyone in the VPC on HTTPS.
- **Fail:**
  - a NAT gateway instead (`avoid-the-internet`);
  - private DNS off;
  - the endpoint lets nobody in, or lets the function in on PostgreSQL;
  - the endpoint reaches nothing;
  - no endpoint;
  - the function may not read the key.
- **Incomplete:** no payment key yet.

Every requirement and every connection is decidable.

**Walkthrough:**
- **Two steps:** run the checkout in a private subnet; reach Secrets Manager through an interface endpoint.
- **Three typical mistakes:** a NAT gateway instead, private DNS off, the endpoint lets nobody in.
- **Glossary:** interface endpoint and private DNS (new).

### C27. Connect two VPCs

**Implemented in Iteration 29** ([`src/challenges/connect-two-vpcs.json`](../src/challenges/connect-two-vpcs.json)), verified against SolutionValidator 0.44.0 on 2026-12-28. It is the twenty-sixth challenge in the list. Its editor design is [design.md §31](design.md#31-vpc-peering--decided-2026-12-28).

*The reporting team runs its report server in a VPC of its own. Every night it reads the orders from the shop's PostgreSQL database, which runs in the shop's VPC. The database must stay out of reach of the internet.*

**Setup:**
- **Palette:**
  - VPC, subnet, route table and security group;
  - VPC peering connection (its VPCs, a checklist);
  - internet gateway, for the typical mistake;
  - EC2 instance and RDS database, each with its endpoint setting.
- **Provided:** Internet (`core.internet`, locked).
- **Roles:** `report-server`, `orders-database`.
- **Analysis:** logical level, `pack-defaults`.
- **Difficulty:** advanced.

| Requirement | SolutionValidator check |
|---|---|
| `read-orders` | `reachable` from the report server to the orders database, `action: "read"`, `port: "postgresql"` |
| `private-database` | `not-reachable` from the Internet to the orders database |

The peering connection makes the read work when it names both VPCs, the Reports subnet routes to the Shop VPC through it, and the Database subnet routes back to the Reporting VPC through it. The database's security group lets in the report server's security group on PostgreSQL.

**Verification** ([fixtures](../test/fixtures/challenges/connect-two-vpcs/)):
- **Pass:**
  - the reference;
  - the database lets in the whole Reporting VPC on PostgreSQL.
- **Fail:**
  - a route one way only (`LINK_RETURN_ROUTE_MISSING`);
  - a peering connection without routes;
  - through the internet instead (`private-database`);
  - the database lets nobody in;
  - the rule is on MySQL.
- **Incomplete:** no orders database yet.

Every requirement and every connection is decidable. A peering connection that names one VPC only is not a valid model (`LINK_NETWORKS_INVALID`), so it has no fixture.

**Walkthrough:**
- **Two steps:** two VPCs, one for each team; peer the VPCs and route both ways.
- **Three typical mistakes:** a route one way only, a peering connection without routes, through the internet instead.
- **Glossary:** VPC peering (new).

### C28. Grant only what each function needs (candidate)

*The orders API has two functions: one places orders and writes them to the orders table, the other lists them. Each function's execution role may do only what the function does.*

- `reachable` from Customers to each function `via` the API, and from each function to the table with its action.
- `least-privilege` for both functions (SolutionValidator 0.48.0): `GRANT_UNUSED` for a permission no connection uses, `GRANT_BROADER` for write access where reading is enough.
- Typical mistakes: one shared permission set for both functions, and write access for the function that only reads.
- Planned for iteration 32; not checked yet.

### C29. Encrypt every hop (candidate)

*The shop's customers reach an application load balancer over HTTPS, the load balancer forwards to the application servers, and the servers read the orders database. Card data passes through every hop, so every connection must be encrypted.*

- `reachable` from Customers to the database `via` the load balancer and the servers, with `encryptedInTransit` (0.49.0).
- `not-reachable` from Customers to the servers and to the database.
- Typical mistakes: HTTP between the load balancer and the servers, and a database that accepts connections without TLS.
- Planned for iteration 33; not checked yet.

### C30. Keep the shop up when a zone fails (candidate)

*The shop runs behind a load balancer on servers in two availability zones and reads a database. The whole chain must keep working when any one zone fails.*

- `reachable` from Customers to the database `via` the load balancer and the servers, with `survives: "zone"` (0.46.0).
- Typical mistakes: a database in one zone behind servers in two, and a load balancer in one subnet.
- Planned for iteration 34; not checked yet.

### C31. Connect three VPCs through a transit gateway (candidate)

*Two team VPCs read from a shared services VPC. One transit gateway connects all three, with a route to the others in each VPC.*

- `reachable` from each team's server to the shared database.
- Typical mistake: peering connections from one team VPC to the others, which do not carry traffic between the other two (peering is not transitive).
- The transit gateway's attachments and routes reuse the network link controls of [design.md §31](design.md#31-vpc-peering--decided-2026-12-28).
- Planned for iteration 35; not checked yet.

### C32. An internal API only the VPC can call (candidate)

*The shop's containers in private subnets call an internal pricing API. The API is private: it is reached through an interface VPC endpoint, and nothing on the internet can call it.*

- `reachable` from the containers to the API's function `via` the private API, with `private: true`.
- `not-reachable` from the Internet to the API.
- Typical mistake: a public API with an authorizer instead of a private one.
- Planned for iteration 39; not checked yet.

## Gaps: topics SolutionValidator cannot check yet

These are common in exam questions and interviews. Challenges about them wait until the library supports them. When a planned challenge needs one of them, report it to SolutionValidator as an issue ([CLAUDE.md](../CLAUDE.md#reporting-to-solutionvalidator)) instead of checking it in the game, and list it in [validator-issues.md](validator-issues.md).

All of them are reported ([validator-issues.md](validator-issues.md)). Resolved since: forbidding components ([#30](https://github.com/apostx/solution-validator/issues/30), `uses` with `max`), paths through components ([#31](https://github.com/apostx/solution-validator/issues/31), `via`), messaging ([#32](https://github.com/apostx/solution-validator/issues/32), SQS, SNS, EventBridge), caching ([#33](https://github.com/apostx/solution-validator/issues/33), ElastiCache and DAX), DNS failover ([#34](https://github.com/apostx/solution-validator/issues/34), Route 53), signed-in callers ([#35](https://github.com/apostx/solution-validator/issues/35), Cognito and authorizers), encryption and secrets ([#36](https://github.com/apostx/solution-validator/issues/36), KMS and Secrets Manager), containers, streaming and file storage ([#37](https://github.com/apostx/solution-validator/issues/37), ECS, EKS, Kinesis, Firehose, EFS), regions, cross-region copies and backups ([#38](https://github.com/apostx/solution-validator/issues/38), `recoverable`; RPO and RTO are not computed), versioning, logging, encryption in transit and deletion protection (the rest of [#36](https://github.com/apostx/solution-validator/issues/36), `configured`). These open new challenge candidates; none is written yet. Still open:
- Comparative qualities that exam answers often hinge on: lowest cost, least operational overhead, lowest latency ([#39](https://github.com/apostx/solution-validator/issues/39)).
- Interview topics: load and scale estimates, throughput, sharding and partitioning, consistency models, rate limiting ([#40](https://github.com/apostx/solution-validator/issues/40)).

The last two touch what SolutionValidator lists as out of scope for its first version (cost estimation, runtime simulation), so they may be declined.
