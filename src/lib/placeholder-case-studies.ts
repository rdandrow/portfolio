// Placeholder data source for the projects index and case study template (build order
// step 4, section 8). Step 5 replaces this with a real Astro content collection backed
// by Markdown files, following the schema in section 5.2.

export interface CaseStudy {
	slug: string;
	title: string;
	summary: string;
	date: string;
	role: string;
	tags: string[];
	status: 'shipped' | 'in-progress' | 'concept';
	links?: { repo?: string; demo?: string };
	featured: boolean;
	sections: {
		context: string;
		riskOrProblem: string;
		approach: string;
		tools: string;
		findings: string;
		next: string;
	};
}

export const caseStudies: CaseStudy[] = [
	{
		slug: 'how-this-site-is-tested',
		title: 'How This Site Is Tested',
		summary:
			'The risk-based test strategy behind this site: Playwright, axe, link checks, and Lighthouse CI, all gating every push.',
		date: '2026-11-23',
		role: 'QA Automation Engineer',
		tags: ['playwright', 'accessibility', 'ci'],
		status: 'in-progress',
		featured: true,
		sections: {
			context: 'TODO(user): what this site is and why the test suite is part of the portfolio.',
			riskOrProblem: 'TODO(user): the quality risks a portfolio site needs to guard against.',
			approach: 'TODO(user): the test strategy, tools, and techniques used.',
			tools: 'TODO(user): Vitest, Playwright, axe-core, Lighthouse CI, GitHub Actions.',
			findings: 'TODO(user): bugs found and fixed while building the test suite.',
			next: 'TODO(user): what you would add or change next.',
		},
	},
	{
		slug: 'placeholder-case-study',
		title: '[Placeholder Case Study]',
		summary: 'TODO(user): one-sentence summary of a personal, open-source, or sanitized project.',
		date: '2026-01-01',
		role: 'TODO(user): your role on this project',
		tags: ['TODO(user)'],
		status: 'concept',
		featured: false,
		sections: {
			context: 'TODO(user): what the project or app is.',
			riskOrProblem: 'TODO(user): the risk or problem being addressed.',
			approach: 'TODO(user): the test strategy, tools, and techniques used.',
			tools: 'TODO(user): tools and techniques used.',
			findings: 'TODO(user): what you found and what changed.',
			next: 'TODO(user): what you would do next.',
		},
	},
];

export function getCaseStudyBySlug(slug: string): CaseStudy | undefined {
	return caseStudies.find((study) => study.slug === slug);
}
