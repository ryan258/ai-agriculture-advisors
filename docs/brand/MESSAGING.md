# Messaging and voice

**AI Advisors**  
**See the reasoning. Keep the record.**

**Category** · Local decision workbench  
**Lead example** · Agriculture panel  
**Working description** · AI Advisors helps one person compare AI perspectives on a question, review the evidence they supplied, and save their decision and next step.

## Positioning

For growers, crop scouts and independent advisors working through an observation or choosing what to check next, AI Advisors offers a local place to compare several AI perspectives and preserve the record. Start with one question and the details you have. Bring the result, its uncertainties and your notes back when you have another observation or a person to consult.

**Primary promise** · Return to the decision with the original question, source passages and your next step in view.

| Audience | Job to lead with | Proof to show |
| --- | --- | --- |
| Grower or crop scout managing their own notes | Make sense of a field observation and choose the next observation or question. | One fictional scouting note, two relevant AI perspectives, and a saved next check. |
| Independent agronomist or consultant evaluating their own workflow | Prepare a focused question or review an assumption before a conversation. | Compare an excerpt with a generated claim, then export the reviewed record. |
| Individual operator outside agriculture | Compare approaches, resume a paused decision, or find the reasoning behind earlier work. | Show a relevant panel and one deliberate return to the record. |

The U.S. English audience and agriculture-first rollout are working choices for the materials in this kit. Audience fit, willingness to install and repeat use are unmeasured. Introduce the full name **AI Advisors** on first mention and the **Agriculture panel** as the lead example. Use “an AI perspective” for a single profile and “AI roundtable” for the moderated discussion. Keep role labels such as **Soil Health Specialist** when pointing to a control, with nearby text identifying them as AI profiles.

## Message hierarchy

| Message | Concrete support |
| --- | --- |
| **Compare perspectives on the same question.** | Select relevant AI profiles. Read their individual answers or run a roundtable and review its summary. |
| **Keep the evidence close.** | Choose the excerpts to include. Read the supplied passages next to the result and inspect generated references when shown. |
| **Pick up where you left off.** | Save the result and your own next step. Open it again from Saved Results or export it for your records. |

Keep the tagline beside a visible explanation, a comparison, or a record. “Reasoning” refers to the written explanations, assumptions and disagreements available for inspection. Tie claims to the evidence the reader can review. Use “can show” when a display depends on the type, status or contents of the result.

## Voice

Write like a careful colleague reviewing the same field note. Use short sentences, ordinary words and verbs that point to a decision. Name the observation before the hypothesis. Address the operator as “you.” Preserve the reader’s room to decide. “Compare,” “review,” “record,” and “reopen” describe real actions.

| Situation | Preferred wording |
| --- | --- |
| There is a material unknown. | “Which observation would help you distinguish these explanations?” |
| The reader is choosing context. | “Choose the excerpts you want to send with this question.” |
| An answer cites S1. | “Open the supplied passage and check what it supports.” |
| Work is still incomplete. | “Review the completed answers. The synthesis is still pending.” |
| The user has a way forward. | “Save your next check so you can return to it.” |
| A provider is needed. | “New answers use the provider you configure. Review the destination and selected context before sending.” |

Use sentence case for headings, controls and calls to action. Use the product’s existing labels in walkthroughs. Keep the voice steady during a failed or partial run and name the state. Use “suggested explanation,” “unknown,” and “next check” for model output where those labels apply. Reserve “decision” and “outcome” for entries the operator makes. Phrases such as “verified insights,” “independent experts,” “diagnoses crop stress,” “always private,” and “saves hours” require evidence or capabilities the current kit cannot substantiate.

## Claims register

| Topic | Draft language | Evidence or qualification |
| --- | --- | --- |
| Local operation | “A local workbench for one operator. Your saved records are stored on your machine.” | Supported launcher uses loopback. Mention configured provider when describing new answers. [Local operation](../../README.md#start-or-resume-locally) |
| AI perspectives | “Ask selected AI profiles for separate answers, or run a moderated roundtable.” | Roles are prompts. Agreements are generated and may come from the same model. [Workflow](../../README.md#a-useful-work-loop) |
| User-supplied evidence | “Bring excerpts you choose. Review them alongside the answers.” | Structured output can cite supplied IDs and completed turns when available. The operator checks support. [Evidence view](../../templates/partials/evidence.html) · [Validation](../../lib/services/consensus_contracts.py#L98) |
| Deliberate dispatch | “The question form shows the receiving origin, configured models and initial call estimate. Choose optional context for each question.” | Provider terms, returned metadata, final calls and cost can vary. Latest repairs await owner verification. [Dispatch controls](../../templates/index.html#L60) |
| Saved work | “Save the result and your own next step. Reopen your saved work without making a new model request.” | Pause and Resume are separate controls for working runs. Current recovery behavior is under owner verification. [Saved work](../../README.md#find-reuse-and-export) · [Run view](../../templates/partials/run.html) |
| Export | “Export a Markdown record or portable JSON archive. Open an abridged brief for a shorter view.” | Review exact questions, sources and notes inclusion before sharing. Use JSON for archival fidelity. [Exports](../../README.md#find-reuse-and-export) |
| Accessibility | “The workbench offers visible controls and keyboard shortcuts for question, search, save and resume.” | Browser and OS shortcuts may take priority. Formal conformance, dictation, and assistive technology acceptance remain unverified. [Shortcut help](../../templates/index.html#L8) · [November evidence](../PROJECT-REVIEW-2026-11-12.md#evidence-record) |
| Agriculture judgment | “Use it to compare explanations and prepare the next check. Base field decisions on current local evidence and qualified judgment.” | Cases are illustrative. Hold diagnostic, treatment, live-data, regulatory and measured performance claims. [Agriculture example](../DEMO-WALKTHROUGH.md#1-agriculture-check-before-changing-inputs) |
| Release status | “2.1.0 candidate.” | November recovery and context repairs are in the source. Current owner checks remain pending. [Current status](../../README.md) |

## Short answers for readers

**Are these human experts?**  
The profiles are written prompts for AI. They offer different lenses and may use the same model. A qualified person can review the evidence and make the field decision.

**Where does my information go?**  
Saved records are stored locally. When you request new analysis, your question and any included context go to the provider you configured. Review its terms and send only the details needed. Check exports before sharing them.

**Can I use it without a provider key?**  
You can start for saved-work use without a key. New answers require a working configured endpoint and model. The startup option for missing credentials leaves provider settings in place if they already exist.

**Will it tell me what to apply?**  
Use the Agriculture panel to compare explanations, record what you observed and prepare a question for local extension or a qualified advisor. Treatment decisions require applicable field evidence, local guidance and current label directions.

**Does it check the links I enter?**  
Supply the relevant passage yourself. A URL identifies a reference. The workbench displays the excerpt you entered so you can review how the answer uses it.

**Will the comparison take more time or requests?**  
A roundtable uses an advisor request for each selected role per round, plus synthesis. Some fallback or retry paths add requests. The form shows an initial estimate. Choose a single perspective for a smaller first pass.

See the [adoption plan and copy library](GO-TO-MARKET.md) for channel examples and the [source review](<research_notes/Agriculture advisor positioning/product.md>) for the detailed claim basis.
