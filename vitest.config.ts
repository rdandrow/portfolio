/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
	test: {
		include: ['tests/unit/**/*.test.ts'],
		// Pin a timezone west of UTC so date-handling bugs (UTC-midnight frontmatter dates
		// rendering as the previous day) fail on every machine, not just some.
		env: { TZ: 'America/Los_Angeles' },
	},
});
