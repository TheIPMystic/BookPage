# Parametric PDF Engine v2.0

> **Precision Typesetting for the Digital Era**

The Parametric PDF Engine is a specialized tool for designers and publishers who need deterministic control over document layout. Unlike standard PDF generators, this engine uses a "Ghost Canvas" simulation to iteratively squeeze typography until it fits perfectly within your target margins.

## Key Features
- 📐 **Pixel-Perfect Scaling**: Support for decimal font sizes (e.g., 11.38pt).
- ⚖️ **Fit Priority**: Choose whether to squeeze paragraph spacing or line height first.
- ✒️ **Mixed Styling**: Inline bold, italic, and bold-italic support via markdown syntax.
- 🌍 **Global Profiles**: Instant switching between Formal, Casual, and Minimalist themes.
- 🖼️ **Dual Output**: Export as vector PDF (PDF/A compliant) or high-res PNG.

## Quick Start
1. **Define Content**: Add blocks under the "Content" tab.
2. **Apply Styles**: Use a "Global Profile" or customize individual tags (h1, p, etc.).
3. **Upload Fonts**: Add your own .ttf files for custom branding.
4. **Layout**: Set your page size (in, cm, or pt) and toggle "Baseline Snapping".
5. **Render**: Click "Export PDF" to run the squeezing algorithm and download the result.

## Usage: Inline Formatting
The engine parses markdown-like syntax for mixed-style paragraphs:
- `***Text***` → Bold+Italic (Requires variant font selection)
- `**Text**` → Bold
- `*Text*` → Italic

## Configuration Import/Export
You can save your exact typesetting setup by clicking the **Export JSON** icon in the sidebar. This captures all tag settings, layout geometry, and content blocks in a single `sample_config.json` that can be re-imported later.

## Developer Integration
The backend exposes a single endpoint:
`POST /api/render-pdf`

Payload Structure:
```json
{
  "config": {
    "blocks": [...],
    "styles": {...},
    "width": 595,
    "height": 842,
    "fitPriority": "leading"
  }
}
```
