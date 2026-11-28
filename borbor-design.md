# BORBOR
# COMPLETE WEBSITE DESIGN, UI RECREATION AND FRONTEND IMPLEMENTATION BRIEF

## PROJECT IDENTITY

**Product name:** Borbor

**Product type:** Open-source, local-first molecular biology and computational biology software.

**Core description:** A browser-based scientific workspace for sequence quality control and protein structure inspection.

**Primary audience:**
- Molecular biologists.
- Biotechnology researchers.
- Computational biologists.
- Structural biologists.
- Genomics researchers.
- PhD candidates and doctoral researchers.
- Biomedical research scientists.
- Protein engineering researchers.

**Core promise:**

Research files are processed locally in the browser. They are not uploaded to a remote processing service.

**Brand character:**

Quietly sophisticated, scientific, precise, restrained and editorial.

Borbor must look like a carefully designed scientific instrument, not a conventional SaaS dashboard, a generic laboratory website or a technology marketing template.

The visual direction must follow the supplied Sevora website recreation and motion specifications. Reuse their visual language, layout proportions, backgrounds, typography, animation behaviour, transitions and interface treatments. Replace their portfolio content with Borbor's actual scientific purpose.

This is a visual adaptation, not a literal copy of Sevora's brand.

---

# 1. NON-NEGOTIABLE FRONTEND WRITING AND DESIGN RULES

These rules govern every visible element, including headings, navigation, button labels, descriptions, tooltips, errors, empty states, status messages, reports and metadata.

### 1.1 Language

- Never use an em dash.
- Use natural, direct and scientifically appropriate English.
- No artificial marketing language.
- Do not describe the product as intelligent, autonomous, revolutionary or next-generation.
- Do not use AI-related or machine-learning terminology in the interface.
- Avoid fashionable technology slogans and exaggerated claims.
- Do not use corporate marketing clichés.
- Never describe ordinary file processing as a technological breakthrough.
- Do not humanize scientific objects or assign emotions to software.
- Do not use unnecessary adjectives.
- Write for scientists who understand their work.

### 1.2 Headings

- Do not place small overline labels above section headings.
- Do not use eyebrow headings.
- Do not use decorative category pills above headings.
- Begin sections directly with their main heading or introduction.
- Do not create artificial labels merely to fill whitespace.
- Keep headlines short, clear and informative.

### 1.3 Scientific accuracy

- Never invent statistics, datasets, measurements or scientific results.
- Do not display fake FASTQ quality values.
- Do not fabricate protein structures.
- Do not create fictional research citations.
- Do not invent institutional endorsements.
- Do not invent testimonials from scientists.
- Do not invent customer counts.
- Do not advertise unimplemented analysis capabilities.
- Do not claim formal structural validation unless the relevant methodology has actually been implemented and verified.
- Do not describe approximate measurements as formal scientific scores.
- Do not display a successful processing state until the actual operation has completed successfully.

Every numerical value displayed in the application must come from actual computation or a clearly identified, properly sourced reference.

### 1.4 Product boundaries

The initial interface must be restricted to the established Phase 1 scope:

**Sequence analysis**
- FASTA.
- FASTQ.
- Gzip-compressed FASTQ.
- Sequence statistics.
- Read statistics.
- GC composition.
- Read-length distributions.
- Phred quality statistics.
- Q20 and Q30.
- Per-cycle quality summaries.
- FASTA assembly N50 and L50 where appropriate.

**Protein structure analysis**
- PDB.
- mmCIF.
- Atom inventory.
- Residue inventory.
- Chain inventory.
- Model count.
- Element composition.
- Occupancy statistics.
- B-factor statistics.
- Available structural annotations.
- Local 3D visualization through Mol*.

Do not advertise VCF, BAM, CRAM, GFF, alignment, primer design, adapter contamination screening or other future capabilities as available Phase 1 functionality.

Only expose a capability once its implementation and acceptance tests have passed.

---

# 2. SOURCE DESIGN LANGUAGE

The original Sevora design is the visual authority for this project.

Preserve its precise visual character.

Do not redesign it into a conventional scientific dashboard.

The website must retain:

- Light editorial composition.
- Almost-white page background.
- Subtle diagonal hatch texture.
- Large literary serif headings.
- Precise modern sans-serif interface typography.
- Muted grayscale imagery and illustrations.
- Pale gray hero surfaces.
- White content cards.
- Refined charcoal gradient cards.
- Thin borders.
- Soft layered shadows.
- Generous whitespace.
- Restrained green accents.
- Rounded panels.
- Deliberate spring-based movement.
- Smooth, naturally paced scroll behaviour.

Although some feature cards are dark, the website itself is not a dark-mode website.

The background must remain light.

The composition must feel spacious and considered. Do not compress everything into dense dashboard panels.

## 2.1 Exact colour palette

Use the following palette.

| Purpose | Colour |
|---|---|
| Main background | #F7F7F8 |
| Pale cool gray | #EDEEF1 |
| Borders | #E0E2E6 |
| Muted borders | #C9CDD2 |
| Muted text | #94979E |
| Secondary text | #61646B |
| Main body text | #44454C |
| Charcoal | #24242A |
| Deep charcoal | #1B1B21 |
| Near black | #121218 |
| White | #FFFFFF |
| Green accent | #83CA16 |
| Pale green | #D8F89D |

Use green only for subtle availability, progress and status indicators where appropriate.

Do not turn green into the dominant brand colour.

Do not introduce blue, purple, cyan or neon gradients as a substitute for the source palette.

Gold is not needed as a dominant interface colour. The source uses it sparingly for ratings. Borbor must not introduce artificial star-rating elements.

## 2.2 Background texture

Recreate the original subtle, tiny diagonal hatch texture.

Requirements:

- Almost imperceptible.
- Low contrast.
- Fine repeating diagonal lines.
- Visible only upon closer inspection.
- Applied consistently across the main background.
- Continued through the footer's lower strip.
- No conspicuous checkerboard.
- No heavy grain.
- No aggressive noise.
- No animated background patterns.

Use CSS patterns or a lightweight bundled SVG.

The texture must not interfere with text legibility or the scientific plots.

## 2.3 Card treatments

### White cards

- White background.
- 16px corner radius.
- 1px very light border.
- Little or no shadow.
- Soft internal spacing.
- Clean separation from the page background.

### Dark cards

Use the exact source gradient:

`linear-gradient(180deg, #24242A 0%, #121218 100%)`

Retain:
- Fine dark border.
- Inset top highlight.
- Layered soft shadow.
- Refined depth.
- Subtle monochrome liquid or smoke-like ambient texture only where appropriate.

The texture must remain behind content and must never compromise readability.

Where present, use a slow 12 to 18 second seamless ambient cycle, pause it when offscreen and disable it under reduced-motion preferences.

### Buttons

- Standard corner radius: 8px.
- Stable dimensions.
- No excessive padding changes on hover.
- No exaggerated scaling.
- Clear text hierarchy.
- Distinct primary and secondary variants.

### Icon tiles

- 8px to 12px corner radius.
- Restrained surfaces.
- Consistent outlined or duotone icon treatment.
- No emoji as interface icons.

### Section spacing

Use the original spacing scale:

8, 16, 24, 32, 48 and 64px.

Desktop section spacing should commonly use approximately 96px of vertical padding.

Preserve generous separation between major sections.

---

# 3. TYPOGRAPHY

Use the exact two source font families.

**Headings: Lora**

**Interface and body: Instrument Sans**

Do not substitute generic browser serif or sans-serif fonts.

Prefer the specified font families and their actual font weights.

### Large headings

- Lora.
- Weight 600.
- 56px.
- 64px line height.
- -2% letter spacing.

### Main hero heading

- Lora.
- Weight 500.
- Desktop: 72px / 72px.
- Tablet: 64px / 64px.
- Phone: 48px / 48px.

### Section headings

- Lora.
- Weight 600.
- 36px / 48px.
- -2% tracking.

### Card headings

- Instrument Sans.
- Weight 600.
- 24px / 32px.
- -2% tracking.

Secondary card titles:

- Instrument Sans.
- Weight 500.
- 20px / 30px.
- -4% tracking.

### Body

- Instrument Sans.
- Weight 400.
- 16px / 24px.
- -2% tracking.

Introductory paragraphs:

- 18px / 28px.

Captions:

- 14px / 20px.

Compact functional text:

- 12px / 16px where necessary.

Use tabular numerals for measurements, counts and numerical statistics where appropriate.

Keep scientific values legible.

Do not use oversized serif typography for every piece of content. Reserve it for major headings.

---

# 4. GLOBAL APPLICATION STRUCTURE

Build only the routes required for the actual product.

## Required routes

1. `/` : Complete Borbor landing page.
2. `/studio` : Local-first scientific workspace.
3. `404` : Styled not-found page for unknown routes.

Do not recreate Sevora's About, Projects, Articles, Pricing, Testimonials or Contact pages as independent Borbor pages.

They are not part of the established product scope.

Do not invent additional routes.

All routes must support direct loading and refreshing.

The landing page should have functioning anchor navigation.

The Studio route must load its modules directly.

## Frontend requirements

Use:

- React 19.
- TypeScript.
- Vite.
- Rust WebAssembly integration.
- Dedicated Web Workers.
- Mol* for structure visualization.
- Motion for React or one suitable existing motion library.

Do not install competing animation libraries.

No API key should be required to render the website.

Do not introduce an authentication system, subscription service, database, analytics package or backend.

The local scientific computations must be performed through the previously established Rust and WebAssembly architecture.

---

# 5. SHARED HEADER

Recreate the original Sevora header composition.

At a 1200px viewport:

- Header height approximately 84px.
- Brand at x24.
- Centered navigation.
- Right-aligned dark primary CTA.
- Balanced horizontal spacing.

### Borbor brand

The brand wordmark must read:

**Borbor**

Use Instrument Sans with a strong, clean weight.

Do not copy the Sevora S emblem.

Do not invent a complicated molecular logo or DNA graphic.

Until an official Borbor logo is supplied, use the wordmark without an additional emblem.

### Navigation

Use these navigation items:

- Overview.
- Sequence analysis.
- Structure analysis.
- Privacy.

The primary button reads:

**Open Studio**

It leads to `/studio`.

Navigation items on the landing page scroll to their corresponding sections.

On the Studio page, preserve the same visual language and provide a clear way back to the overview.

### Floating navigation behaviour

Maintain the source's top navigation and compact floating treatment.

The vertical states are separated by approximately 84px.

Use spring stiffness 500, damping 60, mass 1 on the landing page.

Preserve click targets.

Do not add a direction-sensitive hide-on-scroll behaviour.

Do not display two visible headers at the same time.

### Navigation hover

Background changes to pale gray:

`#EDEEF1`

Text remains stationary and legible.

Use the dense navigation spring.

---

# 6. LANDING PAGE: COMPLETE SECTION STRUCTURE

The landing page should maintain the long-form editorial composition of the original.

The following order is mandatory.

## SECTION A: HERO

<heading copy>

**Sequence and structure analysis, in your browser.**

Supporting copy:

"Borbor brings genomic sequence quality control and protein structure inspection into one local research workspace. Select a file, run the available analysis and review your results on your device."

Primary CTA:

**Open Studio**

Secondary CTA:

**Explore capabilities**

### Layout

At desktop:

- Main container begins approximately y140.
- Horizontal gutter 24px.
- Maximum content width 1152px at the 1200px reference viewport.
- Hero panel approximately 612px high, adjusting naturally for content.
- Pale gray gradient surface.
- 32px radius.
- Internal padding approximately 96px.

Use the source hero background treatment:

`linear-gradient(90deg, #EDEEF1 60%, #C9CDD2 100%)`

Left side:

- Main Lora headline.
- Supporting paragraph.
- Primary and secondary buttons.
- Three factual feature statistics.

Right side:

Build an actual Borbor application preview using React components or crisp HTML/CSS illustrations.

Do not use a stock scientist portrait.

Do not use unrelated laboratory photographs.

The preview must show the actual empty-state interface or a real working application view.

Suggested visual composition:

- Borbor workspace.
- Sequence QC and Structure tabs.
- File selection surface.
- Supported file formats.
- Local-processing status.
- No fabricated analysis results.

A small translucent glass panel can overlap the lower-right portion of the preview, following the source's frosted-glass treatment.

Its text:

**Local processing**

"Research files remain on your device."

The northeast-arrow icon button links to Studio.

Only display this privacy statement once local processing and network requirements have been verified.

### Hero statistics

Use three metrics that describe the actual product, not fabricated customers or research achievements:

- 4 supported formats.
- 2 analysis areas.
- 0 remote file uploads.

Display them only when the respective capabilities and privacy requirements have passed testing.

Do not use fictional users, institutional counts, research impact numbers or publication statistics.

Use the source number animation where appropriate, with reserved number widths.

### Horizontal format strip

Replace Sevora's client logo collection with a typographic strip of supported scientific formats:

- FASTA.
- FASTQ.
- PDB.
- mmCIF.

Do not invent academic institution logos, laboratory marks, research partner logos or endorsements.

Preserve the original continuous horizontal marquee:

- Speed: 30px per second.
- Linear movement.
- Seamless duplicate track.
- Faded edges.
- Draggable only on suitable desktop pointer devices.
- No automatic hover slowdown.
- No snapping when user interaction ends.
- Duplicate elements hidden from screen readers.

The repeated labels must remain legible and must not be confused with partner endorsements.

---

## SECTION B: CORE CAPABILITIES

Use the original three-column benefits composition.

Do not use a small label above the heading.

Heading:

**Scientific analysis without unnecessary complexity.**

Supporting copy:

"Open sequence and structure files, inspect their contents and review meaningful measurements without sending research data to another service."

Create three equal white cards.

Each card:

- Approximately 16px radius.
- Thin border.
- Grayscale illustration in the upper section.
- Soft fade into white toward its text region.
- Bottom-aligned title and description.
- No unnecessary shadows.

### Card 1: FASTA sequence analysis

Title:

**FASTA sequence statistics**

Description:

"Inspect sequence counts, nucleotide composition, GC content, sequence lengths and assembly statistics."

Illustration:

A clean sequence analysis interface.

Use actual supported interface elements and no invented numerical results.

### Card 2: FASTQ quality control

Title:

**FASTQ quality profiles**

Description:

"Review read counts, read-length distributions, per-cycle quality and Q20/Q30 measurements."

Illustration:

A grayscale scientific plot composition.

Do not insert fabricated Phred values, read counts or sequencing measurements.

### Card 3: Protein structure inspection

Title:

**Protein structure analysis**

Description:

"Inspect PDB and mmCIF structures through atom, residue, chain and model summaries, alongside interactive 3D visualization."

Illustration:

A properly rendered local Mol* view when available, or a clearly decorative structural diagram when the actual viewer is not available.

Do not use a fabricated structure and present it as an analysed sample.

---

## SECTION C: SUPPORTED ANALYSIS MODULES

Adapt the original selected-work card composition to Borbor's actual scientific modules.

Heading:

**A closer look at what Borbor can analyse.**

Create three large modules using the source's two-column card arrangement where space allows.

### Module 1: FASTA

Supported input:

`.fasta`, `.fa`, `.fna`, `.faa`

Show only implemented results:

- Sequence count.
- Total residues or bases, according to sequence type.
- Sequence length.
- Mean and median length.
- Length quantiles.
- Nucleotide composition.
- GC content for nucleotide sequences.
- Ambiguous nucleotide statistics.
- Assembly N50 and L50 where applicable.

Do not apply nucleotide GC calculations to protein sequences.

### Module 2: FASTQ

Supported input:

`.fastq`, `.fq`, `.fastq.gz`, `.fq.gz`

Show:

- Read count.
- Total sequenced bases.
- Mean and median read length.
- Read-length distribution.
- Mean quality.
- Per-cycle quality.
- Q20 and Q30.
- GC composition.
- Ambiguous-base statistics.
- Invalid or truncated record warnings.

Assume Phred+33 only where specified by the analysis method.

Do not claim adapter contamination detection unless a validated adapter reference set and matching methodology have been implemented.

### Module 3: PDB and mmCIF

Supported input:

`.pdb`, `.ent`, `.cif`, `.mmcif`

Show:

- Atom count.
- Residue count.
- Chain count.
- Model count.
- Element distribution.
- Occupancy summaries.
- B-factor summaries.
- Available structural annotations.
- Ligand inventory.
- Water inventory.
- Explicit missing-residue annotations where present.

Do not automatically interpret B-factors as pLDDT.

Do not claim formal MolProbity clash scores or Ramachandran validation without their validated methodologies.

### Module card appearance

Preserve the source project-card treatment:

- Landscape preview area.
- White frame.
- 16px radius.
- Thin border.
- Separate compact caption area.
- Module name.
- Small diagonal arrow on the right.

These are functional links into the relevant Studio module.

Do not use generic laboratory stock images.

Use actual interface components, clean SVG graphics or properly rendered molecular visualizations.

---

## SECTION D: LOCAL PROCESSING AND SCIENTIFIC CONTROL

Adapt the source asymmetric statistics composition.

Heading:

**Your research data stays under your control.**

Supporting copy:

"Borbor is designed around local processing. The scientific analysis runs in your browser rather than requiring a remote file-processing service."

Create an asymmetric bento composition inspired by the original Why Choose Me section.

### First card

**Local processing**

Description:

"Selected research files are read and analysed within the browser."

### Second card

**No research-file uploads**

Description:

"The application does not send selected file contents to an external processing endpoint."

### Third card

**Transparent calculations**

Description:

"Measurements are accompanied by their calculation methods, relevant assumptions and limitations."

### Fourth dark card

**Scientific restraint**

Description:

"Results should explain what was measured, how it was measured and what cannot be concluded from the available data."

Use the exact dark gradient and restrained smoky texture.

Do not animate scientific text or measurement values continuously.

All statements must correspond to the actual application's privacy and computation architecture.

---

## SECTION E: THREE-STAGE ANALYSIS EXPERIENCE

Use the original sticky services presentation and three scroll-selected states.

Heading:

**From file selection to scientific results.**

This section must have three selectable states:

1. FASTA sequence analysis.
2. FASTQ quality control.
3. Protein structure inspection.

Do not introduce additional analysis modes.

### Desktop layout

Left side:

Three large service-style rows.

Each row contains:

- An appropriate outlined icon.
- Module title.
- One-sentence description.
- Clear active state.

Right side:

A fixed-size square or near-square illustration panel.

When the active section changes, the panel and selected row change together.

### State 1: FASTA

Show a representation of sequence parsing and sequence statistics.

### State 2: FASTQ

Show quality profile and read-length inspection components.

### State 3: PDB/mmCIF

Show a Mol* molecular visualization area and structural metadata arrangement.

These illustrations must correspond to actual product capabilities.

### Scroll behaviour

- Keep the section readable and sticky on desktop.
- Activate matching states near the center of the viewport.
- Reversing the scroll must reverse selection.
- Use 400ms linear crossfades for graphic changes.
- Keep panel dimensions stable.
- Do not allow old graphics to remain fully visible over new ones.
- Clicking a row scrolls to its matching state.
- Clicking updates selection immediately.
- Suppress competing observer changes briefly while navigation settles.

Do not use wheel capture.

Do not add empty spacer sections.

### Tablet and phone

Replace the long sticky presentation with normal-flow module sections or accessible tabs.

Do not preserve a multi-screen sticky region that creates empty space.

---

## SECTION F: THE ANALYSIS WORKFLOW

Recreate the original six-step vertical timeline.

Heading:

**A clear path through every analysis.**

Steps:

1. Select a local file.
2. Validate the file format.
3. Read and parse the input.
4. Calculate scientific measurements.
5. Inspect the results.
6. Export the available analysis summary.

The final export step must only appear as an available action when the required report export has been implemented.

Use a slim 2px gray vertical track with dark progress fill.

No decorative dots.

Each step contains:

- Small outlined icon.
- Heading.
- Short description.
- Active and inactive text styles.

### Timeline animation

The line fill must follow the scroll position of the step centers.

The active step changes as the corresponding row reaches approximately 50% of viewport height.

Use:

- Spring stiffness 500.
- Damping 60.
- Mass 1.

Completed steps remain filled.

Scrolling upward reverses active emphasis and progress.

Do not animate the line based on a fixed timer.

Recalculate positions following responsive layout changes.

---

## SECTION G: AVAILABLE SCIENTIFIC MEASUREMENTS

Recreate the original asymmetric eight-card expertise bento.

Heading:

**Measurements that help you inspect the data.**

Create eight cards in the following order:

1. Read and sequence counts.
2. Base composition.
3. GC content.
4. Read-length distribution.
5. Per-cycle quality.
6. Q20 and Q30.
7. Atom and residue inventory.
8. Chain and model summaries.

Preserve the source's asymmetric two-row composition.

First row:

- Three narrow white cards.
- One wider charcoal card.

Second row:

- One white card.
- One wider white card.
- Two smaller white cards.

Use the source staggered vertical composition.

All outer cards reveal with their own source offsets.

Inner titles and descriptions reveal separately using a shorter displacement.

The dark card should use a very subtle monochrome ambient texture.

Do not animate measurements, graph axes or scientific labels continuously.

Do not introduce measurements unsupported by the relevant module.

---

## SECTION H: SCIENTIFIC INTERPRETATION

Replace the source testimonials section entirely.

Do not include fictional scientists, researcher photographs, quotations, academic endorsements or invented user numbers.

Heading:

**Measurements deserve clear interpretation.**

Supporting copy:

"Scientific software should distinguish direct observations from assumptions and estimates. Borbor must make those distinctions visible."

Use the source split-heading layout and three-column card composition.

### Card 1

**What was measured**

Display the actual calculated measurements and their definitions.

### Card 2

**What was assumed**

Identify relevant analysis assumptions, including supported quality encoding and interpretation choices.

### Card 3

**What cannot be concluded**

Report limitations when the file does not contain sufficient information for a conclusion.

Include a dark card for the third item.

Use the source restrained entrance animation.

No fake reviews, stars or customer quotations.

---

## SECTION I: OPEN-SOURCE PROJECT

Replace the source pricing section.

Borbor is an open-source scientific software project, not a subscription service.

Do not invent:

- Free and Premium plans.
- Monthly prices.
- Annual prices.
- Purchase buttons.
- Customer plans.
- Paid feature lists.
- Subscription toggles.

Heading:

**Built for open scientific work.**

Description:

"Borbor is being developed as an open-source research tool, with a Rust scientific engine that can eventually support browser and native workflows."

Use one balanced editorial composition with:

- Open-source project description.
- Primary CTA: Open Studio.
- Secondary CTA: View source code.

Only display the source-code CTA when the actual public repository URL has been configured.

Do not invent a GitHub URL.

The card should use the same refined light and charcoal contrast as the original pricing composition.

No artificial pricing animation.

---

## SECTION J: FREQUENTLY ASKED QUESTIONS

Heading:

**Questions about using Borbor.**

Use eight individual accordion rows.

Suggested questions:

1. Which file formats does Borbor support?
2. Do my research files leave my device?
3. Does Borbor require an account?
4. How are FASTQ quality scores calculated?
5. How does Borbor handle ambiguous nucleotides?
6. Does Borbor interpret every B-factor as pLDDT?
7. Does Borbor calculate formal protein validation scores?
8. Can I use Borbor for alignment and variant analysis?

Answers must reflect the established implementation and the phase currently released.

For unavailable features, state that they are not included in the current release.

Do not imply that a future capability already exists.

Do not promise offline functionality unless it has been implemented and tested.

### Accordion behaviour

- Eight independent question rows.
- Initially closed.
- Plus icon at right.
- Answer reveals through measured-height animation.
- Answer opacity 0 to 1 over 200ms.
- 40ms entry delay.
- Spring stiffness 600, damping 60, mass 1.
- Neighbouring content follows with 300ms layout transition.
- Plus changes to minus by fading and shrinking its vertical stroke.
- No full-card rotation.
- Rapid repeated interaction must remain responsive.

---

# 7. SHARED FOOTER

Recreate the original spacious inset footer.

Requirements:

- White framed panel.
- Approximately 8px from viewport sides.
- Approximately 24px corner radius.
- Subtle double outer framing.
- Soft shadow.
- Spacious content region.

Left:

**Borbor**

"Open-source tools for local sequence quality control and protein structure inspection."

Right columns:

**Explore**
- Overview.
- Sequence analysis.
- Structure analysis.
- Privacy.

**Workspace**
- Open Studio.
- FASTA.
- FASTQ.
- PDB and mmCIF.

All links must lead to real internal destinations or functioning anchors.

Do not invent social-media accounts.

Do not include placeholder external links.

Preserve the generous empty space below the columns, as in the source.

### Bottom strip

- Approximately 68px high.
- Dark diagonal-hatch texture.
- Near-black background.
- Fine separation from the white panel.

Suggested text:

"Borbor | Open-source scientific software"

Do not retain Sevora's creator attribution or Framer credit.

Do not include the fixed "Get the template" button.

---

# 8. STUDIO APPLICATION INTERFACE

Route:

`/studio`

This is the actual working application.

It must look like a natural extension of the landing page.

Do not create a separate generic SaaS dashboard design.

Preserve the source palette, typography, card treatment, diagonal background texture, shadows, borders, button surfaces and interaction style.

## 8.1 Studio layout

Use a centered content region with the same horizontal gutters.

At desktop:

- Shared header at top.
- Main page heading.
- Short description.
- Two functional module tabs.
- Main file processing area.
- Results section.
- Footer.

Heading:

**Open a research file.**

Description:

"Choose a sequence or protein structure file to begin local analysis."

Tabs:

- Sequence QC.
- Structure inspection.

Do not add nonfunctional tabs.

Do not introduce login, account creation or profile menus.

## 8.2 Sequence QC interface

Supported extensions:

- `.fasta`
- `.fa`
- `.fna`
- `.faa`
- `.fastq`
- `.fq`
- `.fastq.gz`
- `.fq.gz`

Display a large white bordered file-selection surface.

Use:

- 16px radius.
- Thin #E0E2E6 border.
- White background.
- Refined spacing.
- Simple outlined file icon.
- Direct instructions.
- Choose file control.
- Drag-and-drop support.
- Supported format names.

Primary file-selection text:

**Choose a sequence file**

Supporting copy:

"Select a FASTA or FASTQ file from your device."

Do not use wording that suggests the file is being sent to cloud storage.

Before processing, display the selected filename and file size.

Validate file content in addition to its extension.

### Processing state

Display actual processing states:

- Ready.
- Reading file.
- Decompressing where applicable.
- Analysing.
- Complete.
- Cancelled.
- Error.

A progress indicator must reflect real Worker progress.

Never fabricate a percentage or artificial waiting period.

Include a Cancel action while processing.

Cancellation must actually stop the current job.

### FASTA result presentation

Show only calculations supported by the Rust engine:

- Sequence count.
- Total bases or residues.
- GC percentage where appropriate.
- Minimum and maximum length.
- Mean and median length.
- Quantiles.
- Composition.
- Ambiguous-base statistics.
- Assembly N50 and L50 where applicable.

Do not show N50 as a regular FASTQ read metric.

### FASTQ result presentation

Show:

- Read count.
- Total sequenced bases.
- Mean and median read length.
- Read-length distribution.
- Per-cycle quality.
- Mean quality.
- Q20.
- Q30.
- GC composition.
- Ambiguous-base statistics.
- Warnings.

Use clean scientific plots.

Chart axes, labels and values must come directly from Rust analysis results.

Do not add made-up reference thresholds.

Every graph should have a clear title, appropriate units and understandable labels.

### Results layout

Use the original card design system.

Primary summary:

A balanced row of compact white statistic cards.

Detailed results:

Larger chart and table cards.

Use charcoal cards sparingly for selected information.

Maintain generous spacing.

Do not turn the results page into a dense spreadsheet.

## 8.3 Structure inspection interface

Supported extensions:

- `.pdb`
- `.ent`
- `.cif`
- `.mmcif`

Heading:

**Inspect a protein structure.**

Supporting copy:

"Select a local PDB or mmCIF file to inspect its structural information and 3D representation."

File selection must be entirely local.

### Desktop layout

Use a balanced two-column composition.

Left:

Mol* viewer.

Right:

Structural summary and metadata.

The viewer must preserve normal zoom, camera, rotation and molecular representation controls.

Do not apply unnecessary card tilt or pointer transforms to the viewer itself.

### Structural summary

Display:

- Atom count.
- Residue count.
- Chain count.
- Model count.
- Element distribution.
- Occupancy statistics.
- B-factor statistics.
- Available secondary structure annotations.
- Ligand inventory.
- Water inventory.
- Missing-residue annotations when explicitly available.
- Alternate-location information when supported.

### Scientific warnings

Do not automatically label B-factors as pLDDT.

Do not infer missing residues from numbering gaps alone.

Do not report MolProbity scores, formal clash scores or Ramachandran validation without the appropriate validated calculation.

When information is absent, explain that it is unavailable in the provided structure.

### Mol* appearance

Keep the surrounding interface within Borbor's visual system.

The viewer itself must remain scientifically legible.

Use its actual molecular representation and controls.

Do not introduce arbitrary neon colours or decorative effects around the molecular structure.

### Structure processing states

Use the same states as Sequence QC.

Progress must come from the actual Worker.

Do not display a completed report while the parser is still running.

## 8.4 Clearing results

Provide a clear way to finish or clear the current analysis.

When the user clears a file:

- Cancel active work where necessary.
- Release references.
- Revoke object URLs.
- Dispose of Mol* resources.
- Clear displayed analysis results.
- Return to the correct initial module state.

Do not retain research files in LocalStorage or IndexedDB by default.

---

# 9. ANIMATION SYSTEM

The second attachment is the motion authority.

Preserve its measured and specified transitions.

Use one coherent animation system.

Use an existing suitable library or Motion for React.

Do not combine competing scroll engines.

Do not combine CSS transition-all with library-driven transforms.

Create reusable treatments for:

- Section headings.
- Card entrances.
- Text resolution.
- Button surfaces.
- Arrow windows.
- Menus.
- Counters.
- Tabs.
- Accordions.
- Scroll-linked sections.
- The scientific timeline.
- Route transitions.

## 9.1 Motion ownership

Assign one owner per animated property per element.

Separate outer reveal wrappers from inner layout and interaction wrappers.

Do not let entrance transforms overwrite:

- Existing card rotation.
- Mol* camera movement.
- Interactive controls.
- Inner hover effects.
- Button surface effects.

Keep content in normal document flow.

Never animate margins, top positions, padding or font size to imitate an entrance.

Use transforms and opacity.

---

# 10. EXACT MOTION PRESETS

### Preset A: Standard source reveal

- Spring stiffness: 500.
- Damping: 60.
- Mass: 1.
- Initial vertical displacement: 64px.
- Final vertical position: 0px.
- No delay.

Use opacity transitions only where specified.

### Preset B: Soft/deeper source reveal

- Spring stiffness: 300.
- Damping: 60.
- Mass: 1.

Use the specified displacement for each element.

### Preset C: Source mount transition

- Duration: 400ms.
- Bounce: 0.2.
- Initial opacity: 0.
- Final opacity: 1.
- Apply specified offsets and delays.

### Preset D: Source text resolution

Characters begin:

- Opacity: 0.
- Vertical displacement: 10px.
- Blur: 10px.

Resolve to:

- Opacity: 1.
- Y: 0.
- Blur: 0.

Transition:

- 400ms.
- Bounce: 0.
- Initial delay: 50ms.
- Character stagger: 12 to 18ms.
- Total completion: approximately 1 second maximum.

Preserve words as units for wrapping, screen-reader text, spaces, punctuation and kerning.

Do not split body paragraphs into individual characters.

### Preset E: Shared interaction

- Spring-like 400ms.
- Bounce: 0.2.

For dense navigation:

- Stiffness: 500.
- Damping: 60.
- Mass: 1.

### Preset F: Accordion

- Spring stiffness: 600.
- Damping: 60.
- Mass: 1.

Neighbouring layout:

- 300ms.
- Bounce: 0.2.

Containing section may settle over 400ms.

### Preset G: Route transition

Incoming page:

- Opacity: 0 to 1.
- Duration: 200ms.
- Easing: `cubic-bezier(0.27, 0, 0.51, 1)`.
- No translation.
- No scaling.
- No rotation.

Do not fade the shared navigation twice.

### Preset H: Fallback

If physics-based springs are unsupported:

- Standard reveal: 650ms ease-out.
- Deeper reveal: 750ms.
- Mount: 400ms.

Easing:

`cubic-bezier(0.22, 1, 0.36, 1)`

Never set both a duration and spring physics on the same transition expecting both to govern it.

---

# 11. SCROLL SMOOTHNESS

The original source uses a smooth-scroll treatment with intensity 15.

This value is not a portable duration.

Recreate the perceived softness.

Desktop:

- Preserve native scrolling.
- If an enhancement is necessary, use approximately 0.08 to 0.12 interpolation or one equivalent duration-based implementation around 0.8 to 1.0 seconds.
- Wheel multiplier: 1.
- Use one animation-frame loop.
- Do not introduce two separate scroll engines.

The real scroll position must drive the analysis-module section and timeline.

Do not create an unrelated smooth value that visibly lags.

Recalculate measurements when:

- Images load.
- Fonts become ready.
- Accordion content expands.
- Module states change.
- Window resizes.
- Content reflows.

Keep the native scrollbar and text selection working.

Hash navigation must account for header clearance.

Browser back must restore scroll.

Navigation to a new route resets to top unless an explicit hash is provided.

Never reset page scroll when tabs or accordions change.

Touch scrolling remains native.

No artificial scroll snapping.

---

# 12. SCROLL REVEAL CONTRACT

Trigger a normal section reveal when its top reaches approximately 88% of viewport height.

Small cards may use:

- Visibility threshold: approximately 0.12.
- Bottom root margin: approximately -8%.

For large sections, use top-position triggers rather than requiring a percentage of the whole section to be visible.

Ordinary content reveals once per route visit.

Do not make content disappear when scrolling upward.

Scroll-linked elements such as the module section and analysis timeline respond continuously in both directions.

Requirements:

- Fast scrolling must never leave content invisible.
- Content above the initial viewport must count as already revealed when reached through hash navigation.
- Reduced motion shows all content immediately.
- Observer failure must not hide content.
- Script failure must not hide content.
- Focused content must be immediately visible.

Content must remain readable even if animation initialization fails.

---

# 13. LANDING PAGE MOTION MAPPING

Apply the exact source animation principles to the adapted sections.

## A. Header

- Fade in without translation.
- Approximately 200ms after mount.
- Preserve floating header transition separated by 84px.
- Navigation hover background: #EDEEF1.
- No duplicated visible header.

## B. Hero

Whole hero:

- Opacity 0 to 1.
- 400ms.
- Delay 100ms.
- Bounce 0.2.
- No scale.

Heading and description:

- Y64 to 0.
- Opacity 0 to 1 where applicable.
- 400ms.
- Delay 400ms.

Heading uses character resolution preset D.

Description remains a single readable block.

Action row:

- Fade over 400ms.
- Delay 600ms.
- No additional large travel.

Three actual feature metrics:

- Y48 to 0.
- Opacity 0 to 1.
- 400ms.
- Shared delay 900ms.
- Count-up duration 900ms ease-out where count-up is appropriate.
- Reserve numerical width.

Do not invent counts.

The floating local-processing glass card remains attached to the interface preview.

Its arrow uses the shared arrow-window animation.

The format strip:

- Fade over 400ms.
- Delay 300ms.
- Marquee speed 30px per second.
- Linear movement.
- Seamless loop.
- No hover slowdown.
- Disable animation for reduced motion.

## C. Core capability cards

Heading:

- Y64 to 0.
- Preset A.

Three cards:

- First Y96.
- Second Y128.
- Third Y160.
- Preset B.
- Initial opacity remains 1 where the source specifies it.

Start the row together when visible.

On narrow screens, trigger each card independently.

Illustrations must remain separate from their outer card reveal.

Do not introduce transformations that make charts appear to move or distort their underlying information.

## D. Analysis module cards

Use the source selected-work reveal treatment.

Heading:

- Y64.
- Opacity 0 to 1.

Cards:

- Y48.
- Per-visible-row triggering.
- Column delay: 0ms and 80ms.
- No accumulated delays across multiple rows.

Arrow hover uses the shared project-caption arrow behavior.

## E. Local processing and scientific control

Use the source asymmetric benefit-card movement.

- Cards enter with restrained vertical offsets.
- Use preset B.
- Keep text static once settled.
- Dark panel texture remains subtle.
- No card-wide wobble.
- No continuous numerical or text movement.

## F. Analysis module scroll selection

Exactly three states:

1. FASTA.
2. FASTQ.
3. PDB/mmCIF.

Keep the active state synchronized with scroll position.

- Activate near viewport center.
- Reverse cleanly when scrolling upward.
- 400ms linear graphic transition.
- Stable panel dimensions.
- Click selection scrolls to the matching range.
- No wheel hijacking.

Do not add extra state animations.

## G. Scientific timeline

- Section heading: preset A, Y64.
- Timeline group: opacity 0 to 1, Y192.
- Spring stiffness: 300.
- Damping: 60.
- Mass: 1.

Do not combine a parent Y192 animation with another Y192 child animation.

Track:

- 2px.
- Light gray.
- Rounded.
- Dark progress fill.

Step activation:

- Trigger around viewport midpoint.
- Text spring: 500 / 60 / 1.
- Icon transition can be immediate.
- No glowing dots.
- No fixed timer.
- Progress reverses on upward scroll.

## H. Scientific measurements

Use the source staggered bento treatment.

- Outer heading uses preset A.
- Cards use their specified increasing Y offsets.
- Inner text can reveal with Y64.
- Phone distances reduce.
- Dark card ambient cycle is 12 to 18 seconds.
- Pause offscreen.
- Disable under reduced motion.

## I. Scientific interpretation

Adapt the source testimonial arrangement.

Heading:

- Left Y96.
- Supporting copy Y192.
- Use preset B.

Cards:

- Dark card Y32.
- White cards Y64.
- All entrances once per route visit.

No portrait motion.

No fake star animation.

No customer count animation.

## J. Open-source section

Adapt the original pricing-section reveal.

- Heading preset A, Y64.
- White open-source panel Y64.
- Dark callout panel Y128.
- CTA surface animation.
- No numerical price interpolation.
- No subscription controls.

## K. FAQ

Each accordion row must reveal individually as it enters the viewport.

- Initial opacity 0.
- Y96.
- Preset A.
- Reduce displacement on phone.

Opening:

- Measured height 0 to actual content height.
- Preset F.
- Answer opacity 0 to 1 over 200ms.
- 40ms delay.

Closing:

- Fade answer first.
- Finish height collapse second.

Plus icon:

- Vertical stroke shrinks and fades over approximately 180 to 220ms.
- Do not rotate the entire card.

Neighbouring questions move with the layout spring.

No forced scroll movement.

## L. Footer

Do not use a large reveal that keeps the footer hidden until fully visible.

Reveal the following groups once:

- Brand and description.
- Navigation columns.

Use 24px vertical entry and 60ms sibling stagger.

Bottom dark strip:

- Fade over 300ms.
- No travel.

---

# 14. STUDIO PAGE MOTION

The Studio interface must feel refined and responsive without distracting from analysis.

The application is a scientific tool. Motion must never interfere with precision or readability.

### Page entry

Use the shared route fade:

- 200ms.
- Opacity only.
- No translation.

### Workspace heading

Use a restrained source mount reveal.

### Module tabs

Use source shared interaction behaviour.

- Smooth active-state surface transition.
- 400ms where appropriate.
- No layout jump.
- No exaggerated sliding indicators.
- Preserve keyboard access.

### File selection surface

The file selection panel may use the source standard card reveal.

Drag-and-drop interaction:

- Clear active border treatment.
- No pulsing.
- No dramatic scale-up.
- Maintain stable dimensions.

### Processing progress

Progress must reflect actual bytes or records processed.

Do not simulate waiting.

Do not run a timer that invents completion percentage.

A genuine processing state should feel responsive but restrained.

### Result cards

Use normal source card entrances.

Do not animate individual measurement values after the analysis has finished.

### Charts

Do not animate scientific data from one invented value to another.

When data arrives, render the real result.

Transitions may be limited to opacity or a restrained layout appearance.

Do not make an actual graph appear to represent a different scientific measurement during the transition.

### Structure viewer

Mol* must retain control of its molecular representation.

Do not apply:

- Artificial floating.
- Automatic continuous rotation.
- Pointer tilt.
- Parallax.
- Decorative zoom animations.

Normal user-controlled molecular navigation remains available.

### Errors

Error messages:

- Opacity 0 to 1.
- Y4.
- Approximately 160ms.

No form shaking.

No sudden scrolling.

### Completion

Show the actual result only after successful parsing and calculation.

No fake success transition.

Do not clear results automatically while a researcher is inspecting them.

---

# 15. SHARED BUTTON SURFACE ANIMATION

Do not treat every button as a generic scale-up.

The original primary effect is a surface transition.

### Primary button resting state

- Top-to-bottom gradient #24242A to #121218.
- Fine dark border.
- Inset top highlight.
- Layered shadow.
- White text.

### Hover state

Gradient:

`linear-gradient(180deg, #44454C 0%, #24242A 100%)`

- Border becomes charcoal.
- Inset edge and shadow soften.
- Text stays white.
- No font-size change.
- No tracking change.
- No padding change.
- No layout movement.

Transition:

- 400ms.
- Bounce 0.2.

Gradients may not interpolate reliably.

Use two identically sized clipped surface layers and crossfade them.

Do not depend on an unsupported background-gradient interpolation.

### Secondary buttons

Base:

`#EDEEF1`

Hover:

`#FFFFFF`

- 400ms.
- Stable border.
- Dark text.

### Light button on dark surfaces

Base:

`#E0E2E6`

Hover gradient:

`#F7F7F8` to `#E0E2E6`

Text remains dark.

### Press feedback

Optional:

- Scale 0.98.
- Duration 100 to 140ms.
- Apply to inner surface only.
- Never scale the outer layout container.

### Focus

Provide a clear focus-visible outline.

Do not require pointer tracking.

Apply these treatments to:

- Open Studio.
- Explore capabilities.
- Module cards.
- File selection actions.
- Cancel.
- Clear analysis.
- Export result actions.
- All navigation links.
- Accordion controls.
- Back navigation.
- Any additional genuine CTA.

---

# 16. ARROW WINDOW ANIMATION

Preserve the source's distinctive two-arrow icon transition.

Use two arrows within an approximately 24px clipped window.

Resting state:

- First arrow centered.
- Second arrow starts lower-left.

On hover:

- Outgoing arrow travels approximately +24px horizontally and -24px vertically.
- It disappears beyond the clipped window.
- Incoming duplicate travels from -24px horizontally and +24px vertically.
- It settles into the center.

Transition:

- 400ms spring.
- Bounce 0.2.

Reverse cleanly on pointer leave.

No arrow rotation.

Apply to:

- Hero CTA arrow.
- Floating local-processing card.
- Module card captions.
- Relevant Studio navigation actions.

Duplicate icons are decorative and hidden from screen readers.

The actual interactive element carries the accessible name.

---

# 17. MOBILE MENU

Preserve the source mobile menu behaviour.

Base state transition:

- 400ms.
- Bounce 0.2.

Menu panel:

- Opacity 0.
- Y -12.
- 300ms entrance.

Links:

- Y12.
- 40ms stagger.
- Maximum total stagger approximately 200ms.

Closing:

- 180 to 240ms.
- Reverse fade.
- Do not create long navigation delays.

Menu icon morph:

- Approximately 200ms.

Requirements:

- Lock only background scrolling.
- Menu itself remains scrollable when tall.
- Close on selection.
- Close on Escape.
- Restore focus to the menu trigger.
- Maintain expanded accessibility state.
- Prevent focus from escaping a modal-style menu.
- Do not leave hover styling stuck after taps.

---

# 18. RESPONSIVE DESIGN

Follow the original breakpoints.

| Device | Width |
|---|---:|
| Desktop | 1200px and above |
| Tablet | 810px to 1199px |
| Phone | Below 810px |

Test these exact widths:

- 390px.
- 810px.
- 1200px.
- 1440px.

### Desktop

- Preserve 24px gutters.
- Maximum content width approximately 1152px at the reference viewport.
- Maintain the source wide whitespace.
- Keep feature cards and hero composition balanced.
- Maintain the desktop sticky module sequence.

### Tablet

- Preserve the editorial typography.
- Reduce oversized heading dimensions.
- Use two-column layouts where appropriate.
- Adjust module panels so the content remains legible.
- Avoid oversized fixed viewer dimensions.

### Phone

Use 16 to 24px page gutters.

Reduce motion distances:

- 64px becomes 32px.
- 96px becomes 40px.
- 112px and 128px become 48px.
- 160px, 192px and 196px become 56px.

Horizontal illustration offsets may reduce to 50 to 60%.

Character blur:

- 10px becomes 4px.
- Resolve duration approximately 350ms.

Trigger stacked cards independently.

Maximum sibling stagger: 120ms.

Keep native touch scroll.

Do not create horizontal overflow from animated elements.

Hero:

- Stack content and application preview.
- Keep the heading fully visible.
- Do not allow the preview to cover the CTA.
- Keep feature metrics readable.
- Keep the glass status panel inside the viewport.

Studio:

- Stack the file selection and result panels.
- Keep FASTA/FASTQ and structure module tabs accessible.
- Preserve comfortable touch targets.
- The Mol* viewer must resize properly.
- Scientific tables may scroll within their own appropriate container, without making the full page wider than the viewport.

---

# 19. ACCESSIBILITY

All interactive controls must work with a keyboard.

Requirements:

- Visible keyboard focus.
- Proper button and link semantics.
- Accessible tab controls.
- Accessible accordion state.
- Correct focus restoration after mobile menu closure.
- Meaningful file input labels.
- Clear error descriptions.
- Accessible progress announcements.
- Alt text for meaningful visual content.
- Decorative illustrations hidden from assistive technology.
- Screen-reader headline read once.
- Split-character visual text must retain a single accessible text equivalent.

No entrance animation may leave focusable content invisible.

### Reduced motion

Respect `prefers-reduced-motion`.

Disable:

- Smooth-scroll inertia.
- Parallax.
- Pointer tilt.
- Decorative dragging.
- Format marquee.
- Count-up.
- Character blur.
- Ambient liquid loops.

All content must appear immediately in its final position.

Show final numerical values without counting.

Allow necessary state transitions to use opacity or colour over 100 to 150ms.

Do not use travel or bounce.

The timeline may update instantly.

Mol* must remain usable. Its normal user controls must not be disabled simply because decorative motion is reduced.

---

# 20. IMAGE AND GRAPHIC REQUIREMENTS

The source uses carefully composed editorial imagery and recreated interface mockups.

Borbor must use the same care, but not the same subject matter.

Do not reuse Sevora's designer portraits.

Do not use unrelated stock photos of laboratories, scientists or people in coats.

Do not use fabricated journal covers or research institution branding.

Do not use random molecular photographs to fill blank space.

### Preferred visual content

1. Actual Borbor application interface.
2. Actual FASTA and FASTQ analysis components.
3. Actual Mol* structure viewer.
4. Carefully reconstructed vector illustrations.
5. Restrained scientific diagrams.

Where a scientific graphic is illustrative rather than derived from actual analysis, it must not resemble an authentic result report.

### Interface illustrations

Rebuild the source's crisp interface compositions using HTML, CSS and vector graphics.

Do not substitute unrelated stock photos.

The landing page's interface previews should be derived from the actual components used in `/studio`.

This ensures that the public-facing presentation and the working application belong to the same design system.

### Image loading

Reserve dimensions and aspect ratios.

Avoid layout shifts.

Lazy-load below-fold visual material.

Do not let an image loading failure keep the rest of a section hidden.

---

# 21. PERFORMANCE AND RELIABILITY

The interface must not interfere with local scientific processing.

Requirements:

- Dedicated Web Workers handle scientific computation.
- React main thread remains responsive.
- No large unnecessary background animation.
- No permanent will-change on hundreds of cards.
- Enable temporary promotion only while an element animates.
- Throttle pointer updates.
- Avoid rerendering the entire application during pointer movement.
- Pause ambient animations offscreen.
- Pause loops when the browser tab is hidden.
- Reuse observers where possible.
- Clean up listeners and animation frames on unmount.
- Prevent duplicate event registration after route changes.
- Avoid memory leaks from marquee and timeline loops.
- Recalculate scroll measurements when layout changes.
- Do not hide visible content while the motion library initializes.

Above-the-fold content must become visible within 1.5 seconds even if optional images fail.

The interface must remain useful without decorative animations.

---

# 22. ROUTING, NAVIGATION AND STATE

Implement direct loading and refresh support for:

- `/`
- `/studio`

Unknown URLs use the Borbor 404 design.

Landing-page anchors must work correctly.

Browser back must restore expected navigation position.

A page transition must not reset a currently running scientific operation unexpectedly.

Processing jobs should have explicit identifiers.

Changing tabs must not display stale results from another job.

Prevent overlapping operations from corrupting the visible state.

If an active analysis must be terminated, provide a clear cancellation or confirmation process.

Do not create artificial network requests to simulate progress.

Do not add account or subscription states.

---

# 23. SEARCH ENGINE AND PAGE METADATA

Set the landing page title:

**Borbor | Local-first Sequence and Structure Analysis**

Suggested description:

"An open-source scientific workspace for FASTA and FASTQ quality control and PDB and mmCIF protein structure inspection."

Studio title:

**Borbor Studio | Local Scientific Analysis**

Use clear metadata and proper semantic heading structure.

Do not add unsupported scientific claims to metadata.

The website must not depend on an API key to render.

---

# 24. IMPLEMENTATION ORDER

Build the frontend in the following order.

Do not build everything in one untested pass.

### Stage 1: Global design foundation

1. Configure Lora and Instrument Sans.
2. Set the exact colour tokens.
3. Implement the diagonal hatch background.
4. Establish page gutters and max-widths.
5. Build reusable card variants.
6. Build primary, secondary and inverse buttons.
7. Build the shared header.
8. Build the shared footer.
9. Establish typography and spacing.
10. Configure the single motion system.

Acceptance:

The global design system matches the source aesthetic.

### Stage 2: Landing page structure

1. Hero.
2. Format marquee.
3. Three capability cards.
4. Three analysis-module cards.
5. Local-processing section.
6. Three-state analysis section.
7. Six-step workflow timeline.
8. Eight-card scientific measurements section.
9. Scientific interpretation section.
10. Open-source section.
11. FAQ.
12. Footer.

Acceptance:

All sections have the specified composition and responsive structure.

### Stage 3: Studio foundation

1. Create `/studio`.
2. Implement the shared header.
3. Build module tabs.
4. Implement file-selection surfaces.
5. Build empty states.
6. Build processing states.
7. Create result-card components.
8. Build error and cancellation states.
9. Implement the responsive layout.

Acceptance:

The Studio interface works without introducing fake scientific data.

### Stage 4: Sequence QC interface

1. Connect FASTX Worker.
2. Connect Rust Wasm.
3. Implement streaming input.
4. Implement gzip support.
5. Implement progress.
6. Implement cancellation.
7. Display actual FASTA results.
8. Display actual FASTQ results.
9. Implement scientific charts.
10. Implement warnings and error states.

Acceptance:

All displayed measurements come from actual engine output.

### Stage 5: Structural analysis interface

1. Connect structural Worker.
2. Connect Rust Wasm.
3. Implement local PDB loading.
4. Implement local mmCIF loading.
5. Integrate Mol*.
6. Display structural summaries.
7. Implement metadata panels.
8. Implement resource cleanup.
9. Implement mobile viewer behaviour.

Acceptance:

Local structure parsing and 3D visualization work independently.

### Stage 6: Interaction and motion

1. Header transitions.
2. Scroll behaviour.
3. Section reveals.
4. Hero choreography.
5. Button surface transitions.
6. Arrow-window transitions.
7. Module scroll synchronization.
8. Timeline progression.
9. Accordion transitions.
10. Mobile menu.
11. Route transitions.
12. Reduced-motion behaviour.

Acceptance:

No doubled transforms, hidden content, layout jumps or performance regression.

### Stage 7: Validation

Test:

- Every route.
- Every primary button.
- Every navigation link.
- Every file-selection action.
- Drag and drop.
- Both analysis modules.
- All processing states.
- Cancellation.
- Result rendering.
- Mol* controls.
- Responsive layouts.
- Keyboard navigation.
- Reduced motion.
- Network privacy.

Acceptance:

No dead primary actions, fake results, console errors or horizontal overflow.

---

# 25. FINAL ACCEPTANCE REPORT

Before completion, provide a detailed implementation report.

### Visual fidelity

1. Confirm exact colour palette.
2. Confirm correct font families.
3. Confirm diagonal background texture.
4. Confirm card styles.
5. Confirm gradient surfaces.
6. Confirm typography hierarchy.
7. Confirm layout proportions.
8. Confirm responsive breakpoints.
9. Confirm footer composition.

### Motion fidelity

1. Header animation.
2. Hero reveal sequence.
3. Character resolution.
4. Feature metric motion.
5. Marquee behaviour.
6. Section reveal triggers.
7. Analysis module scroll synchronization.
8. Timeline progress.
9. Button surface crossfades.
10. Arrow-window motion.
11. Accordion animation.
12. Mobile menu transitions.
13. Route transitions.
14. Reduced-motion behaviour.

### Scientific frontend integrity

1. No fabricated results.
2. No unsupported metrics.
3. No false completion states.
4. Actual Worker progress.
5. Actual Rust computation results.
6. Local file processing.
7. Correct error handling.
8. Correct resource cleanup.
9. No misleading structural validation claims.

### Viewport testing

Manually inspect:

- 390px.
- 810px.
- 1200px.
- 1440px.

### Final delivery

Provide:

- Complete frontend source.
- Reusable components.
- Design tokens.
- Motion presets.
- Responsive styles.
- Functional landing page.
- Functional Studio page.
- Working local file selection.
- Real analysis result presentation.
- Mol* viewer integration.
- 404 page.
- Accessibility implementation.
- Test results.
- Short motion coverage report.

Explicitly identify any component that could not be implemented.

Do not claim that all animations work without testing each one.

Do not replace the implementation with a description of what was intended.

---

# 26. FINAL DESIGN DIRECTIVE

The Sevora reference must remain the visual authority.

Do not reinterpret its aesthetic into a generic software dashboard.

Do not introduce an unrelated colour system.

Do not replace Lora with a generic geometric sans-serif for headlines.

Do not replace the fine diagonal texture with gradients or noise.

Do not replace the source's restrained motion with gratuitous animation.

Do not make the interface dark simply because the software performs scientific computations.

Do not add arbitrary molecular decorations, invented laboratory imagery, fabricated values, false scientific claims or institutional branding.

Do not create new functionality to occupy empty design space.

The application must look like one coherent product from the landing page to the scientific results screen.

Its beauty should come from composition, typography, restraint, precision and the way its actual interface behaves.

**Borbor must feel like a thoughtfully designed scientific instrument: quiet in appearance, precise in its work, and honest about what its results mean.**

Begin with the global design system, shared components and landing-page structure. Then build the Studio interface around the actual Rust and WebAssembly capabilities.

Preserve the scientific architecture and phase boundaries established in the Borbor technical documentation.

Do not compromise scientific correctness for visual presentation.