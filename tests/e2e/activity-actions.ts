import type { Page } from "@playwright/test";

/** Edit and delete live in the "..." menu of each activity, on phones and computers. */
export async function activityAction(page: Page, action: "Editar" | "Excluir", name = "") {
  await page.getByRole("button", { name: `Mais ações: ${name}` }).first().click();
  await page.getByRole("menuitem", { name: action, exact: true }).click();
}
