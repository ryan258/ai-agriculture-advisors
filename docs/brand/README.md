# AI Advisors brand and marketing kit

Open the [illustrated brand guide](index.html) in your browser or share the [print edition](AI-Advisors-Brand-Guide.pdf). Open the [fictional soybean walkthrough](demo.html) to see the Agriculture campaign's lead example. The HTML guide and walkthrough read local files and require no application server or model request.

| Deliverable | Contents |
| --- | --- |
| [Visual and product design specifications](VISUAL-SYSTEM.md) | Brand architecture, identity use, typography, color and contrast, three art directions, product patterns, and export guidance |
| [Glyph gallery](glyph-gallery.html) and [usage guide](GLYPHS.md) | 26 editable icons, an SVG sprite, a PNG contact sheet, and light and dark usage examples |
| [Campaign layouts](campaign.html) | Editable link card, social square, presentation title, and US Letter handout, with finished PNGs, plus an [editable landing-page preview](landing.html) |
| [Messaging and voice](MESSAGING.md) | Positioning, audience, message hierarchy, claims register, FAQ, and language examples |
| [Marketing and adoption plan](GO-TO-MARKET.md) | Landing-page and handout copy, demo script, press copy, outreach, social copy, and pilot measures |
| [Market positioning and SWOT](reports/Agriculture%20advisor%20positioning.md) | Representative U.S. alternatives, four SWOT quadrants, and evidence priorities |
| [Image generation record](IMAGE-PROMPTS.md) | Built-in ImageGen prompts and usage notes for the three WebP images |

## Asset folders

| Folder | Contents |
| --- | --- |
| [Identity](assets/identity/) | Outlined light, dark, black, and white logo and mark SVGs, PNG lockups, avatar, favicon, and field-line pattern |
| [Glyphs](assets/glyphs/) | Individual SVGs, sprite, and contact sheet |
| [Imagery](assets/imagery/) | Field rows, working desk, and soybean leaf detail. All three are generated editorial images. |
| [Campaign](assets/campaign/) | Size-specific sRGB exports |
| [Fonts](assets/fonts/) | Inter, Source Serif 4, IBM Plex Mono, and license notices |
| [Design tokens](assets/tokens.css) | Palette, typography, spacing, radius, and target-size values |

## Working decisions

AI Advisors remains the product name. The U.S. English Agriculture campaign starts with an individual reviewing observations after scouting. Treat audience fit and any effort reduction as hypotheses. The copy identifies the current app as a local, single-user candidate and separates configured provider use from saved-work access. The fictional case and graphic examples are authored for demonstration.

The kit is independent of the running app. Runtime integration, publication, and name or mark clearance are owner decisions. [Current project status](../../README.md) · [Claims register](MESSAGING.md#claims-register)

## Re-export after edits

Edit `index.html` and `guide.css` for the book or `campaign.html` and `campaign.css` for the artwork. The checked-in exports are ready to use. To rebuild them, run the following from the repository root with WeasyPrint available to the selected Python and Poppler's `pdftocairo` on your path.

```bash
python3 docs/brand/render.py
```

The PDF asset labels refer to the files linked from the HTML edition. Keep the `docs/brand` directory together when sharing the editable package.
