import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { parseResume } from "./source.mjs";
import { resumeDocument } from "./template.mjs";

const [input, output, extra] = process.argv.slice(2);

try {
  if (!input || !output || extra) {
    throw new Error("Usage: npm run resume:pdf -- <resume.json> <output.pdf>");
  }

  const resume = parseResume(await readFile(input, "utf8"));
  const html = await resumeDocument(resume);
  const python = process.platform === "win32" ? "python" : "python3";
  const result = spawnSync(python, ["-m", "weasyprint", "-", output], {
    encoding: "utf8",
    input: html,
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(result.stderr.trim() || "WeasyPrint did not produce a PDF");
  }
} catch (error) {
  console.error(`Resume export failed: ${error.message}`);
  process.exitCode = 1;
}
