import { z } from 'zod';

// Case study frontmatter schema, per section 5.2 of the handoff.
export const projectStatuses = ['shipped', 'in-progress', 'concept'] as const;

export const projectSchema = z.object({
	title: z.string(),
	summary: z.string(),
	date: z.coerce.date(),
	role: z.string(),
	tags: z.array(z.string()),
	status: z.enum(projectStatuses),
	links: z
		.object({
			repo: z.string().url().optional(),
			demo: z.string().url().optional(),
		})
		.optional(),
	featured: z.boolean(),
	cover: z.string().optional(),
});

export type ProjectFrontmatter = z.infer<typeof projectSchema>;
export type ProjectStatus = (typeof projectStatuses)[number];
