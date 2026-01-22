import { generateSVG } from "./generate-svg.js";
import fs from "fs";
import path from "path";

// Usage: node from-file.mjs <input-file> [output-file] [--lang=typescript] [--theme=github-light] [--line-numbers]

const args = process.argv.slice(2);

if (args.length === 0 || args.includes("--help")) {
  console.log(`
Shiki SVG Generator - Erstellt echte SVGs aus Code-Dateien

Verwendung:
  node from-file.mjs <input-file> [output-file] [optionen]

Optionen:
  --lang=<sprache>      Programmiersprache (default: aus Dateiendung)
  --theme=<theme>       Shiki Theme (default: github-light)
  --line-numbers        Zeilennummern anzeigen
  --font-size=<px>      Schriftgröße (default: 14)

Verfügbare Themes:
  github-light, github-dark, github-dark-dimmed
  nord, dracula, one-dark-pro, vitesse-dark, vitesse-light
  monokai, solarized-light, solarized-dark
  material-theme, material-theme-darker, material-theme-ocean

Beispiele:
  node from-file.mjs code.ts
  node from-file.mjs code.ts output.svg --theme=github-dark
  node from-file.mjs code.ts --line-numbers --font-size=12
`);
  process.exit(0);
}

// Input file
const inputFile = args.find((a) => !a.startsWith("--"));
if (!inputFile || !fs.existsSync(inputFile)) {
  console.error(`Fehler: Datei nicht gefunden: ${inputFile}`);
  process.exit(1);
}

// Output file
const outputArg = args.filter((a) => !a.startsWith("--"))[1];
const outputFile =
  outputArg || path.join("output", path.basename(inputFile).replace(/\.[^.]+$/, ".svg"));

// Optionen parsen
const getOption = (name, defaultValue) => {
  const arg = args.find((a) => a.startsWith(`--${name}=`));
  return arg ? arg.split("=")[1] : defaultValue;
};

const hasFlag = (name) => args.includes(`--${name}`);

// Sprache aus Dateiendung
const extToLang = {
  ".ts": "typescript",
  ".tsx": "tsx",
  ".js": "javascript",
  ".jsx": "jsx",
  ".py": "python",
  ".rs": "rust",
  ".go": "go",
  ".java": "java",
  ".c": "c",
  ".cpp": "cpp",
  ".cs": "csharp",
  ".rb": "ruby",
  ".php": "php",
  ".swift": "swift",
  ".kt": "kotlin",
  ".sql": "sql",
  ".json": "json",
  ".yaml": "yaml",
  ".yml": "yaml",
  ".html": "html",
  ".css": "css",
  ".scss": "scss",
  ".md": "markdown",
  ".sh": "bash",
  ".bash": "bash",
  ".zsh": "bash",
};

const ext = path.extname(inputFile);
const defaultLang = extToLang[ext] || "text";

const options = {
  theme: getOption("theme", "github-light"),
  showLineNumbers: hasFlag("line-numbers"),
  fontSize: parseInt(getOption("font-size", "14")),
};

const lang = getOption("lang", defaultLang);
const code = fs.readFileSync(inputFile, "utf-8");

console.log(`Generiere SVG...`);
console.log(`  Input:  ${inputFile}`);
console.log(`  Output: ${outputFile}`);
console.log(`  Sprache: ${lang}`);
console.log(`  Theme: ${options.theme}`);

await generateSVG(code, lang, outputFile, options);
