import { createHighlighter } from "shiki";
import { execSync } from "child_process";
import opentype from "opentype.js";
import fs from "fs";
import path from "path";

// Konfiguration
const CONFIG = {
  // Layout,
  fixedWidth: 750, // z.B. 600 für feste Breite, null für auto

  // Frame (äußerer Container)
  frameBackground: "#F5F5F5",
  frameBorderRadius: 16,
  framePadding: 10,

  // Code-Block (innerer Container)
  codeBackground: "#ffffff", // Wird vom Theme überschrieben wenn möglich
  codeBorderRadius: 10,
  codePadding: 20,

  // Syntax Highlighting
  theme: "github-light",

  // Typografie
  fontFamily: "Geist Mono, SF Mono, monospace",
  fontSize: 12,
  lineHeight: 20,

  // Zeilennummern
  showLineNumbers: false,
  lineNumberColor: "#6e7781",
  lineNumberWidth: 40,

  // Export
  exportPdf: true,
};

async function generateSVG(
  code,
  lang = "typescript",
  outputPath = "output/code.svg",
  options = {}
) {
  const lines = code.split("\n");
  while (lines.length > 0 && lines[0].trim() === "") lines.shift();
  while (lines.length > 0 && lines[lines.length - 1].trim() === "") lines.pop();
  code = lines.join("\n");
  const config = { ...CONFIG, ...options };

  const highlighter = await createHighlighter({
    themes: [config.theme],
    langs: [lang],
  });

  const theme = highlighter.getTheme(config.theme);
  const codeBackground = theme.bg || config.codeBackground;

  const tokens = highlighter.codeToTokensBase(code, {
    lang,
    theme: config.theme,
  });

  const maxLineLength = Math.max(...lines.map((l) => l.length));
  const charWidth = config.fontSize * 0.6;

  // Dimensionen berechnen
  const lineNumberOffset = config.showLineNumbers ? config.lineNumberWidth : 0;

  // Code-Block Dimensionen (innerer Bereich)
  const codeContentWidth = lineNumberOffset + maxLineLength * charWidth;
  const codeContentHeight = tokens.length * config.lineHeight;

  const codeBlockWidth = codeContentWidth + config.codePadding * 2;
  const codeBlockHeight = codeContentHeight + config.codePadding * 2;

  // Frame Dimensionen (äußerer Bereich)
  const frameWidth =
    config.fixedWidth || codeBlockWidth + config.framePadding * 2;
  const frameHeight = codeBlockHeight + config.framePadding * 2;

  // Wenn fixedWidth gesetzt ist, Code-Block entsprechend anpassen
  const actualCodeBlockWidth = config.fixedWidth
    ? config.fixedWidth - config.framePadding * 2
    : codeBlockWidth;

  // Positionen
  const codeBlockX = config.framePadding;
  const codeBlockY = config.framePadding;
  const contentStartX = codeBlockX + config.codePadding + lineNumberOffset;
  const contentStartY = codeBlockY + config.codePadding;

  let svgContent = "";
  let y = contentStartY + config.fontSize;

  const font = await opentype.load(
    "/Users/i590561/Library/Fonts/GeistMono-Medium.ttf"
  );

  for (let lineIndex = 0; lineIndex < tokens.length; lineIndex++) {
    const line = tokens[lineIndex];

    // Bei Zeilennummern:
    if (config.showLineNumbers) {
      const lineNum = (lineIndex + 1).toString().padStart(3, " ");
      const pathD = font
        .getPath(lineNum, config.paddingX, y, config.fontSize)
        .toPathData();
      svgContent += `  <path d="${pathD}" fill="${config.lineNumberColor}"/>\n`;
    }
    // Zeilennummern
    // if (config.showLineNumbers) {
    //   const lineNum = (lineIndex + 1).toString().padStart(3, " ");
    //   svgContent += `  <text x="${config.paddingX}" y="${y}" fill="${config.lineNumberColor}" font-family="${config.fontFamily}" font-size="${config.fontSize}" text-anchor="start">${lineNum}</text>\n`;
    // }

    let x = contentStartX;

    for (const token of line) {
      const color = token.color || theme.fg || "#24292f";
      const content = token.content;

      // Führende Leerzeichen verarbeiten
      let leadingSpaces = 0;
      while (
        leadingSpaces < content.length &&
        (content[leadingSpaces] === " " || content[leadingSpaces] === "\t")
      ) {
        x += content[leadingSpaces] === "\t" ? charWidth * 4 : charWidth;
        leadingSpaces++;
      }

      // Rest des Tokens
      const textContent = content.slice(leadingSpaces);

      if (textContent.length > 0) {
        const trimmedEnd = textContent.trimEnd();
        const trailingSpaces = textContent.length - trimmedEnd.length;

        if (trimmedEnd.length > 0) {
          const escaped = escapeXml(trimmedEnd);
          svgContent += `  <text x="${x}" y="${y}" fill="${color}" font-family="${config.fontFamily}" font-size="${config.fontSize}">${escaped}</text>\n`;
          x += trimmedEnd.length * charWidth;
        }

        x += trailingSpaces * charWidth;
      }
    }

    y += config.lineHeight;
  }

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${frameWidth}" height="${frameHeight}" viewBox="0 0 ${frameWidth} ${frameHeight}">
  <!-- Frame (äußerer Container) -->
  <rect width="100%" height="100%" fill="${config.frameBackground}" rx="${config.frameBorderRadius}" ry="${config.frameBorderRadius}"/>
  
  <!-- Code-Block (innerer Container) -->
  <rect x="${codeBlockX}" y="${codeBlockY}" width="${actualCodeBlockWidth}" height="${codeBlockHeight}" fill="${codeBackground}" rx="${config.codeBorderRadius}" ry="${config.codeBorderRadius}"/>
  
  <!-- Code Content -->
${svgContent}</svg>`;

  // Ensure output directory exists
  const outDir = path.dirname(outputPath);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  fs.writeFileSync(outputPath, svg);
  console.log(`✓ SVG erstellt: ${outputPath} (${frameWidth}x${frameHeight})`);

  // PDF Export
  if (config.exportPdf) {
    const pdfPath = outputPath.replace(/\.svg$/, ".pdf");
    try {
      execSync(`inkscape "${outputPath}" --export-filename="${pdfPath}"`, {
        stdio: "inherit",
      });
      console.log(`✓ PDF erstellt: ${pdfPath}`);
    } catch (error) {
      console.error("✗ PDF-Export fehlgeschlagen. Ist Inkscape installiert?");
    }
  }

  highlighter.dispose();
  return outputPath;
}

function escapeXml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export { generateSVG, CONFIG };
