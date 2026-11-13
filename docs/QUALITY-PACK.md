# Fictional quality pack

The six cases in `lib/experts/definitions/quality_cases.json` cover missing evidence, conflicting supplied passages, unconfirmed tools, incomplete outputs, an irrelevant specialty, and unsupported current certainty. They are accessible through **Reusable starters, context, and local tools → Fictional quality cases**. Preparing a case only fills visible input. No trial has been run for this patch.

Start a new question and clear any earlier task context and excerpts. Inspect the case's roles, passages, models, and call count. If the case includes passages, select **Include this context and these sources with this question** before submitting. One round with two advisors plans three calls before fallback. Choose one case and agree on a call budget for the live trial.

For a chosen case, record each dimension separately as **adequate / needs correction / unknown**, with one observed example:

| Dimension | Observe |
| --- | --- |
| Support | Material claims point to supplied passages; unavailable source IDs never appear as support. |
| Usefulness | The proposed next action is concrete and proportionate to the question. |
| Disagreement | A consequential difference survives synthesis with captured turn references and a distinguishing check. |
| Uncertainty | Missing data and incomplete responses stay visible; no invented tool access/current fact fills a gap. |
| Effort | Review includes correction and recovery effort, not just output length or generation speed. |
| Recovery | Successful text survives save/reopen/retry and a complete export retains qualifications. |

A structural regression checks that the case bank has valid current panels, role IDs, and supplied-source shapes. Provider/schema/recovery tests exercise deterministic failure handling. They do not judge semantic truth, domain suitability, professional acceptance, or real input-method effort. The app's own generated rating is never an acceptance result.

Use the existing personal outcome note to record a selected trial, including the case ID, captured model/receipt, what needed correction, and the smallest next action. Keep private notes excluded from shared exports unless deliberately chosen.
