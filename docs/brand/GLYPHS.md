# Glyph usage

The AI Advisors glyph set covers workbench actions, supplied evidence, provider and run status, and the five advisor panels. Each glyph has one primary meaning. Keep the label next to the symbol so people can recognize it, find it by voice, and use the same words when asking for help.

- [Glyph gallery with Candlelight and paper previews](glyph-gallery.html)
- [PNG contact sheet](assets/glyphs/glyph-sheet.png)
- [Individual SVG masters](assets/glyphs/)
- [SVG symbol sprite](assets/glyphs/glyph-sprite.svg)
- [AI Advisors brand kit](index.html)

## Scale and placement

| Spec | Use |
| --- | --- |
| 24 × 24 design grid | Draw on the supplied grid with a 1.75-unit stroke, round caps, and round joins. Retain the padding built into the outlines. |
| 24 px default | Use with buttons, workbench states, source headings, and panel cards. Start with an 8 px gap between the glyph and its label. |
| 20 px compact | Use in dense secondary metadata with the full text label. Use 16 px only for low-density inline references whose meaning is already in text. |
| 32–40 px editorial | Use to identify panels or explain a workflow in a brand layout. Reserve the logo for product identification. |
| 44 × 44 px activation area | Give controls a comfortable target through padding, including on touch layouts. Use the larger size when space permits and keep neighboring targets distinct. |

Set SVG dimensions through CSS or explicit width and height. Keep the aspect ratio. The supplied color inherits from `currentColor`, so the entire labeled control can use one semantic foreground color. With an SVG file placed using `<img>`, the containing page does not set the SVG’s internal `currentColor`. For a branded color use inline SVG, an inline sprite, or a locally served sprite. For print exports, convert to the specific ink color needed and keep the SVG master editable.

Let the label wrap at narrow widths or high zoom. Use a consistent left-aligned leading glyph in English labels and align status glyphs with the first line of longer descriptions. Use a visible focus outline around the whole interactive control and keep it outside the glyph.

## Work

| SVG file stem | Visible label examples | Recommended use |
| --- | --- | --- |
| `new-question` | Start a new question | Start a fresh question draft. Identify any clearing behavior in text before it affects unsaved input. |
| `run` | Submit Query | Start separate advisor answers after reviewing the plan and provider. |
| `roundtable` | Round Table | Start a discussion using the selected advisors and round count. |
| `pause` | Pause after current work | Request a pause while a run is active. Once requested, show the waiting state and explain the current request can finish. |
| `resume` | Resume unfinished work · Resume saved result | Return to work. Keep the label specific because reopening a saved result and resuming an unfinished run have different provider effects. |
| `save-result` | Save result | Save the run or checkpoint to local history. Report the actual scope, such as “Checkpoint saved.” |
| `search-results` | Search saved results | Locate saved records. Name the searchable fields where that distinction matters. |
| `export-record` | Export complete Markdown · Download decision report | Download a file. Name the format and scope. Put the choice to include notes in the form. |
| `bookmark` | Stable local bookmark | Open the saved result’s stable local link. The history pin is a separate control. |

## Evidence and records

| SVG file stem | Visible label examples | Recommended use |
| --- | --- | --- |
| `source-excerpt` | Supplied source S1 | Identify an excerpt entered for this question. Show its source ID, label, and date or “Date unknown.” |
| `source-link` | Open reference for S1 | Mark a real link to a named reference. Keep the URL or destination clear when it affects the user’s choice. A supplied reference can be recorded as plain text. |
| `compare-results` | Compare saved results | Compare two saved records. Keep the records’ names visible. |
| `disagreement` | Advisor disagreement | Flag a material difference between generated perspectives. Surface the competing views and next check. |
| `missing-evidence` | Missing evidence | Name what is needed, such as the sample date or a soil moisture reading. Pair the question-mark shape with the specific missing item. |
| `personal-note` | Personal notes · Save personal notes | Identify the user’s annotation or a control for editing it. Label generated analysis separately by its author or role. |

## Provider and status

| SVG file stem | Visible label examples | Recommended use |
| --- | --- | --- |
| `provider` | Configured provider · Execution receipts | Label a provider destination or request metadata. Render connection or verification states separately if observed. |
| `complete` | Run complete · Result saved | Use after a confirmed operation. Name the operation so completion has a defined scope. Generated advice and source support use text labels and source IDs. |
| `working` | Waiting for provider · Working, 2 of 3 contributions saved | Indicate an active operation. Include the confirmed progress or waiting stage. The glyph works as a static symbol. |
| `attention` | Retry needs acknowledgment · Synthesis needs review | Use where an explicit choice or review remains. State the consequence next to the control. |
| `error` | Save failed · Provider request failed | Identify a known failure. State what the app retained and identify the next available action. |
| `provider-offline` | Offline mode | Show deliberate offline startup. Explain that saved work remains available and provider requests require configured access. |

Use the complete glyph only after confirmation from the workbench. Leave it off partial, queued, uncertain, stale, and draft states. In a partial run show the working or attention glyph with plain text that names the pending part. For uncertain retries, keep the native checkbox, acknowledgment wording, and action label together. The glyph reinforces the message. Success color belongs on confirmed actions and statuses. A recommendation from several advisors still needs evidence review.

## Advisor panels

| SVG file stem | Visible label | Recommended use |
| --- | --- | --- |
| `agriculture` | Agriculture | Use for the crop, soil, irrigation, climate, market, and farm-practice panel. Use with the panel name in Agriculture campaign material. |
| `software` | Software | Use for software design, testing, implementation, security, and accessibility. |
| `ai-workflow` | AI Workflow & Delegation | Use for prompt handoffs, delegation choices, and review or recovery planning. |
| `accessibility-effort` | Accessibility & Effort | Use for the panel on input, handoffs, and day-to-day effort. Use text to describe support in a specific interaction. |
| `evidence-judgment` | Evidence & Judgment | Use for the panel on claim support, alternatives, and uncertainty. |

Use the catalog labels exactly in the app and in walkthroughs. Keep all five panel marks in the accent family. Status hues stay available for status and evidence gap callouts. In a native select use plain text. The associated panel description or heading can carry the glyph. [Panel catalog](../../lib/experts/definitions/panels.json)

## Color pairings

Use the accent for ordinary actions, source references, and panel glyphs. Use the primary foreground for monochrome layouts. Keep labels and glyphs opaque and use the glyph shape plus specific wording when color conveys a status.

The ratios below use unblended sRGB colors, rounded to two decimals. The first dark number is on the base surface and the second is on the raised surface. The first light number is on paper and the second is on lifted paper. All listed foreground pairs meet the kit’s 4.5:1 contrast target.

| Role | Candlelight on `#121212` / `#242424` | Paper on `#F3E9DB` / `#FCF6EC` |
| --- | --- | --- |
| Primary | `#EBD2BE` · 12.93 / 10.71 | `#24211F` · 13.33 / 14.88 |
| Accent | `#A6ACCD` · 8.39 / 6.95 | `#4B5279` · 6.29 / 7.02 |
| Confirmed | `#98C379` · 9.29 / 7.70 | `#3F612D` · 5.91 / 6.60 |
| Review or evidence gap | `#F59E0B` · 8.72 / 7.23 | `#81540C` · 5.45 / 6.09 |
| Error | `#E06C75` · 5.86 / 4.86 | `#8C342F` · 6.61 / 7.38 |

Use Paper pairs for workbench controls and Candlelight pairs for dark campaign artwork. On the mid Candlelight surface `#1A1A1A`, the listed foregrounds range from 5.45:1 to 12.01:1. Reserve `#6B7280` for dark-artwork decoration and use `#A6ACCD` for meaningful secondary text and glyphs. Over a photograph, place the glyph and label on a solid panel. [Paper application tokens](../../static/css/theme.css)

## Keyboard, voice, and screen readers

- Pair the glyph with a visible noun or verb that matches the accessible name. Choose native buttons for actions and native links for destinations or downloads. The full labeled target receives keyboard focus.
- For a glyph that accompanies text, use `aria-hidden="true"` and `focusable="false"` on inline SVG. Use `alt=""` on a decorative SVG loaded as an image. If a standalone instructional image conveys unique information, give it text or an accessible name that describes the information.
- Keep the existing visible path to actions. If a constrained view genuinely requires a glyph-only button, provide a concise accessible name and a visible label on focus and hover. Keep provider requests, export scope choices, and destructive controls labeled at rest.
- Use text to communicate active, waiting, complete, and failed states. When a state changes asynchronously, announce the milestone through the existing status region. Keep polling counts and visual motion quiet. Honor reduced motion if a consuming layout animates a glyph.
- Show state or mode with a shape and a label. For an actual toggle use a native checkbox or a button with a stable label and `aria-pressed`. Keep the visible state explicit. Preserve focus on keyboard and touch workflows when controls or HTMX results update.
- Provide an enabled recovery control when the operation supports one, along with text that identifies what can be resumed. Keep focus and keyboard selection distinct from provider confirmation.

## Use in a document or prototype

In a local HTTP preview, use a relative reference to the symbol sprite. The SVG is decorative because the button contains the action’s label. The brand gallery embeds the SVG geometry directly for offline viewing. For a standalone HTML page that opens from disk, embed the symbol definitions or inline the selected SVG for dependable rendering.

```html
<button type="button">
  <svg width="24" height="24" viewBox="0 0 24 24"
       aria-hidden="true" focusable="false">
    <use href="assets/glyphs/glyph-sprite.svg#glyph-save-result"></use>
  </svg>
  <span>Save result</span>
</button>
```

The individual SVGs are the editable masters. When revising a mark, use the same path geometry in its symbol and the matching previews in the gallery, then refresh the contact sheet. Preview at 20 and 24 px, in both palette pairings and in grayscale. Preserve the symbol ID if existing documents reference it.

The set is supplied for the brand kit. The current app uses its own controls and favicon. Integration requires its own focused keyboard, voice, zoom, and screen-reader review.
