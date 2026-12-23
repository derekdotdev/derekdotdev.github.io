import { execFile } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { expect, test } from "vitest";

const run = promisify(execFile);
const exporter = fileURLToPath(new URL("./export.mjs", import.meta.url));

test.each([true, false])(
  "exports a two-page resume (phone included: %s)",
  async (includePhone) => {
    const directory = await mkdtemp(join(tmpdir(), "resume-export-"));
    try {
      const input = join(directory, "resume.json");
      const output = join(directory, "resume.pdf");
      const { phone, ...contact } = resume.header;
      const header = includePhone ? resume.header : contact;
      await writeFile(input, JSON.stringify({ ...resume, header }));
      await run(process.execPath, [exporter, input, output]);

      const document = await getDocument({
        data: new Uint8Array(await readFile(output)),
      }).promise;
      try {
        expect(document.numPages).toBe(2);
        const first = await document.getPage(1);
        const second = await document.getPage(2);
        const firstPageText = await pageText(first);
        expect(firstPageText).toContain("Built accessible Android apps.");
        expect(firstPageText).toContain("Worked on the team’s C++ library.");
        const contactLabels = [
          header.location,
          ...(includePhone ? [phone.label] : []),
          header.email.label,
        ];
        expect(firstPageText.replace(/\s+/g, " ")).toContain(
          contactLabels.join(" / "),
        );
        expect(firstPageText).not.toContain("**");
        expect(firstPageText).toMatch(/01\s*\/\s*02/);
        const secondPageText = await pageText(second);
        expect(secondPageText).toMatch(/Example College/i);
        expect(secondPageText).toMatch(/02\s*\/\s*02/);
        const links = (await first.getAnnotations())
          .filter(({ subtype }) => subtype === "Link")
          .map(({ url }) => url);
        expect([...new Set(links)]).toEqual([
          ...(includePhone ? [phone.url] : []),
          "mailto:alex@example.com",
          "https://example.com/",
        ]);
      } finally {
        await document.destroy();
      }
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  },
  45_000,
);

test("reports the invalid input field without writing a PDF", async () => {
  const directory = await mkdtemp(join(tmpdir(), "resume-export-"));
  try {
    const input = join(directory, "resume.json");
    const output = join(directory, "resume.pdf");
    const invalid = {
      ...resume,
      experience: { ...resume.experience, entries: [] },
    };
    await writeFile(input, JSON.stringify(invalid));

    await expect(
      run(process.execPath, [exporter, input, output]),
    ).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringMatching(
        /experience\.entries: .*at least one role/i,
      ),
    });
    expect(await readdir(directory)).toEqual(["resume.json"]);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}, 20_000);

async function pageText(page) {
  const { items } = await page.getTextContent();
  return items.map(({ str }) => str).join(" ");
}

const resume = {
  header: {
    eyebrow: "Engineering",
    name: "Alex Example",
    title: "Software Engineer",
    specialties: ["Android"],
    location: "Example City",
    phone: { label: "(555) 010-1000", url: "tel:+15550101000" },
    email: { label: "alex@example.com", url: "mailto:alex@example.com" },
    links: [{ label: "Portfolio", url: "https://example.com/" }],
    continuationLabel: "Experience / Skills / Education",
  },
  profile: { heading: "Profile", summary: "Builds mobile apps." },
  experience: {
    heading: "Professional Experience",
    continuationLabel: "Continued",
    entries: [
      {
        organization: "Example Studio",
        title: "Engineer",
        dates: "2024 – Present",
        technologies: ["Kotlin"],
        bullets: [
          "**Built accessible Android apps.**",
          "Worked on the team’s C++ library.",
        ],
      },
      {
        organization: "Example Works",
        title: "Intern",
        dates: "2023",
        technologies: ["Java"],
        bullets: ["Wrote tests."],
      },
    ],
  },
  capstone: {
    heading: "Selected Capstone",
    name: "Example Project",
    title: "Developer",
    dates: "2022",
    technologies: ["SQL"],
    bullets: ["Designed a data model."],
  },
  skills: {
    heading: "Technical Skills",
    groups: [{ label: "Android", items: ["Kotlin"] }],
  },
  education: {
    heading: "Education",
    institution: "Example College",
    location: "Example City",
    credentials: [{ degree: "B.S.", field: "Engineering", year: "2022" }],
  },
};
