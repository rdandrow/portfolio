import { z } from 'astro/zod';

// Case study frontmatter schema, per section 5.2 of the handoff.
export const projectStatuses = ['shipped', 'in-progress', 'concept'] as const;

// Restrict links to http(s) so a frontmatter typo or paste can't render a javascript: href.
const httpUrl = z.url({ protocol: /^https?$/ });

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/**
 * Builds the schema around an image validator. `src/content.config.ts` passes Astro's
 * `image()` helper, which resolves a path relative to the Markdown file into optimizable
 * image metadata (so pages get width/height automatically). Unit tests pass a stand-in.
 */
export function createProjectSchema<Image extends z.ZodType>(image: () => Image) {
	return (
		z
			.object({
				title: z.string(),
				summary: z.string(),
				date: z.coerce.date(),
				role: z.string(),
				tags: z.array(z.string()),
				status: z.enum(projectStatuses),
				links: z
					.object({
						repo: httpUrl.optional(),
						demo: httpUrl.optional(),
					})
					.optional(),
				// Pins a study's place in listings: lowest first, ahead of every study without one
				// (which follow newest first). See sortForListing in src/lib/projects.ts.
				order: z.number().int().positive().optional(),
				// When the study's facts were last checked against the project. Shown beside the date.
				updated: z.coerce.date().optional(),
				// Key figures, shown once in the page header so the prose doesn't repeat counts that
				// go stale. The first two also appear on the study's card.
				stats: z
					.array(z.object({ value: z.string().trim().min(1), label: z.string().trim().min(1) }))
					.max(4)
					.optional(),
				// Alt text is required whenever there's a cover (section 5.3).
				cover: z
					.object({
						src: image(),
						alt: z.string().trim().min(1, 'cover.alt must describe the image'),
					})
					.optional(),
			})
			// Compared as calendar days: a `date` with a time must not reject an update on the same day.
			.refine((study) => study.updated === undefined || isoDay(study.updated) >= isoDay(study.date), {
				path: ['updated'],
				message: 'updated must not be earlier than date',
			})
	);
}

type ProjectSchema = ReturnType<typeof createProjectSchema<z.ZodType>>;

/** Frontmatter fields the pure helpers rely on (everything except the cover image). */
export type ProjectFrontmatter = Omit<z.infer<ProjectSchema>, 'cover'>;
export type ProjectStatus = (typeof projectStatuses)[number];
