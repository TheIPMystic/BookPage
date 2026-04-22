# Requirements: Parametric PDF Engine

The Parametric PDF Engine is a high-precision typesetting service designed for professional document creation where pixel-perfect fitment and typographic control are paramount.

## Technical Environment
- **Runtime**: Node.js (v18+)
- **Frontend**: React 19, Vite 6, Tailwind CSS 4
- **Backend**: Express 4
- **PDF Core**: PDFKit (for vector-perfect generation)
- **Visual Diffing**: PDF.js (for high-res PNG previews)
- **Animation**: Motion (for UI transitions)

## Core Capabilities
- **Tag-Aware Rendering**: Supports structured content nodes (`h1`, `h2`, `h3`, `p`, `blockquote`).
- **Parametric Squeezing**: A delta-incremental algorithm that fits content into a "Safe Zone" by adjusting leading and spacing.
- **Decimal Precision**: All typographic values (font size, leading, padding) support `0.01pt` precision.
- **Mixed Inline Formatting**: Markdown-style support for `***bold-italic***`, `**bold**`, and `*italic*`.
- **Mirror Margins & Gutters**: Advanced layout for book printing with inner/outer gutter compensation.
- **PDF/A Best-Effort**: Native font embedding and metadata injection for archival stability.

## Data Schema Requirements
### Content Block (`ContentBlock`)
```typescript
{
  id: string;
  tag: "h1" | "h2" | "h3" | "p" | "blockquote";
  content: string;
  advanced?: boolean;
  variant?: "normal" | "bold" | "italic";
  override?: Partial<StyleSettings>; // Optional block-level overrides
}
```

### Style Registry (`StyleSettings`)
```typescript
{
  fontSize: number;      // pt (decimal)
  leading: number;       // multiplier (decimal)
  spaceAfter: number;    // pt (decimal)
  shrinkPriority: number; // 1-10
  font: string;          // Registered font name or TTF path
  boldEnabled: boolean;
  boldFont: string;
  italicEnabled: boolean;
  italicFont: string;
  boldItalicEnabled: boolean;
  boldItalicFont: string;
}
```

## System Constraints
- **Safe Zone**: The renderer strictly enforces boundaries; content will shrink until it fits or reaches hard limits (0.8x leading).
- **Fonts**: Only TrueType (.ttf) fonts support full metric measurement and embedding in this engine.
- **Memory**: The Ghost Canvas simulation runs in-memory for zero-latency fitting cycles.
