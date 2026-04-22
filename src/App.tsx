import React, { useState, useEffect } from "react";
import { 
  FileText, Download, Layout, Type, Settings2, RefreshCcw, 
  Plus, Trash2, Save, FolderOpen, AlertTriangle, CheckCircle2,
  ChevronRight, AlignJustify, Ghost
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface Margins {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

interface StyleSettings {
  fontSize: number;
  leading: number;
  spaceAfter: number;
  shrinkPriority: number;
  font: string;
  boldEnabled: boolean;
  boldFont: string;
  italicEnabled: boolean;
  italicFont: string;
  boldItalicEnabled: boolean;
  boldItalicFont: string;
}

interface ContentBlock {
  id: string;
  tag: string;
  content: string;
  advanced?: boolean;
  variant?: "normal" | "bold" | "italic";
  override?: Partial<Omit<StyleSettings, "shrinkPriority" | "boldEnabled" | "boldFont" | "italicEnabled" | "italicFont" | "boldItalicEnabled" | "boldItalicFont">>;
}

interface TelemetryLog {
  iteration: number;
  totalHeight: number;
  targetHeight: number;
  status: "FIT" | "OVERFLOW";
  adjustments: Record<string, number>;
}

const DEFAULT_STYLES: Record<string, StyleSettings> = {
  h1: { fontSize: 24, leading: 1.2, spaceAfter: 20, shrinkPriority: 1, font: "Helvetica-Bold", boldEnabled: false, boldFont: "Helvetica-Bold", italicEnabled: false, italicFont: "Helvetica-Oblique", boldItalicEnabled: false, boldItalicFont: "Helvetica-BoldOblique" },
  h2: { fontSize: 18, leading: 1.2, spaceAfter: 15, shrinkPriority: 2, font: "Helvetica-Bold", boldEnabled: false, boldFont: "Helvetica-Bold", italicEnabled: false, italicFont: "Helvetica-Oblique", boldItalicEnabled: false, boldItalicFont: "Helvetica-BoldOblique" },
  h3: { fontSize: 14, leading: 1.2, spaceAfter: 10, shrinkPriority: 3, font: "Helvetica-Bold", boldEnabled: false, boldFont: "Helvetica-Bold", italicEnabled: false, italicFont: "Helvetica-Oblique", boldItalicEnabled: false, boldItalicFont: "Helvetica-BoldOblique" },
  p: { fontSize: 11, leading: 1.4, spaceAfter: 8, shrinkPriority: 8, font: "Helvetica", boldEnabled: false, boldFont: "Helvetica-Bold", italicEnabled: false, italicFont: "Helvetica-Oblique", boldItalicEnabled: false, boldItalicFont: "Helvetica-BoldOblique" },
  blockquote: { fontSize: 10, leading: 1.5, spaceAfter: 12, shrinkPriority: 5, font: "Helvetica-Oblique", boldEnabled: false, boldFont: "Helvetica-Bold", italicEnabled: false, italicFont: "Helvetica-Oblique", boldItalicEnabled: false, boldItalicFont: "Helvetica-BoldOblique" },
};

import * as pdfjsLib from 'pdfjs-dist';

// Use standard fonts + custom ones
const FONTS_STRICT = ["Helvetica", "Helvetica-Bold", "Helvetica-Oblique", "Times-Roman", "Times-Bold", "Courier", "Courier-Bold"];

// Global Style Profiles
const GLOBAL_PROFILES: Record<string, Record<string, StyleSettings>> = {
  Formal: {
    h1: { fontSize: 24, leading: 1.1, spaceAfter: 24, shrinkPriority: 1, font: "Times-Bold", boldEnabled: false, boldFont: "Times-Bold", italicEnabled: false, italicFont: "Times-Oblique", boldItalicEnabled: false, boldItalicFont: "Times-BoldItalic" },
    h2: { fontSize: 18, leading: 1.1, spaceAfter: 18, shrinkPriority: 2, font: "Times-Bold", boldEnabled: false, boldFont: "Times-Bold", italicEnabled: false, italicFont: "Times-Oblique", boldItalicEnabled: false, boldItalicFont: "Times-BoldItalic" },
    h3: { fontSize: 14, leading: 1.1, spaceAfter: 14, shrinkPriority: 3, font: "Times-Bold", boldEnabled: false, boldFont: "Times-Bold", italicEnabled: false, italicFont: "Times-Oblique", boldItalicEnabled: false, boldItalicFont: "Times-BoldItalic" },
    p: { fontSize: 11, leading: 1.3, spaceAfter: 10, shrinkPriority: 8, font: "Times-Roman", boldEnabled: false, boldFont: "Times-Bold", italicEnabled: false, italicFont: "Times-Oblique", boldItalicEnabled: false, boldItalicFont: "Times-BoldItalic" },
    blockquote: { fontSize: 11, leading: 1.3, spaceAfter: 12, shrinkPriority: 5, font: "Times-Oblique", boldEnabled: false, boldFont: "Times-Bold", italicEnabled: false, italicFont: "Times-Oblique", boldItalicEnabled: false, boldItalicFont: "Times-BoldItalic" },
  },
  Casual: {
    h1: { fontSize: 28, leading: 1.25, spaceAfter: 16, shrinkPriority: 1, font: "Helvetica-Bold", boldEnabled: false, boldFont: "Helvetica-Bold", italicEnabled: false, italicFont: "Helvetica-Oblique", boldItalicEnabled: false, boldItalicFont: "Helvetica-BoldOblique" },
    h2: { fontSize: 20, leading: 1.25, spaceAfter: 12, shrinkPriority: 2, font: "Helvetica-Bold", boldEnabled: false, boldFont: "Helvetica-Bold", italicEnabled: false, italicFont: "Helvetica-Oblique", boldItalicEnabled: false, boldItalicFont: "Helvetica-BoldOblique" },
    h3: { fontSize: 16, leading: 1.25, spaceAfter: 8, shrinkPriority: 3, font: "Helvetica-Bold", boldEnabled: false, boldFont: "Helvetica-Bold", italicEnabled: false, italicFont: "Helvetica-Oblique", boldItalicEnabled: false, boldItalicFont: "Helvetica-BoldOblique" },
    p: { fontSize: 12, leading: 1.5, spaceAfter: 12, shrinkPriority: 8, font: "Helvetica", boldEnabled: false, boldFont: "Helvetica-Bold", italicEnabled: false, italicFont: "Helvetica-Oblique", boldItalicEnabled: false, boldItalicFont: "Helvetica-BoldOblique" },
    blockquote: { fontSize: 12, leading: 1.5, spaceAfter: 12, shrinkPriority: 5, font: "Helvetica-Oblique", boldEnabled: false, boldFont: "Helvetica-Bold", italicEnabled: false, italicFont: "Helvetica-Oblique", boldItalicEnabled: false, boldItalicFont: "Helvetica-BoldOblique" },
  },
  Minimalist: {
    h1: { fontSize: 18, leading: 1.0, spaceAfter: 32, shrinkPriority: 1, font: "Helvetica-Bold", boldEnabled: false, boldFont: "Helvetica-Bold", italicEnabled: false, italicFont: "Helvetica-Oblique", boldItalicEnabled: false, boldItalicFont: "Helvetica-BoldOblique" },
    h2: { fontSize: 14, leading: 1.0, spaceAfter: 24, shrinkPriority: 2, font: "Helvetica-Bold", boldEnabled: false, boldFont: "Helvetica-Bold", italicEnabled: false, italicFont: "Helvetica-Oblique", boldItalicEnabled: false, boldItalicFont: "Helvetica-BoldOblique" },
    h3: { fontSize: 12, leading: 1.0, spaceAfter: 16, shrinkPriority: 3, font: "Helvetica-Bold", boldEnabled: false, boldFont: "Helvetica-Bold", italicEnabled: false, italicFont: "Helvetica-Oblique", boldItalicEnabled: false, boldItalicFont: "Helvetica-BoldOblique" },
    p: { fontSize: 10, leading: 1.2, spaceAfter: 8, shrinkPriority: 8, font: "Helvetica", boldEnabled: false, boldFont: "Helvetica-Bold", italicEnabled: false, italicFont: "Helvetica-Oblique", boldItalicEnabled: false, boldItalicFont: "Helvetica-BoldOblique" },
    blockquote: { fontSize: 10, leading: 1.2, spaceAfter: 12, shrinkPriority: 5, font: "Helvetica-Oblique", boldEnabled: false, boldFont: "Helvetica-Bold", italicEnabled: false, italicFont: "Helvetica-Oblique", boldItalicEnabled: false, boldItalicFont: "Helvetica-BoldOblique" },
  }
};

type Unit = "pt" | "in" | "cm";
const UNIT_FACTORS = {
  pt: 1,
  in: 72,
  cm: 28.3465
};

export default function App() {
  const [blocks, setBlocks] = useState<ContentBlock[]>([
    { id: "1", tag: "h1", content: "The Parametric Layout Engine" },
    { id: "2", tag: "p", content: "The architecture of high-precision document rendering requires an absolute rejection of relative spacing in favor of deterministic coordinate placement. By implementing the delta-incremental leading reduction algorithm, we ensure that every glyph is situated within the exact mathematical boundaries of the page safe-zone." },
    { id: "3", tag: "blockquote", content: "Professional typesetting is the art of invisible precision. When a book is perfectly fit, the reader never notices the math." },
    { id: "4", tag: "p", content: "Standard PDF libraries often fail to account for the specific descent of glyphs in a variable-leading environment. Our implementation uses a non-rendering Ghost Canvas to iteratively calculate vertical overflows. Once the text block height drops below the available frame height, the system commits the draw call to the final output stream." },
  ]);

  const [styles, setStyles] = useState<Record<string, StyleSettings>>(DEFAULT_STYLES);
  const [width, setWidth] = useState(595);
  const [height, setHeight] = useState(842);
  const [margins, setMargins] = useState<Margins>({ top: 72, bottom: 72, left: 54, right: 54 });
  const [mirrorMargins, setMirrorMargins] = useState(true);
  const [gutterValue, setGutterValue] = useState(12);
  const [verticalJustify, setVerticalJustify] = useState(true);
  const [baselineSnapping, setBaselineSnapping] = useState(true);
  const [fitPriority, setFitPriority] = useState<"whitespace" | "leading">("leading");
  const [pageNumber, setPageNumber] = useState(1);
  
  const [telemetry, setTelemetry] = useState<TelemetryLog[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<"content" | "styles" | "layout">("content");

  const [customFonts, setCustomFonts] = useState<string[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<Unit>("pt");
  const [baseFontSize, setBaseFontSize] = useState(11);

  // Load fonts from server
  const fetchFonts = async () => {
    try {
      const resp = await fetch("/api/fonts");
      const data = await resp.json();
      setCustomFonts(data.fonts || []);
    } catch (e) {
      console.error("Failed to fetch fonts", e);
    }
  };

  useEffect(() => {
    fetchFonts();
    const saved = localStorage.getItem("px_perfect_styles");
    if (saved) {
      try {
        setStyles(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load presets", e);
      }
    }
  }, []);

  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("font", file);

    try {
      const resp = await fetch("/api/upload-font", {
        method: "POST",
        body: formData
      });
      if (resp.ok) {
        alert("Font uploaded!");
        fetchFonts();
      } else {
        alert("Upload failed");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const resetFontSizes = () => {
    const newStyles = { ...styles };
    Object.keys(newStyles).forEach(tag => {
      // Simple scaling based on tag
      const scale = tag === "h1" ? 2 : tag === "h2" ? 1.5 : tag === "h3" ? 1.2 : 1;
      newStyles[tag].fontSize = baseFontSize * scale;
    });
    setStyles(newStyles);
  };

  const unitConvert = (val: number, to: Unit) => {
    const pts = val;
    return Number((pts / UNIT_FACTORS[to]).toFixed(2));
  };

  const unitFrom = (val: number, from: Unit) => {
    return val * UNIT_FACTORS[from];
  };

  const allAvailableFonts = [...FONTS_STRICT, ...customFonts];

  const saveStyles = () => {
    localStorage.setItem("px_perfect_styles", JSON.stringify(styles));
    alert("Style Profile Saved!");
  };

  const applyProfile = (name: string) => {
    if (GLOBAL_PROFILES[name]) {
      setStyles(JSON.parse(JSON.stringify(GLOBAL_PROFILES[name])));
    }
  };

  const exportConfig = () => {
    const config = { blocks, styles, width, height, margins, mirrorMargins, gutterValue, verticalJustify, baselineSnapping, fitPriority };
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pdf-config-${Date.now()}.json`;
    a.click();
  };

  const importConfig = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const config = JSON.parse(event.target?.result as string);
        if (config.blocks) setBlocks(config.blocks);
        if (config.styles) setStyles(config.styles);
        if (config.width) setWidth(config.width);
        if (config.height) setHeight(config.height);
        if (config.margins) setMargins(config.margins);
        if (config.fitPriority) setFitPriority(config.fitPriority);
        // ... and other props as needed
      } catch (err) {
        alert("Invalid JSON config");
      }
    };
    reader.readAsText(file);
  };

  const handleGenerate = async (format: "pdf" | "png" = "pdf") => {
    setIsGenerating(true);
    setTelemetry([]);
    try {
      const response = await fetch("/api/render-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          blocks: blocks.map(b => ({ 
            tag: b.tag, 
            content: b.content, 
            override: b.advanced ? b.override : undefined,
            variant: b.variant 
          })),
          styles,
          width, height, margins,
          mirrorMargins, gutterValue, pageNumber, verticalJustify, baselineSnapping, fitPriority
        }),
      });

      if (!response.ok) throw new Error("Server Error");

      const data = await response.json();
      setTelemetry(data.telemetry);

      if (format === "pdf") {
        const linkSource = `data:application/pdf;base64,${data.pdfBase64}`;
        const downloadLink = document.createElement("a");
        downloadLink.href = linkSource;
        downloadLink.download = `parameteric-render-p${pageNumber}.pdf`;
        downloadLink.click();
      } else {
        // PNG Export logic
        const binaryString = window.atob(data.pdfBase64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
        
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
        const loadingTask = pdfjsLib.getDocument({ data: bytes });
        const pdf = await loadingTask.promise;
        const page = await pdf.getPage(1);
        const scale = 2; // High-res
        const viewport = page.getViewport({ scale });
        
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        if (context) {
          const renderContext = {
            canvasContext: context,
            viewport: viewport,
          };
          // Cast to any to bypass version-specific type mismatch in pdfjs-dist
          await page.render(renderContext as any).promise;
          const imgData = canvas.toDataURL("image/png");
          const a = document.createElement('a');
          a.href = imgData;
          a.download = `parameteric-render-p${pageNumber}.png`;
          a.click();
        }
      }
    } catch (error) {
      console.error(error);
      alert("Render failed. Check logs.");
    } finally {
      setIsGenerating(false);
    }
  };

  const addBlock = (tag: string) => {
    setBlocks([...blocks, { id: Math.random().toString(36), tag, content: "" }]);
  };

  const updateBlock = (id: string, content: string) => {
    setBlocks(blocks.map(b => b.id === id ? { ...b, content } : b));
  };

  const deleteBlock = (id: string) => {
    setBlocks(blocks.filter(b => b.id !== id));
  };

  const updateStyle = (tag: string, field: keyof StyleSettings, value: any) => {
    setStyles({
      ...styles,
      [tag]: { ...styles[tag], [field]: value }
    });
  };

  const lastTelemetry = telemetry[telemetry.length - 1];
  const isOverCompressed = lastTelemetry && Object.values(lastTelemetry.adjustments).some((v: any) => v < 1.0);

  return (
    <div className="flex h-screen bg-[#0A0A0B] text-slate-300 font-sans overflow-hidden">
      {/* Sidebar: Config */}
      <aside className="w-80 border-r border-slate-800 flex flex-col bg-[#0D0D0F] shrink-0">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h1 className="text-xs font-bold tracking-widest text-blue-500 uppercase">Parametric Engine</h1>
            <p className="text-[9px] text-slate-500 mt-0.5 uppercase tracking-tighter">Tag-Aware Renderer v2.0</p>
          </div>
            <div className="flex gap-2">
              <button 
                onClick={exportConfig} 
                title="Export JSON Config" 
                className="p-1.5 rounded hover:bg-slate-800 transition-colors text-slate-500 hover:text-white"
              >
                <Download size={14} />
              </button>
              <label className="p-1.5 rounded hover:bg-slate-800 transition-colors text-slate-500 hover:text-white cursor-pointer">
                <FolderOpen size={14} />
                <input type="file" accept=".json" onChange={importConfig} className="hidden" />
              </label>
              <button onClick={saveStyles} title="Save Local Cache" className="p-1.5 rounded hover:bg-slate-800 transition-colors text-slate-500 hover:text-white">
                <Save size={14} />
              </button>
            </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 bg-black/20">
          {(["content", "styles", "layout"] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest transition-all ${
                activeTab === tab ? "text-blue-500 border-b-2 border-blue-500 bg-blue-500/5" : "text-slate-500 hover:text-slate-300"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
          <AnimatePresence mode="wait">
            {activeTab === "content" && (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-4">
                <div className="flex flex-col gap-3">
                  {blocks.map((block) => (
                    <div key={block.id} className="group bg-slate-900/50 border border-slate-800 rounded-lg overflow-hidden transition-all focus-within:border-blue-500/50">
                      <div className="px-3 py-1.5 bg-black/40 border-b border-slate-800 flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-mono text-blue-500 font-bold uppercase">{block.tag}</span>
                          <div className="flex gap-1">
                             {["normal", "bold", "italic"].map(v => (
                               <button 
                                 key={v}
                                 onClick={() => setBlocks(blocks.map(b => b.id === block.id ? { ...b, variant: v as any } : b))}
                                 className={`text-[8px] uppercase px-1 rounded ${block.variant === v || (!block.variant && v === "normal") ? "bg-blue-500 text-white" : "text-slate-600 hover:text-slate-400"}`}
                               >
                                 {v[0]}
                               </button>
                             ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => setBlocks(blocks.map(b => b.id === block.id ? { ...b, advanced: !b.advanced } : b))}
                            className={`text-[8px] uppercase font-bold tracking-tighter px-1.5 py-0.5 rounded border ${block.advanced ? "bg-blue-500/10 border-blue-500 text-blue-400" : "border-slate-800 text-slate-600"}`}
                          >
                            Advanced
                          </button>
                          <button onClick={() => deleteBlock(block.id)} className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-all">
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                      <textarea
                        value={block.content}
                        onChange={(e) => updateBlock(block.id, e.target.value)}
                        className="w-full p-3 bg-transparent text-xs text-slate-300 focus:outline-none min-h-[60px] resize-none font-serif leading-relaxed"
                        placeholder="Content segment..."
                      />
                      {block.advanced && (
                        <div className="p-3 bg-black/40 border-t border-slate-800 space-y-3">
                           <div className="grid grid-cols-2 gap-3">
                             <div className="space-y-1">
                               <span className="text-[8px] uppercase text-slate-600 font-bold">Font</span>
                               <select 
                                 value={block.override?.font || styles[block.tag]?.font}
                                 onChange={(e) => setBlocks(blocks.map(b => b.id === block.id ? { ...b, override: { ...b.override, font: e.target.value } } : b))}
                                 className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-[10px] font-mono outline-none"
                               >
                                 {allAvailableFonts.map(f => <option key={f} value={f}>{f}</option>)}
                               </select>
                             </div>
                             <div className="space-y-1">
                               <span className="text-[8px] uppercase text-slate-600 font-bold">Size (pt)</span>
                               <input 
                                 type="number"
                                 step="0.01"
                                 value={block.override?.fontSize || styles[block.tag]?.fontSize}
                                 onChange={(e) => setBlocks(blocks.map(b => b.id === block.id ? { ...b, override: { ...b.override, fontSize: Number(e.target.value) } } : b))}
                                 className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-[10px] font-mono outline-none"
                               />
                             </div>
                           </div>
                           <div className="grid grid-cols-2 gap-3">
                             <div className="space-y-1">
                               <span className="text-[8px] uppercase text-slate-600 font-bold">Leading</span>
                               <input 
                                 type="number"
                                 step="0.01"
                                 value={block.override?.leading || styles[block.tag]?.leading}
                                 onChange={(e) => setBlocks(blocks.map(b => b.id === block.id ? { ...b, override: { ...b.override, leading: Number(e.target.value) } } : b))}
                                 className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-[10px] font-mono outline-none"
                               />
                             </div>
                             <div className="space-y-1">
                               <span className="text-[8px] uppercase text-slate-600 font-bold">Space After</span>
                               <input 
                                 type="number"
                                 step="0.01"
                                 value={block.override?.spaceAfter || styles[block.tag]?.spaceAfter}
                                 onChange={(e) => setBlocks(blocks.map(b => b.id === block.id ? { ...b, override: { ...b.override, spaceAfter: Number(e.target.value) } } : b))}
                                 className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-[10px] font-mono outline-none"
                               />
                             </div>
                           </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2">
                  {["h1", "h2", "h3", "p", "blockquote"].map(tag => (
                    <button key={tag} onClick={() => addBlock(tag)} className="py-2 bg-slate-900 border border-slate-800 rounded text-[9px] font-bold uppercase text-slate-500 hover:bg-slate-800 hover:text-blue-400 transition-all">
                      + {tag}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === "styles" && (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-lg space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-blue-400">Global Profiles</span>
                  </div>
                  <div className="flex gap-2">
                    {Object.keys(GLOBAL_PROFILES).map(p => (
                      <button 
                        key={p} 
                        onClick={() => applyProfile(p)}
                        className="flex-1 py-1.5 bg-slate-800 rounded text-[9px] font-bold uppercase hover:bg-blue-600 transition-colors"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                  
                  <div className="flex justify-between items-center border-t border-blue-500/20 pt-4">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-blue-400">Typography Suite</span>
                    <button onClick={resetFontSizes} className="p-1.5 bg-blue-600 rounded text-[9px] font-bold uppercase transition-colors hover:bg-blue-500">Reset Sizes</button>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 space-y-1">
                      <span className="text-[8px] uppercase text-slate-500 font-bold">Base P-Size</span>
                      <input type="number" value={baseFontSize} onChange={(e) => setBaseFontSize(Number(e.target.value))} className="w-full bg-black/40 border border-slate-800 rounded p-1.5 text-xs font-mono outline-none" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <span className="text-[8px] uppercase text-slate-500 font-bold">Upload Font (.ttf)</span>
                      <label className="block w-full cursor-pointer bg-slate-800 border border-slate-700 rounded p-1.5 text-center text-[10px] hover:bg-slate-700 transition-colors">
                        Choose File
                        <input type="file" accept=".ttf" onChange={handleFontUpload} className="hidden" />
                      </label>
                    </div>
                  </div>
                </div>

                {Object.keys(styles).map(tag => (
                  <div key={tag} className="space-y-3 bg-black/20 p-4 rounded-lg border border-slate-800/50">
                    <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-4">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-blue-500">{tag} Settings</span>
                      <Settings2 size={12} className="text-slate-600" />
                    </div>
                    
                    <div className="grid gap-4">
                      <div className="space-y-2">
                        <div className="flex justify-between text-[9px] uppercase font-bold text-slate-500">
                          <span>Primary Font</span>
                        </div>
                        <select
                          value={styles[tag].font}
                          onChange={(e) => updateStyle(tag, "font", e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-[11px] font-mono text-slate-300 outline-none"
                        >
                          {allAvailableFonts.map(f => <option key={f} value={f}>{f}</option>)}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] uppercase font-bold text-slate-500 underline decoration-blue-500/30">Bold Style</span>
                            <input type="checkbox" checked={styles[tag].boldEnabled} onChange={(e) => updateStyle(tag, "boldEnabled", e.target.checked)} className="h-3 w-3 accent-blue-500" />
                          </div>
                          <select
                            disabled={!styles[tag].boldEnabled}
                            value={styles[tag].boldFont}
                            onChange={(e) => updateStyle(tag, "boldFont", e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-[10px] font-mono text-slate-400 outline-none disabled:opacity-30"
                          >
                            {allAvailableFonts.map(f => <option key={f} value={f}>{f}</option>)}
                          </select>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] uppercase font-bold text-slate-500 underline decoration-blue-500/30">Italic Style</span>
                            <input type="checkbox" checked={styles[tag].italicEnabled} onChange={(e) => updateStyle(tag, "italicEnabled", e.target.checked)} className="h-3 w-3 accent-blue-500" />
                          </div>
                          <select
                            disabled={!styles[tag].italicEnabled}
                            value={styles[tag].italicFont}
                            onChange={(e) => updateStyle(tag, "italicFont", e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-[10px] font-mono text-slate-400 outline-none disabled:opacity-30"
                          >
                            {allAvailableFonts.map(f => <option key={f} value={f}>{f}</option>)}
                          </select>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] uppercase font-bold text-slate-500 underline decoration-blue-500/30">Bold-Italic Style (Inline)</span>
                          <input type="checkbox" checked={styles[tag].boldItalicEnabled} onChange={(e) => updateStyle(tag, "boldItalicEnabled", e.target.checked)} className="h-3 w-3 accent-blue-500" />
                        </div>
                        <select
                          disabled={!styles[tag].boldItalicEnabled}
                          value={styles[tag].boldItalicFont}
                          onChange={(e) => updateStyle(tag, "boldItalicFont", e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-[10px] font-mono text-slate-400 outline-none disabled:opacity-30"
                        >
                          {allAvailableFonts.map(f => <option key={f} value={f}>{f}</option>)}
                        </select>
                        <p className="text-[8px] text-slate-600 italic">Use ***text*** for inline bold-italic formatting.</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <span className="text-[9px] uppercase font-bold text-slate-500">Size (pt)</span>
                          <input
                            type="number"
                            step="0.01"
                            value={styles[tag].fontSize}
                            onChange={(e) => updateStyle(tag, "fontSize", Number(e.target.value))}
                            className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-xs font-mono text-blue-400 outline-none"
                          />
                        </div>
                        <div className="space-y-2">
                          <span className="text-[9px] uppercase font-bold text-slate-500">Spacing (x)</span>
                          <input
                            type="number"
                            step="0.01"
                            value={styles[tag].leading}
                            onChange={(e) => updateStyle(tag, "leading", Number(e.target.value))}
                            className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-xs font-mono text-blue-400 outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <span className="text-[9px] uppercase font-bold text-slate-500">Space After</span>
                          <input
                            type="number"
                            step="0.01"
                            value={styles[tag].spaceAfter}
                            onChange={(e) => updateStyle(tag, "spaceAfter", Number(e.target.value))}
                            className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-xs font-mono text-blue-400 outline-none"
                          />
                        </div>
                        <div className="space-y-2">
                          <span className="text-[9px] uppercase font-bold text-slate-500">Priority (1-10)</span>
                          <input
                            type="number"
                            min="1" max="10"
                            value={styles[tag].shrinkPriority}
                            onChange={(e) => updateStyle(tag, "shrinkPriority", Number(e.target.value))}
                            className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-xs font-mono text-blue-400 outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}

            {activeTab === "layout" && (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                 <div className="flex gap-2 p-1 bg-black/40 rounded border border-slate-800">
                   {(["pt", "in", "cm"] as Unit[]).map(u => (
                     <button
                       key={u}
                       onClick={() => setSelectedUnit(u)}
                       className={`flex-1 py-1.5 text-[9px] font-bold uppercase rounded transition-all ${
                         selectedUnit === u ? "bg-blue-600 text-white" : "text-slate-500 hover:text-slate-300"
                       }`}
                     >
                       {u}
                     </button>
                   ))}
                 </div>

                 <div className="space-y-4">
                   <label className="text-[10px] uppercase tracking-tighter text-slate-500 block font-bold">Paper Size ({selectedUnit})</label>
                   <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1">
                       <span className="text-[8px] text-slate-600 uppercase font-bold">Width</span>
                       <input
                         type="number"
                         step="0.01"
                         value={unitConvert(width, selectedUnit)}
                         onChange={(e) => setWidth(unitFrom(Number(e.target.value), selectedUnit))}
                         className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-xs font-mono text-blue-400 outline-none"
                       />
                     </div>
                     <div className="space-y-1">
                       <span className="text-[8px] text-slate-600 uppercase font-bold">Height</span>
                       <input
                         type="number"
                         step="0.01"
                         value={unitConvert(height, selectedUnit)}
                         onChange={(e) => setHeight(unitFrom(Number(e.target.value), selectedUnit))}
                         className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-xs font-mono text-blue-400 outline-none"
                       />
                     </div>
                   </div>
                 </div>

                 <div>
                   <label className="text-[10px] uppercase tracking-tighter text-slate-500 block mb-3 font-bold underline decoration-blue-500 underline-offset-4">Advanced Layout Engineering</label>
                   <div className="space-y-3">
                     <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800 space-y-2">
                       <div className="flex justify-between items-center">
                        <span className="text-[11px] font-bold uppercase text-slate-300">Gutter ({selectedUnit})</span>
                        <input 
                          type="number" 
                          step="0.1"
                          value={unitConvert(gutterValue, selectedUnit)}
                          onChange={(e) => setGutterValue(unitFrom(Number(e.target.value), selectedUnit))}
                          className="w-16 bg-black/40 border border-slate-800 rounded p-1 text-[10px] font-mono text-blue-400 text-right outline-none" 
                        />
                       </div>
                       <label className="flex items-center justify-between cursor-pointer group">
                         <span className="text-[9px] uppercase text-slate-500 group-hover:text-blue-400 transition-colors">Mirror Margins (Gutter)</span>
                         <input type="checkbox" checked={mirrorMargins} onChange={(e) => setMirrorMargins(e.target.checked)} className="accent-blue-500 h-4 w-4" />
                       </label>
                     </div>
                     
                     <label className="flex items-center justify-between bg-slate-900/50 p-3 rounded-lg border border-slate-800 cursor-pointer hover:bg-slate-900 transition-colors">
                       <div className="flex flex-col gap-0.5">
                        <span className="text-[11px] font-bold uppercase text-slate-300">Vertical Justify</span>
                        <span className="text-[8px] text-slate-600">Distribute Blocks</span>
                       </div>
                       <input type="checkbox" checked={verticalJustify} onChange={(e) => setVerticalJustify(e.target.checked)} className="accent-blue-500 h-4 w-4" />
                     </label>

                     <label className="flex items-center justify-between bg-slate-900/50 p-3 rounded-lg border border-slate-800 cursor-pointer hover:bg-slate-900 transition-colors">
                       <div className="flex flex-col gap-0.5">
                        <span className="text-[11px] font-bold uppercase text-slate-300">Baseline Snapping</span>
                        <span className="text-[8px] text-slate-600">Snap Last Line to Bottom</span>
                       </div>
                       <input type="checkbox" checked={baselineSnapping} onChange={(e) => setBaselineSnapping(e.target.checked)} className="accent-blue-500 h-4 w-4" />
                     </label>

                     <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800 space-y-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[11px] font-bold uppercase text-slate-300 font-mono">Fit Priority Strategy</span>
                          <span className="text-[8px] text-slate-600">Choose primary dimension to squeeze</span>
                        </div>
                        <div className="flex gap-2 bg-black/20 p-1 rounded">
                          {(["whitespace", "leading"] as const).map(p => (
                            <button
                              key={p}
                              onClick={() => setFitPriority(p)}
                              className={`flex-1 py-1 text-[8px] font-bold uppercase rounded transition-all ${
                                fitPriority === p ? "bg-blue-600 text-white" : "text-slate-500 hover:text-slate-400"
                              }`}
                            >
                              {p === "whitespace" ? "Space After" : "Line Height"}
                            </button>
                          ))}
                        </div>
                     </div>
                   </div>
                 </div>

                 <div>
                   <label className="text-[10px] uppercase tracking-tighter text-slate-500 block mb-3 font-bold">Safe Zone Metrics ({selectedUnit})</label>
                   <div className="grid grid-cols-2 gap-4">
                     {Object.entries(margins).map(([key, val]: [string, any]) => (
                       <div key={key} className="space-y-1">
                         <span className="text-[9px] text-slate-600 uppercase font-bold">{key}</span>
                         <input
                           type="number"
                           step="0.01"
                           value={unitConvert(val, selectedUnit)}
                           onChange={(e) => setMargins({ ...margins, [key]: unitFrom(Number(e.target.value), selectedUnit) })}
                           className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-xs font-mono text-blue-400 outline-none"
                         />
                       </div>
                     ))}
                   </div>
                 </div>

                 <div className="space-y-2">
                   <span className="text-[9px] uppercase font-bold text-slate-500">Page Sequence Start</span>
                   <input
                     type="number"
                     value={pageNumber}
                     onChange={(e) => setPageNumber(Number(e.target.value))}
                     className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-xs font-mono text-blue-400 outline-none"
                   />
                 </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="p-6 border-t border-slate-800 bg-black/40 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleGenerate("pdf")}
              disabled={isGenerating}
              className={`flex items-center justify-center gap-2 py-3 text-[10px] font-bold rounded uppercase tracking-widest transition-all shadow-lg shadow-blue-500/10 ${
                isOverCompressed ? "bg-amber-600 hover:bg-amber-500" : "bg-blue-600 hover:bg-blue-500"
              }`}
            >
              {isGenerating ? <RefreshCcw size={12} className="animate-spin" /> : <Download size={12} />}
              {isGenerating ? "Fitting..." : "Export PDF"}
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleGenerate("png")}
              disabled={isGenerating}
              className="flex items-center justify-center gap-2 py-3 text-[10px] font-bold rounded uppercase tracking-widest transition-all bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              {isGenerating ? <RefreshCcw size={12} className="animate-spin" /> : <FileText size={12} />}
              {isGenerating ? "Fitting..." : "Export PNG"}
            </motion.button>
          </div>
          
          {isOverCompressed && (
            <div className="mt-4 flex items-center gap-2 text-amber-500 font-bold uppercase text-[9px] animate-pulse">
              <AlertTriangle size={12} />
              <span>Compression Warning: Leading &lt; 1.0x</span>
            </div>
          )}
        </div>
      </aside>

      {/* Main Viewport */}
      <main className="flex-1 bg-[#111113] relative flex flex-col min-w-0">
        <div className="h-12 border-b border-slate-800 flex items-center justify-between px-6 bg-[#0A0A0B]/50 shrink-0">
          <div className="flex items-center space-x-4">
            <div className={`h-2 w-2 rounded-full ${isGenerating ? "bg-amber-500 animate-pulse" : "bg-green-500"}`}></div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">ghost_canvas_simulation.ts</span>
            {lastTelemetry && (
               <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded ${lastTelemetry.status === "FIT" ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"}`}>
                 {lastTelemetry.status} (@ Iteration {lastTelemetry.iteration})
               </span>
            )}
          </div>
          <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
            Target: {(height - margins.top - margins.bottom).toFixed(2)}pt H_safe
          </div>
        </div>

        <div className="flex-1 p-12 flex justify-center items-center overflow-auto custom-scrollbar relative">
          <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-10 pointer-events-none"></div>
          
          {/* Paper Mockup */}
          <motion.div 
            className="bg-white shadow-[0_0_100px_-20px_rgba(0,0,0,0.5)] relative flex flex-col"
            style={{ 
              width: width * 0.7, 
              height: height * 0.7,
            }}
          >
            {/* Mirror Margins Visualization */}
            <div 
              className="absolute border border-dashed border-red-300 opacity-20 pointer-events-none"
              style={{
                top: (margins.top as number) * 0.7,
                bottom: (margins.bottom as number) * 0.7,
                left: ((margins.left as number) + (mirrorMargins && pageNumber % 2 !== 0 ? gutterValue : 0)) * 0.7,
                right: ((margins.right as number) + (mirrorMargins && pageNumber % 2 === 0 ? gutterValue : 0)) * 0.7,
              }}
            ></div>

            {/* Rulers */}
            <div className="absolute -bottom-6 left-0 text-[8px] font-mono text-slate-500 italic">CARTESIAN ORIGIN [0,0]</div>
            <div className="absolute -top-6 right-0 text-[8px] font-mono text-slate-500 italic">BOUNDARY [{width},{height}]</div>

            {/* Content Preview */}
            <div className="flex-1 overflow-hidden" style={{
                paddingTop: (margins.top as number) * 0.7,
                paddingBottom: (margins.bottom as number) * 0.7,
                paddingLeft: ((margins.left as number) + (mirrorMargins && pageNumber % 2 !== 0 ? gutterValue : 0)) * 0.7,
                paddingRight: ((margins.right as number) + (mirrorMargins && pageNumber % 2 === 0 ? gutterValue : 0)) * 0.7,
            }}>
              <div className="space-y-4">
                {blocks.map((block, idx) => {
                  const style = styles[block.tag] || styles.p;
                  return (
                    <div key={idx} style={{ 
                      fontSize: style.fontSize * 0.7, 
                      lineHeight: `${style.leading}em`, 
                      marginBottom: style.spaceAfter * 0.7,
                      fontFamily: "serif", // Mock font for preview
                      textAlign: "justify",
                      color: "#1A1A1A"
                    }}>
                      {block.content || "Empty content element..."}
                    </div>
                  );
                })}
              </div>
            </div>
            
            {/* Crosshair */}
            <div className="absolute w-4 h-4 border-l border-t border-red-400/40" style={{ left: ((margins.left as number) + (mirrorMargins && pageNumber % 2 !== 0 ? gutterValue : 0)) * 0.7, top: (margins.top as number) * 0.7 }}></div>
          </motion.div>
        </div>
      </main>

      {/* Right Sidebar: Telemetry */}
      <aside className="w-80 border-l border-slate-800 bg-[#0E0E10] flex flex-col shrink-0">
        <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-[#0A0A0B]">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider flex items-center gap-2">
            <Ghost size={12} className="text-blue-500" /> Compression Log
          </span>
          <div className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse"></div>
        </div>
        
        <div className="flex-1 p-4 space-y-4 overflow-y-auto custom-scrollbar">
          {!lastTelemetry ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-30">
               <div className="h-12 w-12 border border-dashed border-slate-600 rounded-full flex items-center justify-center mb-4">
                 <RefreshCcw size={20} />
               </div>
               <p className="text-[10px] uppercase font-bold tracking-tight">System Idle</p>
               <p className="text-[9px] mt-1 italic">Initiate render to populate telemetry feed</p>
            </div>
          ) : (
            <>
              <div className="bg-black/40 p-4 rounded border border-slate-800/50">
                <div className="text-[9px] text-slate-600 mb-2 font-mono uppercase tracking-widest">Global Constraints</div>
                <div className="space-y-1.5 font-mono text-[10px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Target H:</span>
                    <span className="text-white">{(lastTelemetry.targetHeight).toFixed(2)}pt</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span className="text-slate-500">Rendered H:</span>
                    <span className={lastTelemetry.totalHeight <= lastTelemetry.targetHeight ? "text-green-400" : "text-red-400"}>
                      {(lastTelemetry.totalHeight).toFixed(2)}pt
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="text-[9px] text-slate-500 uppercase font-bold tracking-tight px-1">Squeeze Resolution</div>
                <div className="space-y-1">
                  {Object.entries(lastTelemetry.adjustments).map(([tag, val]: [string, any]) => (
                    <div key={tag} className="bg-slate-900/40 p-2.5 rounded border border-white/[0.03]">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[9px] font-bold uppercase text-blue-500">{tag}</span>
                        <span className={`text-[10px] font-mono ${val < 1.0 ? "text-amber-400" : "text-slate-400"}`}>
                          {(val * 100).toFixed(1)}% Spacing
                        </span>
                      </div>
                      <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, val * 100)}%` }} className={`h-full ${val < 1.0 ? "bg-amber-500" : "bg-blue-500"}`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4">
                <div className="text-[9px] text-slate-500 uppercase font-bold tracking-tight px-1 mb-2">Build Trace</div>
                <div className="text-[9px] font-mono text-slate-500 space-y-1 bg-black p-3 rounded-lg border border-slate-800 h-48 overflow-y-auto custom-scrollbar">
                  {telemetry.slice(-10).map((log, i) => (
                    <div key={i} className="flex gap-2">
                       <span className="opacity-30">{log.iteration.toString().padStart(3, "0")}</span>
                       <span className={log.status === "FIT" ? "text-green-500" : ""}>
                         H={(log.totalHeight).toFixed(2)} ({log.status})
                       </span>
                    </div>
                  ))}
                  <div className="animate-pulse text-white mt-1 uppercase text-[8px]">[PDF Ready for Export]</div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="p-4 bg-slate-900 border-t border-slate-800">
           <div className="flex items-center gap-3">
             <div className={`h-8 w-8 rounded-full border border-blue-500/20 flex items-center justify-center ${lastTelemetry?.status === "FIT" ? "bg-green-500/10 text-green-500" : "text-blue-500"}`}>
                <CheckCircle2 size={16} />
             </div>
             <div>
               <div className="text-[10px] font-bold uppercase tracking-widest text-slate-300">Layout Integrity</div>
               <div className="text-[9px] font-mono text-slate-600">Deterministic Solve: Success</div>
             </div>
           </div>
        </div>
      </aside>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #334155; }
        
        textarea.custom-scrollbar::-webkit-scrollbar { width: 6px; }
        textarea.custom-scrollbar::-webkit-scrollbar-thumb { background: #0f172a; }
      `}} />
    </div>
  );
}
