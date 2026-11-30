/** The decision brief in a real browser: layout that jsdom cannot measure. */

import { expect, type Locator, test } from "@playwright/test";

/** How far each option card's strength meter sits below the card's top, in px. */
function meterOffsets(options: Locator): Promise<number[]> {
	return options.evaluateAll((cards) =>
		cards.map((card) => {
			const meter = card.querySelector("[data-meter]");
			const top = card.getBoundingClientRect().top;
			return Math.round((meter?.getBoundingClientRect().top ?? top) - top);
		}),
	);
}

test("every option card shows its strength in the same place, whatever its name's length", async ({
	page,
}) => {
	test.setTimeout(240_000);
	await page.setViewportSize({ width: 1366, height: 768 });
	await page.goto("/projects/new");
	await page.getByLabel("Project name").fill("Option cards line up");
	await page.getByRole("button", { name: "Create project" }).click();
	await page.waitForURL(/\/p\/[^/]+$/);
	await page
		.getByRole("textbox", { name: "Start a review" })
		.fill("Do cash transfers improve food security in humanitarian settings?");
	await page.keyboard.press("Enter");
	await page.getByRole("button", { name: "Skip all and draft now" }).click();
	await page
		.getByRole("button", { name: "Accept and search" })
		.click({ timeout: 60_000 });
	await page
		.getByRole("link", { name: "Open brief" })
		.first()
		.click({ timeout: 180_000 });
	const options = page
		.getByRole("region", { name: "Options" })
		.getByRole("article");
	await expect(options.first()).toBeVisible({ timeout: 30_000 });
	// The demo model's names are short; a real brief's can fill a line.
	await options
		.first()
		.getByRole("heading")
		.evaluate((heading) => {
			heading.textContent =
				"Unconditional multipurpose cash transfers by mobile money";
		});

	for (const width of [1366, 1024, 900, 768, 360]) {
		await page.setViewportSize({ width, height: 768 });
		await page.waitForTimeout(300);
		const offsets = await meterOffsets(options);
		expect(offsets.length, `at ${width} px wide`).toBeGreaterThan(1);
		expect(new Set(offsets).size, `${offsets} at ${width} px wide`).toBe(1);
	}
});
