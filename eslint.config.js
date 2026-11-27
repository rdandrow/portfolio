// @ts-check
import { defineConfig } from 'eslint/config';
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

// Scoped to the Playwright suite for now. Build order step 10 extends linting (and adds
// Prettier) to the rest of the repo, including .astro files.

// Hand-rolled sleeps (`await new Promise((r) => setTimeout(r, 500))`) slip past
// playwright/no-wait-for-timeout, so ban the timer calls themselves in the e2e suite.
const hardWaits = [
	{
		selector: "CallExpression[callee.name=/^set(Timeout|Interval)$/]",
		message: 'No hard waits: rely on auto-waiting, web-first assertions, or expect.poll.',
	},
];

// Locator-building calls (`x.locator(...)`, `x.getByRole(...)`, ...) on any object.
const locatorCall =
	"CallExpression[callee.type='MemberExpression'][callee.property.name=/^(locator|getBy(Role|Text|Label|Placeholder|AltText|Title|TestId))$/]";

export default defineConfig(
	{ ignores: ['dist/', '.astro/', 'node_modules/', 'coverage/', '.lighthouseci/', 'playwright-report/', 'test-results/'] },
	{
		files: ['tests/e2e/**/*.ts'],
		extends: [tseslint.configs.base, playwright.configs['flat/recommended']],
		languageOptions: {
			parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
		},
		rules: {
			// Missing `await` on a Playwright call is the most common source of flaky tests.
			'@typescript-eslint/no-floating-promises': 'error',
			'@typescript-eslint/await-thenable': 'error',
			'playwright/missing-playwright-await': 'error',
			// No hard waits or legacy waiting APIs: rely on auto-waiting and web-first assertions.
			'playwright/no-wait-for-timeout': 'error',
			'playwright/no-wait-for-selector': 'error',
			'playwright/no-wait-for-navigation': 'error',
			'playwright/no-networkidle': 'error',
			'playwright/prefer-web-first-assertions': 'error',
			'playwright/no-element-handle': 'error',
			'playwright/no-eval': 'error',
			'playwright/no-force-option': 'error',
			'playwright/no-page-pause': 'error',
			'playwright/no-focused-test': 'error',
			'playwright/no-skipped-test': 'error',
			'playwright/no-useless-await': 'error',
			// Loops that generate one test per route are intentional; `for` inside a test
			// body over static data is fine too.
			'playwright/no-conditional-in-test': 'off',
			'no-restricted-syntax': ['error', ...hardWaits],
		},
	},
	{
		// Page objects and support helpers expose locators, actions, and queries; assertions
		// live in specs.
		files: ['tests/e2e/pages/**/*.ts', 'tests/e2e/support/**/*.ts'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					paths: [
						{
							name: '@playwright/test',
							importNames: ['expect'],
							message: 'Keep assertions in specs; page objects expose locators, actions, and queries.',
						},
					],
				},
			],
		},
	},
	{
		// Specs get locators only from page objects (tests/e2e/pages) and import
		// `test`/`expect` from ./fixtures so page objects arrive as fixtures.
		files: ['tests/e2e/**/*.spec.ts'],
		rules: {
			// Matches on any receiver (`page`, `sitePage.main`, a renamed variable), not just
			// an identifier called `page`.
			// Repeats hardWaits: a later config's options replace an earlier one's for the same rule.
			'no-restricted-syntax': [
				'error',
				...hardWaits,
				{
					selector: locatorCall,
					message: 'Define locators in a page object under tests/e2e/pages, not in specs.',
				},
				{
					// Raw DOM queries and input devices bypass page objects just like raw locators.
					selector:
						"CallExpression[callee.property.name=/^(evaluate|evaluateAll|evaluateHandle|\\$eval|\\$\\$eval)$/], MemberExpression[property.name=/^(keyboard|mouse|touchscreen)$/]",
					message: 'Put DOM queries and keyboard/mouse actions in a page object method, not in specs.',
				},
			],
			'no-restricted-imports': [
				'error',
				{
					paths: [
						{
							name: '@playwright/test',
							importNames: ['test', 'expect'],
							message: "Import { test, expect } from './fixtures' to get page object fixtures.",
						},
					],
				},
			],
		},
	},
);
