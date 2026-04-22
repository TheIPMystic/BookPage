import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import multer from "multer";
import { fileURLToPath } from "url";
import { renderParametricPDF } from "./server/renderer.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const fontsDir = path.join(process.cwd(), "fonts");
if (!fs.existsSync(fontsDir)) {
  fs.mkdirSync(fontsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, fontsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== ".ttf") {
      return cb(new Error("Only .ttf fonts are allowed"), "");
    }
    cb(null, file.originalname);
  }
});
const upload = multer({ storage });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  app.get("/api/fonts", (req, res) => {
    try {
      const files = fs.readdirSync(fontsDir);
      const ttfFonts = files.filter(f => f.toLowerCase().endsWith(".ttf"));
      res.json({ fonts: ttfFonts });
    } catch (error) {
      res.status(500).json({ error: "Failed to list fonts" });
    }
  });

  app.post("/api/upload-font", upload.single("font"), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    res.json({ message: "Font uploaded successfully", filename: req.file.filename });
  });

  // API Route for PDF Generation
  app.post("/api/render-pdf", async (req, res) => {
    try {
      // Support both flat request body or a nested "config" object
      const data = req.body.config ? req.body.config : req.body;
      
      const { 
        blocks, styles, width, height, margins, 
        mirrorMargins, gutterValue, pageNumber, 
        verticalJustify, baselineSnapping,
        fitPriority, info
      } = data;
      
      // Basic validation
      if (!blocks || !styles) {
        return res.status(400).json({ error: "Missing required parameters (blocks, styles)" });
      }

      const { buffer, telemetry } = await renderParametricPDF({
        blocks,
        styles,
        width: Number(width) || 595,
        height: Number(height) || 842,
        margins: margins || { top: 72, bottom: 72, left: 54, right: 54 },
        mirrorMargins: !!mirrorMargins,
        gutterValue: Number(gutterValue) || 12,
        pageNumber: pageNumber || 1,
        verticalJustify: !!verticalJustify,
        baselineSnapping: !!baselineSnapping,
        fitPriority: fitPriority as any,
        info
      });

      // To include telemetry, we'll send a JSON if requested or use headers.
      // Given the requirement to show telemetry in UI, we'll send a JSON response 
      // containing the base64 and the telemetry.
      res.json({
        pdfBase64: buffer.toString("base64"),
        telemetry
      });
    } catch (error) {
      console.error("PDF Generation Error:", error);
      res.status(500).json({ error: "Failed to generate PDF" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
