import { readFile } from "node:fs/promises";

const fonts = [
  ["Inter", 400, "Inter-Regular.woff2"],
  ["Inter", 600, "Inter-SemiBold.woff2"],
  ["Inter", 700, "Inter-Bold.woff2"],
  ["Go Mono", 400, "Go-Mono.ttf"],
  ["Go Mono", 700, "Go-Mono-Bold.ttf"],
];

export async function resumeDocument({
  header,
  profile,
  experience,
  capstone,
  skills,
  education,
}) {
  const [styles, fontFaces] = await Promise.all([
    readFile(new URL("./print.css", import.meta.url), "utf8"),
    Promise.all(
      fonts.map(async ([family, weight, filename]) => {
        const data = await readFile(
          new URL(`./fonts/${filename}`, import.meta.url),
          "base64",
        );
        return `@font-face { font-family: "${family}"; font-weight: ${weight}; src: url(data:font/${filename.split(".").at(-1)};base64,${data}); }`;
      }),
    ),
  ]);
  const [firstRole, ...otherRoles] = experience.entries;
  const footerLabel =
    `${header.name}${"\u00a0".repeat(3)} / ${"\u00a0".repeat(3)}${header.title}`.toUpperCase();

  return `<!doctype html>
      <html lang="en">
      <head>
        <meta charset="utf-8">
        <title>${text(header.name)} — ${text(header.title)}</title>
        <style>
          ${fontFaces.join("\n")}
          :root { --footer-label: ${cssString(footerLabel)}; }
          ${styles}
        </style>
      </head>
      <body>
        <header class="intro">
          <p class="eyebrow">${text(header.eyebrow)}</p>
          <h1>${text(header.name)}</h1>
          <div class="row headline">
            <strong>${text(header.title)}</strong>
            <span>${header.specialties.map(text).join(" · ")}</span>
          </div>
          <p class="contact">
            <span>${text(header.location)}</span>
            ${
              header.phone
                ? `<span class="divider" aria-hidden="true">/</span>${link(header.phone)}`
                : ""
            }
            <span class="divider" aria-hidden="true">/</span>
            ${link(header.email)}
          </p>
          <nav aria-label="Professional links">${header.links.map(link).join("")}</nav>
        </header>
        <section>
          ${heading("01", profile.heading)}
          <p class="summary">${text(profile.summary)}</p>
        </section>
        <section class="lead-experience">
          ${heading("02", experience.heading)}
          ${role(firstRole)}
        </section>
        <header class="row continuation">
          <strong>${text(header.name)}</strong>
          <span>${text(header.continuationLabel)}</span>
        </header>
        ${
          otherRoles.length
            ? `<section>
          ${heading("02", `${experience.heading} · ${experience.continuationLabel}`)}
          ${otherRoles.map(role).join("")}
        </section>`
            : ""
        }
        <section class="capstone">
          ${heading("03", capstone.heading)}
          <article>
            <div class="row"><h3>${text(capstone.name)}</h3><span class="detail">${text(capstone.dates)}</span></div>
            <p class="role-title">${text(capstone.title)}</p>
            ${highlights(capstone)}
          </article>
        </section>
        <section class="skills-section">
          ${heading("04", skills.heading)}
          <dl class="skills">
            ${skills.groups.map(({ label, items }) => `<div><dt>${text(label)}</dt><dd>${items.map(text).join(", ")}</dd></div>`).join("")}
          </dl>
        </section>
        <section class="education">
          ${heading("05", education.heading)}
          <article>
            <div class="row"><h3>${text(education.institution)}</h3><span class="detail">${text(education.location)}</span></div>
            <ul class="credentials">
              ${education.credentials
                .map(
                  ({ degree, field, year, honors }) => `<li class="row">
                    <strong>${text(degree)} · ${text(field)}</strong>
                    <span class="detail">${text(year)}${honors ? ` · ${text(honors)}` : ""}</span>
                  </li>`,
                )
                .join("")}
            </ul>
          </article>
        </section>
      </body>
      </html>`;
}

function cssString(value) {
  return `"${value.replace(/[\r\n\f]+/g, " ").replace(/["\\<]/g, (character) => `\\${character.codePointAt(0).toString(16)} `)}"`;
}

function heading(number, label) {
  return `<h2><span class="section-number">${number}</span>${text(label)}<span class="section-rule" aria-hidden="true"></span></h2>`;
}

function role({
  organization,
  organizationDetail,
  title,
  dates,
  previousRoles,
  ...content
}) {
  return `<article>
    <div class="row"><h3>${text(organization)}</h3>${organizationDetail ? `<span class="detail">${text(organizationDetail)}</span>` : ""}</div>
    <div class="row role-row"><p class="role-title">${text(title)}</p><span class="detail">${text(dates)}</span></div>
    ${
      previousRoles?.length
        ? `<p class="detail previous">Previously: ${previousRoles
            .map(({ title, dates }) => `${text(title)} (${text(dates)})`)
            .join(" · ")}</p>`
        : ""
    }
    ${highlights(content)}
  </article>`;
}

function highlights({ technologies, bullets }) {
  return `<p class="technologies">${technologies.map(text).join(" / ")}</p>
    <ul class="bullets">${bullets
      .map(
        (bullet) =>
          `<li>${text(bullet).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")}</li>`,
      )
      .join("")}</ul>`;
}

function link({ label, url }) {
  return `<a href="${text(url)}">${text(label)}</a>`;
}

function text(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
