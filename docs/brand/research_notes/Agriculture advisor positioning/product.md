# What the workbench can claim

Read-only source review of the November 12, 2026 working tree and its documented 2.1.0 candidate. The current README says the latest run recovery, context-selection and delayed-response repairs await focused owner verification. The November review documents findings that preceded those repairs. Its findings inform what to check and which assurances to withhold. [README](../../../../README.md) · [November review](../../../PROJECT-REVIEW-2026-11-12.md)

## What is distinctive in the workflow?

### Takeaway

The Agriculture panel is the lead example inside a general local workbench. Its most demonstrable use is to compare readings of a field observation, identify missing evidence and keep the question, reviewed output and operator's next step together.

### Cited findings

- The application identifies itself as AI Advisors 2.1.0. The catalog contains 27 prompt profiles across five panels, ten in Agriculture. Agriculture examples include checking causes of yellowing tomatoes, identifying irrigation measurements and scouting ambiguous leaf damage. [Application metadata](../../../../main.py#L103) · [Panel catalog](../../../../lib/experts/definitions/panels.json) · [Demo](../../../DEMO-WALKTHROUGH.md)
- The standard question form offers a single question to one or several roles, or a roundtable that starts at one round. Different perspectives are role prompts. The advisor model can be shared, and a distinct synthesis model is optional. [Question form](../../../../templates/index.html#L40) · [Role definitions](../../../../lib/experts/definitions/advisors.json)
- Optional context includes goal, decision, constraints, location/date, desired deliverable, background and excerpts. Excerpts have labels, passages and local IDs such as S1. The question form shows the receiving origin, selected models and initial planned calls, and offers review and per-question inclusion for optional context. [Context form](../../../../templates/partials/task_input.html) · [Dispatch preview](../../../../templates/index.html#L60) · [Receiving origin](../../../../main.py#L284) · [Source contract](../../../../lib/contracts.py#L42)
- Structured roundtable views can display generated support classifications, options, unresolved disagreements, turn IDs and an evidence check. The structured validator rejects unknown source and completed-turn IDs. An ID establishes that an excerpt or completed turn exists. A person must still assess whether the text supports the claim. [Evidence view](../../../../templates/partials/evidence.html#L7) · [Reference validation](../../../../lib/services/consensus_contracts.py#L98)
- Saved results reopen locally, and operators can separately save status, next step and outcome. Markdown and JSON records and abridged briefs give several ways to retain or share captured material. Complete JSON is the portable archive. Notes are optional in JSON and decision report exports. The exported question and source passages can themselves contain private details. [Saved-work entry](../../../../main.py#L897) · [Personal notes](../../../../templates/partials/personal_notes.html) · [Export controls](../../../../templates/partials/saved_tools.html) · [Export routes](../../../../main.py#L1243)

### Inferences

- The strongest initial demonstration is an ordinary ambiguous observation and one next check. A technically impressive report is a weaker proof of value than being able to return to the question, supplied passage and next check after a break.
- “See the reasoning” can refer to the written explanations, stated assumptions, and visible differences among responses. Avoid using it as a promise of model internals, factual verification or uniform output quality.
- Agriculture-led external messaging can use the existing app name and panel label. This presents a focused audience example without implying that the current workbench offers farm records, sensors, monitoring or diagnosis.

### Gaps

- No practitioner interviews, observed demand, Agriculture role-quality benchmark, or measured time savings were established by this audit. The local case library contains fictional examples.
- No latest-candidate provider or end-to-end acceptance was run for this audit. Presence of a control or a prompt rule establishes implementation intent and scope.

## What are the boundaries of local, evidence and recovery claims?

### Takeaway

Market the records and review workflow. Publish the operating boundary beside any local-use claim and keep output reliability, field authority and release maturity explicit.

### Cited findings

- The launcher binds the server to loopback. `--offline` allows startup without a configured key. It sets `ALLOW_MISSING_API_KEY`, so the flag itself does not enforce provider network isolation where credentials are present. Saved-work viewing/export can avoid new model requests. New AI output requires a configured provider and deliberately submitted text is sent there. [Launcher implementation](../../../../lib/operations.py#L71) · [Provider dispatch](../../../../lib/engine/llm_client.py#L35) · [Operating notes](../../../../README.md)
- Advisor selection and round count give an initial call estimate. Fallback or resume can add calls and usage depends on what the provider returns. Pausing may wait for already started work. Where a prior response may be missing a checkpoint, Resume can require acknowledgment of repeating that request. [Dispatch preview](../../../../templates/index.html#L60) · [Run view](../../../../templates/partials/run.html) · [Retry view](../../../../templates/partials/uncertain_retry.html) · [Demo prerequisites](../../../DEMO-WALKTHROUGH.md)
- Agriculture profiles work with supplied evidence. The climate and commodities profiles explicitly lack live data unless supplied, and the pest profile asks for distinguishing observations before treatment. The app does not independently browse for current facts or inspect fields. [Advisor definitions](../../../../lib/experts/definitions/advisors.json) · [Demo limits](../../../DEMO-WALKTHROUGH.md#what-makes-this-a-useful-demo)
- The template exposes visible actions and optional shortcuts for question, search, save and resume. The repository records earlier targeted checks and some owner observations. Latest-candidate dictation, assistive technology, print and recovery observations remain pending. [Shortcut help](../../../../templates/index.html#L8) · [README](../../../../README.md) · [November evidence record](../../../PROJECT-REVIEW-2026-11-12.md#evidence-record)

### Inferences

- “Local workbench with local records and a provider you configure” is more precise than “private AI,” “offline AI” or “your data never leaves the device.”
- A one-case demonstration can substantiate interface comprehension. It cannot establish model accuracy, accessibility conformance, downtime protection, provider retention practices or predictable cost.
- Audience and adoption language should describe prospective use by one operator at a time. Do not infer product demand, user counts, measured productivity, field outcomes, a business model or an institutional relationship.

### Gaps

- Current setup and run recovery still need owner-observed validation. Earlier observations apply only to the checked revision and workflow.
- Provider routing, retention and price depend on provider/account configuration. This local audit supplies no evidence of those terms.
- The current source gives no basis for agronomic validation, formal compliance, brand clearance, or paid-market readiness.
