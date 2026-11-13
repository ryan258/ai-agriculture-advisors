# Visual and product design specifications

Version 1.0 · November 12, 2026 · [Illustrated brand guide](index.html)

## Identity

Use **AI Advisors** as the product name and **Agriculture panel** as the audience-facing descriptor. The launch headline is **See the reasoning. Keep the record.** “Reasoning” means the written explanations, assumptions, and disagreements visible to the reader. Use the lockup with the descriptor and headline as editable text in the layout.

| Asset | Use | Minimum |
| --- | --- | --- |
| Paper and Candlelight lockups | Paper for pale backgrounds, Candlelight for charcoal | 150 CSS px or 36 mm wide |
| Black and white lockups | Single-color printing, engraving, and monochrome reproduction | 36 mm wide for ordinary print. Request a proof for the chosen process. |
| Standalone mark | Known product context, narrow navigation, application chrome | 24 CSS px or 6 mm wide |
| Avatar | Square profile and presentation avatars | Export at 512 × 512. Keep the mark away from profile crop edges. |
| Small favicon | Tab and bookmark display | Dedicated 16 px SVG master and 32 px PNG |
| Field lines pattern | Decorative band or dark campaign backdrop | Keep detail behind a solid text panel or beyond the text column. |

Set clear space to at least one quarter of the mark height, measured from the art bounds. At 150 px lockup width the supplied 64-unit mark is about 31 px tall, so start with 8 px of clear space and round up. Keep the mark and wordmark together in first-touch placements. Use the outlined SVGs for scaling, the transparent PNGs where an upload requires raster, and the supplied palette variations instead of adding filters. If an adjacent heading already names the product, use empty alt text on decorative logos. An image that functions as a home link needs a meaningful link name.

The paths evoke field rows and parallel lines of inquiry. The square marks a point you can return to. Preserve the arrangement, point, proportions, and built-in spacing. For a busy image, place the artwork in a solid paper or charcoal panel. This proposal uses the existing product name. Name and mark clearance remain an owner decision before broad commercial use.

## Color roles and measured contrast

The workbench and HTML briefs use [Paper application tokens](../../static/css/theme.css). The [brand guide tokens](assets/tokens.css) cover Paper and Candlelight treatments, with Candlelight reserved for dark campaign artwork. The table shows rounded sRGB contrast ratios. Use 4.5:1 as the minimum for ordinary text and 3:1 for essential non-text control boundaries and focus states. Use Ink or Secondary Ink for small text on Paper. Labels and shapes carry state alongside color.

| Role | Candlelight hex | On #121212 | On #242424 | Paper hex | On #F3E9DB | On #FCF6EC |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| Body | `#EBD2BE` | 12.93 | 10.71 | `#24211F` | 13.33 | 14.88 |
| Secondary | `#A6ACCD` | 8.39 | 6.95 | `#534943` | 7.28 | 8.13 |
| Accent, focus, link | `#A6ACCD` | 8.39 | 6.95 | `#4B5279` | 6.29 | 7.02 |
| Success | `#98C379` | 9.29 | 7.70 | `#3F612D` | 5.91 | 6.60 |
| Warning | `#F59E0B` | 8.72 | 7.23 | `#81540C` | 5.45 | 6.09 |
| Error | `#E06C75` | 5.86 | 4.86 | `#8C342F` | 6.61 | 7.38 |
| Decorative neutral | `#6B7280` | 3.88 | 3.21 | `#796A5D` | 4.34 | 4.84 |

Use `#F3E9DB` and `#FCF6EC` for Paper base and raised surfaces. Use `#EBE1D2` for inset workbench surfaces. Use Ink for body text and Indigo for links, outlines, and focus. Solid Indigo controls use `#FCF6EC` text. Use the amber role for a wait or issue requiring attention. Green serves confirmed saves or completion. For dark artwork, use `#121212`, `#1A1A1A`, and `#242424` as surface colors, warm beige for text, and Lavender for accents.

## Typography and layout

| Element | Typeface | Working scale |
| --- | --- | --- |
| Campaign hero | Source Serif 4, 600 | 48–96 px on wide layouts, 42–54 px on narrow layouts, 0.99–1.1 line height |
| Editorial heading | Source Serif 4, 600 | 28–48 px, 1.05–1.18 line height |
| Product heading | Inter, 650–700 | 22–32 px, 1.16–1.3 line height |
| Body and evidence | Inter, 400 | 16–18 px editorial, start at 18 px for sustained product reading, 1.5–1.65 line height |
| Controls | Inter, 600–700 | 16–18 px, at least 1.35 line height |
| Source ID, receipt fields | IBM Plex Mono, 400 | 13–15 px, short strings only |
| Handout body | Inter, 400 | 11–13 pt with generous leading |

The font folder contains local files and SIL Open Font License notices. Web fonts are Latin builds. Use the defined system fallbacks or a verified extended font build for other scripts. Keep paragraph measures near 50–72 characters. Use a 4 px spacing grid with 8, 12, 16, 24, 32, 48, and 64 px increments. Group controls by action and reserve at least 44 × 44 CSS px for frequently used targets. Wrap labels and identifiers at narrow widths, let controls flow vertically, and let genuine data tables scroll in a named container. Keep status and recovery copy in the reading order.

## Photography and graphics

| Direction | Image and palette | Use and crop |
| --- | --- | --- |
| **Field Journal** | Field rows, Paper, Ink, Indigo, serif display | Main Agriculture story, handout, link card. Preserve the curve of the rows and a sense of scale. |
| **Workbench at Dusk** | Notebook, worn wood, Candlelight, Lavender, receipt typography | Demo title, save and return story, export feature. Keep at least two recognizable desk objects. |
| **Look Closer** | Leaf details, raised Paper, dark secondary type, restrained green | Case study and social square. Keep both foreground plants in view. Label the fictional context. |

Use observed details and neutral color grading. Keep type and important information on solid surfaces. Caption generated art and describe visible content in alt text when the image carries information. For a real field note, record permission, date, location at the appropriate granularity, and the source. Show authored UI specimens with a visible illustrative label. Use actual captures only from an approved candidate and with fictional or approved data. Preserve the meaning and legibility of the app controls.

## Product patterns

| Pattern | Writing and design |
| --- | --- |
| Ask | Lead with the question field. Offer optional task details and excerpts underneath. Keep the submit label, plan, and intended provider in reach of the keyboard. |
| Review | Put the observation and supplied excerpts near the relevant AI explanation. Label role outputs as AI perspectives. Give uncertainty and disagreement plain headings. |
| Progress | Use “Running,” “Paused,” and “Waiting” only for their named state. Pair meaningful milestones with polite announcements and keep elapsed time out of repeated announcements. |
| Save and return | Show “Saved” after confirmed persistence. Distinguish reopening a saved record from resuming a working run. Put the operator's next step and actions in plain text. |
| Recover | Name the failed action, retained work when known, and an available next action. Use an explicit confirmation where retry could repeat a provider call. |
| Share | Differentiate complete records from abridged briefs. Keep personal-note inclusion explicit. Set print to dark text on paper and preserve headings, source labels, and reading order. |

Use [glyphs](GLYPHS.md) with visible labels and native control roles. Choose a solid 3 px focus ring with a 3–4 px offset and sufficient contrast. Preserve focus order and support keyboard operation, dictation into named fields, reduced motion, and zoom/reflow. Keep the primary action accessible after any update. These are design targets. Formal acceptance requires checks on the implemented experience.

## Handoff and approval

Use the [campaign layouts](campaign.html) for the link card, social square, presentation title, and one-sheet. Keep SVG masters, font notices, image source labels, and editable copy together. Export sRGB PNGs at each specified size. The one-sheet is US Letter at 300 dpi. For a press printer that needs bleed, CMYK, or a specific PDF standard, request its profile and proof the job against that specification. Use the [claim register](MESSAGING.md#claims-register) and [publication checks](GO-TO-MARKET.md#publication-checks) before sharing a campaign draft.
