---
name: generate-api-conformance-tests
description: Given a TMFxxx id and version, generates conformance test assertions directly from its cached OpenAPI schema -- required-field presence, enum-value validity, declared operations per path, and expected status codes -- using real sample payloads as fixtures where they exist and pass/fail. If a real implementation (a base URL or example request/response pairs) is supplied, also reports pass/fail per assertion; without one, produces a standalone suite ready to run once an implementation exists. Use this to check or generate conformance tests for one specific TM Forum Open API, not a whole use case's flow (see generate-test-cases-from-usecase for that).
---

# Generate API Conformance Tests — Skill Instructions

## What this skill answers

"Does (or will) our implementation of TMFxxx actually conform to what the real schema says?" API-contract-level, not use-case-flow-level — the same family as `generate-test-cases-from-usecase`/`generate-api-mocks-from-usecase`, but scoped to one API's schema instead of a use case's end-to-end narrative.

## Step 1 — Resolve the API and check it's real

Look up the id+version in `${CLAUDE_PLUGIN_ROOT}/knowledge/index/apis.json`. A `status` of `v4` or `v5` (the major version) means the schema really was fetched and is cached at the row's `path`. Any other `status` (`not_yet_specified`, `fetch_failed`, or absent) means there's no real schema to test against — say so and stop, don't test against an assumed shape. If no version is given and more than one is cached for this id, ask which, or generate a suite per version rather than silently picking one.

Then compare the file's own `info.version` with the index's `version` label. They can differ: `TMF620` is indexed and cached as `v4.0.0`, but the file (and the `source_origin` URL) is `4.1.0`. Test against the file as it is, cite the `info.version` it declares in the suite and its summary, and say plainly that the cached label differs. Don't rename the file or change the index from this skill.

## Step 2 — Extract assertions directly from the schema

Read the cached schema at the `path` its row in `${CLAUDE_PLUGIN_ROOT}/knowledge/index/apis.json` gives: `${CLAUDE_PLUGIN_ROOT}/knowledge/apis/{TMFxxx}/{TMFxxx}_v{version}.json`, or `.yaml` for the few TM Forum publishes only as YAML (e.g. `TMF760` v5.0.0); parse it as the format its extension says. Use `definitions`, or `components.schemas` for OpenAPI 3-shaped files. For each resource relevant to the conformance check:

- **Required-field presence**: the schema's own `required` array, if present. Many TM Forum resources have no `required` array at all on the full resource type but do on its `_Create` variant (e.g. `Category` itself declares nothing required, `Category_Create` requires `name`) — check both, and don't report a false "no required fields" finding for the full type when the real constraint lives on the `_Create`/`_Update` variant instead.
  - **v5 names the variants differently**: what v4 calls `_Create` (the POST body) is `_FVO` in v5, and v4's `_Update` (the PATCH body) is `_MVO`. Take the variant from the operation's own request body rather than guessing from the name: `TMF685` v5.0.0's `POST /resourcePool` takes `ResourcePool_FVO` and `PATCH /resourcePool/{id}` takes `ResourcePool_MVO`. An API with no PATCH has no `_MVO` at all (`TMF760` v5.0.0 has 111 `_FVO` schemas and none).
  - **Follow `allOf` to collect inherited `required`**: v5 resources are built by `allOf` composition, and a resource's own object often declares no `required` while a base it composes does. `TMF760` v5.0.0's `ProductConfiguration` is `allOf: [Extensible, {...}]` with no `required` of its own, yet it must carry `@type`, because `Extensible` declares `required: ["@type"]`. Likewise `CheckProductConfiguration_FVO` requires both `checkProductConfigurationItem` (its own) and `@type` (from `Extensible_FVO`, via `Entity_FVO`). Walk the whole `allOf` chain, resolving each `$ref`, and union every `required` you find; cite where each field comes from (`# @type required via Extensible`). Don't assume a base is the same in every API: `TMF685` v5.0.0 has no `Extensible_FVO` at all.
- **Enum-value validity**: any property with a schema `enum` list. **Not every TM Forum API schema uses JSON-schema `enum` constraints for status-like fields** — some type them as a plain `string` with the allowed values only described in prose (confirmed: `TMF620`'s `Category.lifecycleStatus` has no `enum` in the schema despite behaving like one in practice). A resource with zero real `enum` fields produces zero enum assertions — that's a correct, honest result, not a sign to search harder or invent a constraint the schema doesn't actually declare.
- **Declared operations per path**: every path+method the schema's `paths` defines.
  - **`/hub` and `/listener/...` are separate scopes**: `/hub` (register/unregister an event subscription) is served by the implementation, so it is in scope as an operation like any other. `/listener/{event}` paths are the *client's* callback endpoints that receive notifications; the implementation calls them, it doesn't serve them. Put listener assertions in their own group, or leave them out, and say which you did — don't mix them into the server's operation-coverage count. `TMF760` v5.0.0 has 14 paths: 4 resource paths, 2 `/hub` paths and 8 `/listener/...` paths.
- **Expected status codes**: each operation's own `responses` keys (e.g. `200`/`201`/`204`/`400`).

**A resource with no path of its own**: some schemas define a resource that no path serves directly. `TMF760` v5.0.0 has no `/productConfiguration` path; `ProductConfiguration` only appears nested inside `CheckProductConfiguration` and `QueryProductConfiguration`. Don't invent a CRUD path for it. Test it through the resources that carry it (its required fields and enums asserted on the nested objects in their request and response bodies), and say so in the summary, so a reader asking for "ProductConfiguration tests" sees why there are no operation tests for it.

## Step 3 — Select fixtures, validating every sample before trusting it

Prefer a real fixture from `${CLAUDE_PLUGIN_ROOT}/knowledge/apis/{TMFxxx}/samples/` over a schema-derived generic one. **Before using any sample, check its field names against the schema's own properties for the resource it claims to represent — do not cite or use a sample on trust.** Confirmed as a real, recurring risk, not a hypothetical: `TMF679`'s cached schema is `v4.0.0`, but every file under its `samples/` is v5-shaped, with field names the v4 schema doesn't define (`generate-implementation-scaffold-from-usecase`'s own `SKILL.md` documents the full finding). A sample whose fields don't match the schema is not a usable fixture — fall back to a schema-derived generic value (correct types, satisfying `required`/`enum` constraints) and say explicitly that the real sample was rejected for a version mismatch, not silently swap it in anyway or silently drop it with no explanation.

**Check each sample against the schema its operation actually uses**, not always the full resource. A request sample is checked against the request-body variant (`_Create`/`_Update` in v4, `_FVO`/`_MVO` in v5, per Step 2); a response sample against the full resource. The full resource has server-set fields (`id`, `href`) that the create variant doesn't define, so checking a request against it hides exactly the mismatch you're looking for.

Worked case, `TMF620`'s `Category_create_1_request.sample.json`: it satisfies `Category_Create`'s `required: ["name"]`, but it also carries `id` and `href`, which `Category_Create` doesn't define (they exist only on the full `Category`), and its `href` values point at `.../productCatalogManagement/v5/...`. It is a usable fixture only after stripping `id` and `href` — say that you did so, rather than presenting it as a clean match. Note that `Category_Create` doesn't set `additionalProperties: false`, so a JSON Schema validator passes the extra fields silently: the field-name comparison has to be done explicitly, not left to the validator. The matching `Category_create_1_response.sample.json` checks against the full `Category` and needs no change.

**Sample sets are often only partly usable** — judge each file on its own, never the set as a whole. Of `TMF620`'s 14 `Category_*` sample files, the four `Category_{Create,AttributeValueChange,StateChange,Delete}.example_request.json` event examples carry v5 event fields (`@baseType`, `source`, `reportingSystem`) that the v4 `CategoryCreateEvent` doesn't define, and `Category_partialupdate_2`/`_3_request` are JSON Patch operation lists (`op`/`path`/`value`), not `Category_Update` bodies. Use the files that pass, fall back to schema-derived values for the rest, and list in the summary which file went which way and why.

**OpenAPI `discriminator` with `oneOf` gives false failures under plain JSON Schema validators.** v5 schemas model polymorphic fields as `oneOf` + `discriminator` (e.g. `TMF760` v5.0.0's `AttachmentRefOrValue` is `oneOf: [Attachment, AttachmentRef]` with `discriminator.propertyName: "@type"`). JSON Schema has no `discriminator` keyword, so a validator such as Python's `jsonschema` ignores it; when a payload happens to satisfy more than one branch (common, since most properties are optional), `oneOf` fails with "valid under each of". Either honour the discriminator (pick the branch named by the `@type` value through `discriminator.mapping`, then validate against that branch only) or relax `oneOf` to `anyOf` where a `discriminator` is present — and say in the suite which you did. Don't report those failures as non-conformance; with this relaxation all 26 of `TMF760`'s request/response/event samples validate.

## Step 4 — Generate the assertions

One test per assertion category per resource/operation, in a form the target language/framework can actually run (ask which framework if not stated, the same discipline `generate-implementation-scaffold-from-usecase` Step 1 uses for its own target-language question). Each assertion cites what it's checking and against which real schema element (`# asserts Category_Create.required includes 'name', per TMF620_v4.0.0.json`) — a reader should be able to trace every assertion back to the schema without re-reading it.

## Step 5 — Run against a real implementation, if one is supplied

If given a base URL or a set of example request/response pairs, actually check each assertion against it and report pass/fail per assertion, not a single aggregate verdict. If no implementation is supplied, the output is a standalone test suite explicitly marked "ready to run once an implementation exists" — don't fabricate a pass/fail result with nothing real to check it against.

## Output format

The generated test code, then a summary: the schema file tested and the `info.version` it declares (flagging any difference from the index label), assertions generated per category (required-field / enum / operation-coverage / status-code) per resource, whether `/listener/...` operations were included or left out, any resource tested only through the resources that nest it, which samples were used as fixtures as-is vs. used after stripping undefined fields vs. rejected (and why) vs. fell back to schema-derived generic values, how `oneOf` + `discriminator` was handled, and — if an implementation was supplied — the pass/fail count per category.

## What this skill does NOT do

- Does not test business/semantic correctness beyond what the schema itself defines — a field being present and correctly typed is not the same as the implementation's business logic being correct, and this skill only checks the former.
- Does not invent a required field, enum value, or status code the schema doesn't declare — an API with no `enum`-constrained fields produces zero enum assertions, not a fabricated one.
- Does not use a sample payload without checking it against the schema first — a version-mismatched sample is worse than no sample (Step 3).
- Does not report a `oneOf` + `discriminator` failure from a plain JSON Schema validator as non-conformance (Step 3).
- Does not fabricate a pass/fail verdict when no real implementation was supplied — an unimplemented suite is reported as exactly that.
- Does not test a whole use case's end-to-end flow — that's `generate-test-cases-from-usecase`; this skill is scoped to one API's own contract.
