import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';

import { createProjectSchema } from './lib/project-schema';

const projects = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
	schema: ({ image }) => createProjectSchema(image),
});

export const collections = { projects };
