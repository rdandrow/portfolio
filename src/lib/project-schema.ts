import { z } from 'astro/zod';

// Case study frontmatter schema, per section 5.2 of the handoff.
export const projectStatuses = ['shipped', 'in-progress', 'concept'] as const;

// Restrict links to http(s) so a frontmatter typo or paste can't render a javascript: href.
const httpUrl = z.url({ protocol: /^https?$/ });

export const projectSchema = z.object({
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
	featured: z.boolean(),
	cover: z.string().optional(),
});

export type ProjectFrontmatter = z.infer<typeof projectSchema>;
export type ProjectStatus = (typeof projectStatuses)[number];
