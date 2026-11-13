# U.S. agriculture decision-support market

Evidence checked November 12, 2026. This scan covers adjacent choices for an English-language Agriculture introduction. Sources are provider or institution materials and one U.S. national survey.

## What do agricultural alternatives do today?

### Takeaway

The audience can already get agricultural answers from AI assistants, published Extension research, or a human advisor. Dedicated products also handle photo diagnosis and operational data.

### Cited findings

- FBN's April 2026 instructions describe its Norm assistant for agronomic questions and show it inside an FBN account. In September 2026, FBN announced work on a Google-supported AI Context Engine for integrated farm context and future agents. The partnership announcement describes planned capabilities and rollout. It gives no independent evidence of effectiveness. [FBN agronomic tools](https://www.fbn.com/community/blog/fbn-can-help-your-planting-agronomics) · [FBN partnership announcement](https://www.fbn.com/community/blog/fbn-google-ai-futures-fund-partner)
- The Extension Foundation describes ExtensionBot as generating cited answers from curated Cooperative Extension, Ask Extension, and other research-based material. Its project page describes source coverage that depends on institution contributions. [Extension Foundation ExtensionBot](https://extension.org/tools/extbot/)
- Ask Extension offers one-to-one answers from people at participating U.S. land-grant institutions, including Extension and university staff and volunteers. [Ask Extension about page](https://ask.extension.org/pages/index.php/about)
- Plantix promotes an Android app for disease detection and treatment guidance, and its API guide documents classification of diseases, pests, and nutrient deficiencies from plant images. [Plantix Android app](https://plantix.net/en/download/) · [Plantix crop health guide](https://www.plantix.net/en/plantix-intelligence/api-toolkit/guides/)
- John Deere's Operations Center release notes document field and equipment data, mapped crop plans, work planning, and print. This is a reference point for a separate job using operational data. [John Deere Operations Center release notes](https://www.deere.com/assets/pdfs/common/products/technology-products/precision-ag-technology/data-management/operations-center/jan2024-release-notes-en.pdf)

### Inferences

- A job built around preparing a documented question for local expertise fits beside Extension. The brand should show the handoff without implying an affiliation or endorsement.
- An assistant with a broader farm-data corpus has a natural advantage on requests for current or location-specific facts. AI Advisors has a credible narrower role when the person already has observations and excerpts to examine.

### Gaps

- No like-for-like trials of answer quality, setup, geographic coverage, or task completion. Vendor descriptions establish stated scope. Current availability of announced features has not been established.
- No direct interview evidence that growers would adopt the proposed workflow.

## What do general AI workspaces already offer?

### Takeaway

Citations, source selection, and local AI already have credible substitutes. The meaningful question is whether the full compare, save, and return workflow improves a specific task.

### Cited findings

- Google renamed NotebookLM to Gemini Notebook on July 16, 2026. Its Help page describes selecting which sources to include, navigating from a citation to its original context, and saving a chat reply to a note. [Google name announcement](https://blog.google/innovation-and-ai/products/gemini-notebook/notebooklm-gemini-notebook/) · [Gemini Notebook chat help](https://support.google.com/gemininotebook/answer/16179559?hl=en)
- AnythingLLM Desktop documents a one-user local application with selectable LLMs, local model support, document retrieval, and chat logs. Its desktop documentation also describes the storage of processed documents and its database on the user's machine. [AnythingLLM Desktop overview](https://docs.anythingllm.com/installation-desktop/overview) · [AnythingLLM Desktop storage](https://docs.anythingllm.com/installation-desktop/storage)
- The workbench's current documentation describes a chosen input and provider plan, standalone answers and roundtable, a local checkpoint and saved result, personal next-step notes, complete export, and linked follow-ups. [AI Advisors README](../../../../README.md)

### Inferences

- Claim the inspectable sequence. Feature-level claims of uniqueness, privacy leadership, model independence, or superior accuracy would go beyond available evidence.
- Use a plain document or field notebook plus trusted human advice as the primary comparison in early usability work. Saving an AI answer matters only if it improves on how the person actually resumes a decision.

### Gaps

- No comparative measurements of return effort, semantic grounding, the accuracy of disagreement summaries, or time to an appropriate next action.

## What constraints matter to the first audience?

### Takeaway

Treat a desktop-based after-scouting workflow as an audience hypothesis. Make the review and next check visible without implying automatic field diagnosis, connected instrumentation, or real-time conditions.

### Cited findings

- USDA NASS's August 2025 national report says 85% of farms had internet access, 68% had a desktop or laptop, and 82% had a smartphone. These describe farm technology access. [USDA NASS Farm Technology Use and Ownership, p. 5](https://www.nass.usda.gov/Publications/Todays_Reports/reports/fmpc0825.pdf#page=5)
- The EPA describes pesticide labels as approved directions, with federal restrictions on uses inconsistent with labeling. Its detailed questions and answers explain nuances of those rules. [EPA pesticide registration and labels](https://www.epa.gov/pesticide-registration/about-pesticide-registration#label) · [EPA labeling questions and answers](https://www.epa.gov/pesticide-labels/pesticide-labeling-questions-answers)
- The documented AI Advisors candidate runs locally and can reopen saved work without a new model request. Its offline flag permits startup with a missing key. Generation uses the configured provider when available. Current owner verification remains pending. [AI Advisors README](../../../../README.md) · [Launcher implementation](../../../../lib/operations.py#L71) · [November project review](../../../PROJECT-REVIEW-2026-11-12.md)

### Inferences

- A compact after-scouting demo sets the expectation of reviewing a decision back at the computer. Describe reopening saved work and the provider requirement for new answers in plain language.
- A short vignette about comparing observations, checking what is missing, and preparing a question for local Extension is a better proof target than a narrative about treatments, application rates, or yields.

### Gaps

- The device figures establish no adoption intent, usage frequency, willingness to pay, bandwidth by operator, or market size for this workbench.
- Demand, language fit, current accessibility, and the most convenient way to move observations into the app require observation with intended users.
