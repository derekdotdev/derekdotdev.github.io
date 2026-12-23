import { z } from "zod";

const label = z.string().trim().min(1);
const labels = z.array(label);
const link = (protocols) =>
  z.object({ label, url: z.url({ protocol: protocols }) });
const roleDetails = {
  title: label,
  dates: label,
};
const highlights = {
  technologies: labels,
  bullets: labels,
};
const role = z.object({
  ...roleDetails,
  ...highlights,
  organization: label,
  organizationDetail: label.optional(),
  previousRoles: z.array(z.object(roleDetails)).optional(),
});

const resume = z.object({
  header: z.object({
    eyebrow: label,
    name: label,
    title: label,
    specialties: labels,
    location: label,
    phone: link(/^tel$/).optional(),
    email: link(/^mailto$/),
    links: z.array(link(/^https?$/)),
    continuationLabel: label,
  }),
  profile: z.object({
    heading: label,
    summary: label,
  }),
  experience: z.object({
    heading: label,
    continuationLabel: label,
    entries: z.array(role).min(1, "Add at least one role"),
  }),
  capstone: z.object({
    ...roleDetails,
    ...highlights,
    heading: label,
    name: label,
  }),
  skills: z.object({
    heading: label,
    groups: z.array(z.object({ label, items: labels })),
  }),
  education: z.object({
    heading: label,
    institution: label,
    location: label,
    credentials: z.array(
      z.object({
        degree: label,
        field: label,
        year: label,
        honors: label.optional(),
      }),
    ),
  }),
});

export function parseResume(source) {
  const result = resume.safeParse(JSON.parse(source));
  if (!result.success) {
    const problems = result.error.issues.map(
      ({ path, message }) => `${path.join(".") || "resume"}: ${message}`,
    );
    throw new Error(`Invalid resume source:\n${problems.join("\n")}`);
  }
  return result.data;
}
