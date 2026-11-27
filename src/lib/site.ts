// Single source of truth for personal details shown across the site. Every value here
// is a placeholder until the user supplies it (handoff section 4) — don't invent them.
export const site = {
	// TODO(user): the name shown on the site.
	name: '[Your Name]',
	// TODO(user): confirm the role title (handoff default: "QA Automation Engineer").
	role: 'QA Automation Engineer',
	// TODO(user): one-sentence value statement for the home hero and default description.
	valueStatement: 'TODO(user): a one-sentence value statement goes here.',
	// TODO(user): the public contact email (domain forwarding address once set up).
	email: 'TODO-user@example.com',
	resumePath: '/resume.pdf',
	social: {
		// TODO(user): real profile URLs.
		github: 'https://github.com/TODO-user',
		linkedin: 'https://www.linkedin.com/in/TODO-user',
	},
} as const;

export const socialLinks = [
	{ href: site.social.github, label: 'GitHub' },
	{ href: site.social.linkedin, label: 'LinkedIn' },
] as const;

export const mailtoHref = `mailto:${site.email}`;
