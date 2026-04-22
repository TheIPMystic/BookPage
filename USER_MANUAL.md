# User Manual: Parametric PDF Engine

Welcome to the definitive guide for using the Parametric PDF Engine. This tool is designed to bridge the gap between word processing and professional typesetting.

## 1. Content Management
### Content Blocks
Each document is composed of "Blocks". 
- **Tags**: Assign a tag (`h1`, `p`, etc.) to apply global styles.
- **Advanced Overrides**: Click the **Advanced** button on any block to override its Font, Size, or Spacing without changing the rest of the document.
- **Inline Formatting**: You can force styling within a paragraph using Markdown-style syntax:
    - `***Text***` for Bold + Italic
    - `**Text**` for Bold
    - `*Text*` for Italic

## 2. Style Settings
### The Tag Registry
Every tag has its own profile.
- **Primary Font**: The base font for that tag.
- **Bold/Italic Mapping**: To use inline styles, you *must* enable the variant (Bold, Italic, or Bold & Italic) and select the corresponding font file for that style.
- **Shrink Priority**: A value from 1 to 10. Tags with **10** will be the first to shrink when the document is too long. Tags with **1** will remain rigid.

## 3. Layout Engineering
### Fit Priority Strategy
When the algorithm detects an overflow, it needs to know what to "squeeze" first:
- **Space After**: Shrinks the gaps between paragraphs. This preserves the internal rhythm of your text but changes the "chunking" of the document.
- **Line Height (Leading)**: Shrinks the vertical distance between lines. This makes the text denser but keeps the paragraph gaps consistent.
*The engine automatically balances both, but uses your selection as the primary driver.*

### Baseline Snapping
Enable this to ensure the last line of your text aligns exactly with the bottom margin. The engine will make microscopic adjustments to the final block's spacing to bridge the gap.

### Mirror Margins & Gutters
For booklets or books:
- Enabling **Mirror Margins** will alternate the "inner" margin on odd and even pages.
- The **Gutter** value adds extra space to the inner edge to account for physical binding needs.

## 4. Telemetry & Export
### Telemetry Logs
Every time you click render, the engine performs hundreds of "ghost" renders. The **Telemetry Sidebar** shows you:
- **Total Height**: How long the document was at every step of the fitting process.
- **Iteration Count**: How many cycles it took to reach a "FIT" status.
- **Adjustments**: The exact leading multipliers applied to each tag to achieve the result.

### Exporting
- **PDF**: A vector-perfect file with all fonts embedded.
- **PNG**: A high-resolution image, useful for verifying visual alignment and kerning.

## 5. Tips for Perfect Fitment
- **Base Font Sizes**: Start with your desired "ideal" font sizes. The engine only shrinks; it does not grow text unless you have "Vertical Justify" enabled.
- **Decimal Precision**: If you need a font to be exactly 10.3pt to fit a specific envelope or frame, enter it manually in the Size field.
- **Custom Fonts**: Always upload your own TTF files for the best results, as standard OS fonts like "Helvetica" have limited variant support in web-based renderers.
