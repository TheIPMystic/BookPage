import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";

const fontsDir = path.join(process.cwd(), "fonts");

function registerCustomFonts(doc: PDFKit.PDFDocument) {
  if (fs.existsSync(fontsDir)) {
    const files = fs.readdirSync(fontsDir);
    files.forEach(file => {
      if (file.toLowerCase().endsWith(".ttf")) {
        const fontName = path.parse(file).name;
        // Register using the filename (without ext) as the font name
        doc.registerFont(fontName, path.join(fontsDir, file));
      }
    });
  }
}

export interface StyleSettings {
  fontSize: number;
  leading: number; // Multiplier
  spaceAfter: number; // pts
  shrinkPriority: number; // 1-10 (10: most shrinkable, 1: least)
  font: string;
  boldEnabled: boolean;
  boldFont: string;
  italicEnabled: boolean;
  italicFont: string;
  boldItalicEnabled: boolean;
  boldItalicFont: string;
}

export interface ContentBlock {
  tag: string;
  content: string;
  override?: Partial<Omit<StyleSettings, "shrinkPriority">>;
  variant?: "normal" | "bold" | "italic";
}

interface StyledFragment {
  text: string;
  font: string;
}

/**
 * Parses markdown-like syntax for inline styles:
 * ***bold-italic***, **bold**, *italic*
 */
function parseInlineStyles(text: string, style: StyleSettings): StyledFragment[] {
  const fragments: StyledFragment[] = [];
  
  // Regex to match ***, **, *
  // Order matters: match longest first
  const regex = /(\*\*\*.*?\*\*\*|\*\*.*?\*\*|\*.*?\*)/g;
  const parts = text.split(regex);

  parts.forEach(part => {
    if (!part) return;

    if (part.startsWith("***") && part.endsWith("***") && style.boldItalicEnabled) {
      fragments.push({ text: part.slice(3, -3), font: style.boldItalicFont });
    } else if (part.startsWith("**") && part.endsWith("**") && style.boldEnabled) {
      fragments.push({ text: part.slice(2, -2), font: style.boldFont });
    } else if (part.startsWith("*") && part.endsWith("*") && style.italicEnabled) {
      fragments.push({ text: part.slice(1, -1), font: style.italicFont });
    } else {
      fragments.push({ text: part, font: style.font });
    }
  });

  return fragments;
}

export interface TelemetryLog {
  iteration: number;
  totalHeight: number;
  targetHeight: number;
  status: "FIT" | "OVERFLOW";
  adjustments: Record<string, number>;
  blockMetrics?: { id: string; height: number }[];
}

export type FitPriority = "whitespace" | "leading";

interface RenderOptions {
  blocks: ContentBlock[];
  styles: Record<string, StyleSettings>;
  width: number;
  height: number;
  margins: { top: number; bottom: number; left: number; right: number };
  mirrorMargins: boolean;
  gutterValue?: number;
  pageNumber: number;
  verticalJustify: boolean;
  baselineSnapping: boolean;
  fitPriority?: FitPriority;
  info?: PDFKit.DocumentInfo;
}

/**
 * Parametric Layout Engine
 * Handles structured tags, priority-based squeezing, and gutter compensation.
 */
export async function renderParametricPDF(options: RenderOptions): Promise<{ buffer: Buffer; telemetry: TelemetryLog[] }> {
  const { 
    blocks, styles, width, height, margins, mirrorMargins, 
    gutterValue = 12, pageNumber, verticalJustify, 
    baselineSnapping, fitPriority = "leading"
  } = options;

  // Gutter Compensation (Mirror Margins)
  const isOdd = pageNumber % 2 !== 0;
  const appliedMargins = { ...margins };
  if (mirrorMargins) {
    if (isOdd) {
      appliedMargins.left += gutterValue;
    } else {
      appliedMargins.right += gutterValue;
    }
  }

  const safeZoneWidth = width - appliedMargins.left - appliedMargins.right;
  const safeZoneHeight = height - appliedMargins.top - appliedMargins.bottom;

  // Local copies of styles for iteration
  let activeStyles: Record<string, StyleSettings> = JSON.parse(JSON.stringify(styles));
  const telemetry: TelemetryLog[] = [];
  const delta = 0.005; // Spacing adjustment step
  let totalHeight = 0;
  let iterations = 0;
  const maxIterations = 500;

  // Ghost Canvas for measurements
  const measurementDoc = new PDFDocument({ size: [width, height] });
  registerCustomFonts(measurementDoc);

  /**
   * Helper to get effective style for a block (tag + override)
   */
  const getBlockStyle = (block: ContentBlock, targetStyles: Record<string, StyleSettings>): StyleSettings => {
    const baseStyle = targetStyles[block.tag] || targetStyles["p"];
    const effective = block.override ? { ...baseStyle, ...block.override } : { ...baseStyle };
    
    // Apply variants
    if (block.variant === "bold" && effective.boldEnabled) {
        effective.font = effective.boldFont;
    } else if (block.variant === "italic" && effective.italicEnabled) {
        effective.font = effective.italicFont;
    }
    
    return effective;
  };

  /**
   * Calculates total height of the document based on current styles.
   */
  const calculateTotalHeight = (targetStyles: Record<string, StyleSettings>) => {
    let h = 0;
    blocks.forEach((block, index) => {
      const style = getBlockStyle(block, targetStyles);
      const fragments = parseInlineStyles(block.content, style);
      
      // For precision height calculation with mixed fonts, we dry-run the block rendering
      // heightOfString is only accurate for single-font blocks.
      // We'll use a temporary Y increment approach within a single measurement session if possible,
      // or assume the primary font's metrics for the overall block height (common practice if sizes match).
      // Let's use the primary font for heightOfString but ensure we use the lineGap.
      const fontToUse = style.font.endsWith(".ttf") ? path.parse(style.font).name : style.font;
      measurementDoc.font(fontToUse).fontSize(style.fontSize);
      
      const blockHeight = measurementDoc.heightOfString(block.content, {
        width: safeZoneWidth,
        lineGap: (style.leading - 1) * style.fontSize
      });
      
      h += blockHeight;
      if (index < blocks.length - 1) {
        h += style.spaceAfter;
      }
    });
    return h;
  };

  // Iteration Loop: Priority-Based Squeezing
  while (iterations < maxIterations) {
    totalHeight = calculateTotalHeight(activeStyles);
    
    const currentStatus = totalHeight <= safeZoneHeight ? "FIT" : "OVERFLOW";
    
    const adjustments: Record<string, number> = {};
    Object.keys(activeStyles).forEach(tag => {
      adjustments[tag] = activeStyles[tag].leading;
    });

    const blockMetrics = blocks.map((b, i) => {
        const s = getBlockStyle(b, activeStyles);
        const f = s.font.endsWith(".ttf") ? path.parse(s.font).name : s.font;
        measurementDoc.font(f).fontSize(s.fontSize);
        const h = measurementDoc.heightOfString(b.content, {
            width: safeZoneWidth,
            lineGap: (s.leading - 1) * s.fontSize
        });
        return { id: (b as any).id || `b-${i}`, height: h };
    });

    telemetry.push({
      iteration: iterations,
      totalHeight,
      targetHeight: safeZoneHeight,
      status: currentStatus as any,
      adjustments,
      blockMetrics
    });

    if (totalHeight <= safeZoneHeight) break;

    // Apply reduction based on priority
    Object.keys(activeStyles).forEach(tag => {
      const style = activeStyles[tag];
      const priorityFactor = style.shrinkPriority / 10;
      
      let leadingDecrease = delta * priorityFactor;
      let spacingDecrease = delta * 5 * priorityFactor;

      // Adjust weighting based on FitPriority
      if (fitPriority === "whitespace") {
          // Accelerate spacing reduction, decelerate leading reduction
          spacingDecrease *= 2;
          leadingDecrease *= 0.5;
      } else if (fitPriority === "leading") {
          // Accelerate leading reduction, decelerate spacing reduction
          leadingDecrease *= 2;
          spacingDecrease *= 0.5;
      }

      // Apply Leading reduction
      if (style.leading > 0.8) {
        style.leading = Math.max(0.8, style.leading - leadingDecrease);
      }
      
      // Apply spaceAfter reduction
      if (style.spaceAfter > 0) {
        style.spaceAfter = Math.max(0, style.spaceAfter - spacingDecrease);
      }
    });

    iterations++;
  }

  // Realize final PDF
  return new Promise((resolve, reject) => {
    // PDF/A Best Effort: Ensure information dict is set
    const info = options.info || ({
        Title: "Precision PDF Export",
        Author: "Parametric PDF Engine",
        Creator: "PDFKit",
        Producer: "Parametric Layout Engine"
    } as PDFKit.DocumentInfo);

    const doc = new PDFDocument({ 
        size: [width, height], 
        autoFirstPage: false,
        info
    });
    
    registerCustomFonts(doc);
    const buffers: Buffer[] = [];
    doc.on("data", (chunk) => buffers.push(chunk));
    doc.on("end", () => resolve({ buffer: Buffer.concat(buffers), telemetry }));
    doc.on("error", reject);

    doc.addPage();

    let currentY = appliedMargins.top;
    
    // Vertical Justification & Baseline Snapping
    let extraSpacing = 0;
    if (verticalJustify && totalHeight < safeZoneHeight && blocks.length > 1) {
      extraSpacing = (safeZoneHeight - totalHeight) / (blocks.length - 1);
    }

    // Baseline Snapping (Last line leading adjustment)
    // We only apply this if it's the last block and it's enabling exact snapping.
    
    blocks.forEach((block, index) => {
      const isLast = index === blocks.length - 1;
      const style = getBlockStyle(block, activeStyles);
      let lineGapValue = (style.leading - 1) * style.fontSize;
      
      const fragments = parseInlineStyles(block.content, style);
      const baseFont = style.font.endsWith(".ttf") ? path.parse(style.font).name : style.font;

      // Calculate block height BEFORE drawing
      const blockHeight = doc.font(baseFont).fontSize(style.fontSize).heightOfString(block.content, {
        width: safeZoneWidth,
        lineGap: lineGapValue
      });

      // Baseline Snapping (Experimental)
      if (isLast && baselineSnapping && currentY + blockHeight < height - appliedMargins.bottom) {
          // ... (existing snapping logic placeholder)
      }

      // Draw fragments with font swapping
      doc.fontSize(style.fontSize).fillColor("#000000");
      
      fragments.forEach((fragment, fIdx) => {
          const fontName = fragment.font.endsWith(".ttf") ? path.parse(fragment.font).name : fragment.font;
          const isFinalFragment = fIdx === fragments.length - 1;
          
          doc.font(fontName)
             .text(fragment.text, appliedMargins.left, currentY, {
               width: safeZoneWidth,
               lineGap: lineGapValue,
               align: "justify",
               continued: !isFinalFragment
             });
      });

      currentY += blockHeight + style.spaceAfter + extraSpacing;
    });

    doc.end();
  });
}
