import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();
await page.goto("http://localhost:3001");
await page.screenshot({
  path: "docs/screenshots/welcome-desktop.png",
  fullPage: true,
});
await page.getByRole("button", { name: "Create account" }).click();
await page
  .getByLabel("Email", { exact: true })
  .fill(`visual-${crypto.randomUUID()}@example.com`);
await page
  .getByLabel("Password", { exact: true })
  .fill("visual testing password 123");
await page.getByRole("button", { name: "Create account", exact: true }).click();
await page.getByRole("button", { name: "I’ve saved it" }).click();
const names = [
  "Tesco Clubcard",
  "dm active beauty",
  "IKEA Family",
  "BILLA Bonus",
  "Kaufland Card",
];
const colors = ["sky", "rose", "sand", "peach", "sage"];
await page.evaluate(
  async ({ names, colors }) => {
    const changes = names.map((name, i) => {
      const id = crypto.randomUUID();
      return {
        id,
        baseRev: 0,
        opId: crypto.randomUUID(),
        deleted: false,
        card: {
          id,
          name,
          color: colors[i],
          value: `00001234567${i}`,
          format: "Code128",
          favorite: i === 0,
          notes: "Synthetic example for visual testing; not a real membership.",
        },
      };
    });
    const me = await fetch("/api/me").then((r) => r.json());
    await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Pocket-Client": "1" },
      body: JSON.stringify({ userId: me.user.id, changes }),
    });
  },
  { names, colors },
);
await page.getByRole("button", { name: /All cards synced|Syncing/ }).click();
await page.getByRole("button", { name: "Open Tesco Clubcard" }).waitFor();
await page.screenshot({
  path: "docs/screenshots/wallet-desktop.png",
  fullPage: true,
});
console.log(
  "Wallet accessibility:",
  JSON.stringify(
    (await new AxeBuilder({ page }).analyze()).violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => ({ html: n.html, summary: n.failureSummary })),
    })),
  ),
);
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({
  path: "docs/screenshots/wallet-iphone.png",
  fullPage: true,
});
await page.getByRole("button", { name: "Open Tesco Clubcard" }).click();
await page.screenshot({
  path: "docs/screenshots/checkout-iphone.png",
  fullPage: true,
});
console.log(
  "Checkout accessibility:",
  JSON.stringify(
    (await new AxeBuilder({ page }).analyze()).violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => ({ html: n.html, summary: n.failureSummary })),
    })),
  ),
);
await page.getByRole("button", { name: "Enlarge barcode" }).click();
await page.screenshot({
  path: "docs/screenshots/checkout-expanded-iphone.png",
  fullPage: true,
});
await browser.close();
