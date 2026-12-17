import type { Locator, Page, Response } from '@playwright/test';

import { SitePage } from './SitePage';

/** `/projects`: one card per case study. */
export class ProjectsPage extends SitePage {
	static readonly path = '/projects';
	readonly projectCards: Locator;
	/** Title links of the cards, in page order (each card's heading is a link). */
	readonly projectTitleLinks: Locator;
	/** The panel above the cards listing the workflow every project follows. */
	readonly workflow: Locator;
	/** Its steps, in page order. */
	readonly workflowSteps: Locator;
	/** Its link down to the full account in `howBuilt`. */
	readonly workflowHowBuiltLink: Locator;
	/** The section below the cards on how every project here is built. */
	readonly howBuilt: Locator;
	/** The link in that section to the Agent Skills Kit case study. */
	readonly howBuiltKitLink: Locator;

	constructor(page: Page) {
		super(page);
		this.projectCards = this.main.getByRole('article');
		this.projectTitleLinks = this.projectCards.getByRole('heading').getByRole('link');
		this.workflow = this.main.getByRole('region', { name: "Every project's workflow" });
		this.workflowSteps = this.workflow.getByRole('listitem');
		this.workflowHowBuiltLink = this.workflow.getByRole('link', { name: 'How these projects are built' });
		this.howBuilt = this.main.getByRole('region', { name: 'How these projects are built' });
		this.howBuiltKitLink = this.howBuilt.getByRole('link', { name: 'Agent Skills Kit' });
	}

	async open(): Promise<Response | null> {
		return this.goto(ProjectsPage.path);
	}

	/** The title link of the card for `title`. */
	projectLink(title: string): Locator {
		return this.projectCards.getByRole('heading').getByRole('link', { name: title, exact: true });
	}

	/** Follows the workflow panel's link down to the full account. */
	async openHowBuiltFromWorkflow(): Promise<void> {
		await this.workflowHowBuiltLink.click();
	}

	async openProject(title: string): Promise<void> {
		await this.projectLink(title).click();
	}

	/** The card for `title` (an `article`), found by its title link. */
	projectCard(title: string): Locator {
		// `has` matches relative to each card, so the inner locator starts from the page.
		return this.projectCards.filter({
			has: this.page.getByRole('heading').getByRole('link', { name: title, exact: true }),
		});
	}

	/** The screenshot on the card for `title`, found by its alt text. */
	cardCover(title: string, alt: string): Locator {
		return this.projectCard(title).getByRole('img', { name: alt, exact: true });
	}

	/**
	 * The status badge beside the title on the card for `title`. A test id: the badge is a
	 * word in a box, with no role or label of its own to find it by.
	 */
	cardStatus(title: string): Locator {
		return this.projectCard(title).getByTestId('card-status');
	}

	/** The topic tags on the card for `title`, in page order. The status isn't one of them. */
	cardTags(title: string): Locator {
		return this.projectCard(title).getByRole('list', { name: 'Tags' }).getByRole('listitem');
	}

	/** The key figures on the card for `title`, in page order. None when the study has none. */
	cardFigures(title: string): Locator {
		return this.projectCard(title).getByRole('list', { name: 'Key figures' }).getByRole('listitem');
	}

	/**
	 * Clicks the middle of the card (its summary and tags), not the title: the whole card
	 * is the click target. A real click, so it lands on whatever covers that point.
	 */
	async clickProjectCard(title: string): Promise<void> {
		await this.projectCard(title).click();
	}
}
