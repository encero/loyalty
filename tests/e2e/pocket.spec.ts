import { test, expect, type Page } from "@playwright/test";
import bwip from "bwip-js/node";
const password = "pocket testing password 123";
async function signup(page: Page) {
  const email = `test-${crypto.randomUUID()}@example.com`;
  await page.goto("/");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await page.getByRole("button", { name: "I’ve saved it" }).click();
  await expect(page.getByRole("heading", { name: "Your cards" })).toBeVisible();
  await expect(page.getByText("Available offline")).toBeVisible();
  return email;
}
async function login(page: Page, email: string) {
  await page.goto("/");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your cards" })).toBeVisible();
}
async function add(
  page: Page,
  name = "Tesco Clubcard",
  value = "001234567890",
) {
  await page.getByRole("button", { name: "Add a card", exact: true }).click();
  await page.getByRole("button", { name: /Enter manually/ }).click();
  await page.getByLabel("Card name").fill(name);
  await page.getByLabel("Card number or code").fill(value);
  await page.getByRole("button", { name: "Add card", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "Show this code at checkout",
  );
}
async function close(page: Page) {
  await page.getByRole("button", { name: "Close", exact: true }).click();
}
async function synced(page: Page) {
  await expect(
    page.getByRole("button", { name: "All cards synced", exact: true }),
  ).toBeVisible();
}
test("one-tap checkout, favorites, search, edit, delete and responsive layout", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await signup(page);
  await add(page);
  await expect(
    page.getByRole("img", { name: "Code 128 for Tesco Clubcard" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Favorite", exact: true }).click();
  await close(page);
  await page.getByRole("button", { name: "Open Tesco Clubcard" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Card name").fill("Tesco Everyday");
  await page.getByRole("button", { name: "Save changes" }).click();
  await close(page);
  await page.getByLabel("Search cards").fill("no such store");
  await expect(
    page.getByRole("heading", { name: "No cards found" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await page.getByRole("button", { name: "Open Tesco Everyday" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete card", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "No cards yet" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  expect(errors).toEqual([]);
});
test("offline cold reload, new card, screenshot decoding, and reconnect sync to a second device", async ({
  page,
  context,
  browser,
  browserName,
  request,
}) => {
  const email = await signup(page);
  await add(page);
  await close(page);
  await synced(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  const network = async (offline: boolean) => {
    if (browserName === "webkit")
      await request.post("/__test/network", { data: { offline } });
    else await context.setOffline(offline);
  };
  try {
    await network(true);
    await page.reload();
    await page.getByRole("button", { name: "Open Tesco Clubcard" }).click();
    await expect(
      page.getByRole("img", { name: "Code 128 for Tesco Clubcard" }),
    ).toBeVisible();
    await close(page);
    await add(page, "Offline card", "00000111");
    await close(page);
    await page.getByRole("button", { name: "Add a card", exact: true }).click();
    const png = await bwip.toBuffer({
      bcid: "qrcode",
      text: "00001234567890",
      scale: 5,
      padding: 15,
      backgroundcolor: "FFFFFF",
    });
    await page
      .getByLabel("Import card image")
      .setInputFiles({ name: "card.png", mimeType: "image/png", buffer: png });
    await expect(page.getByText("Code detected · QR code")).toBeVisible();
    await page.getByLabel("Card name").fill("Photo card");
    await page.getByRole("button", { name: "Add card", exact: true }).click();
    await close(page);
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Open Photo card" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Open Offline card" }),
    ).toBeVisible();
    await network(false);
    await page
      .getByRole("button", { name: /waiting|offline|synced|Syncing|attention/ })
      .first()
      .click();
    await synced(page);
    const second = await browser.newContext();
    try {
      const other = await second.newPage();
      await login(other, email);
      await expect(
        other.getByRole("button", { name: "Open Photo card" }),
      ).toBeVisible();
      await expect(
        other.getByRole("button", { name: "Open Offline card" }),
      ).toBeVisible();
    } finally {
      await second.close();
    }
  } finally {
    await network(false);
  }
});
test("share copy, duplicate prevention, export and restore, account data cleared on signout", async ({
  page,
  browser,
}) => {
  await signup(page);
  await add(page);
  await page.evaluate(() => {
    Object.defineProperty(navigator, "share", {
      value: undefined,
      configurable: true,
    });
  });
  await page.getByRole("button", { name: "Share", exact: true }).click();
  const link = await page.getByLabel("Card share link").inputValue();
  await close(page);
  await synced(page);
  const second = await browser.newContext();
  try {
    const other = await second.newPage();
    await signup(other);
    await other.goto(link);
    await other.getByRole("button", { name: "Import this card" }).click();
    await other.getByRole("button", { name: "Open Tesco Clubcard" }).click();
    await close(other);
    await other.goto(link);
    await other.getByRole("button", { name: "Import this card" }).click();
    await expect(other.getByText("This card is already saved")).toBeVisible();
    await close(other);
    await expect(
      other.getByRole("button", { name: "Open Tesco Clubcard" }),
    ).toHaveCount(1);
  } finally {
    await second.close();
  }
  await page.getByRole("button", { name: "Open settings" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export backup/ }).click();
  const download = await downloadPromise;
  const backupPath = await download.path();
  expect(backupPath).toBeTruthy();
  await page.getByLabel("Import backup file").setInputFiles(backupPath!);
  await expect(
    page.getByText("Imported 0 cards. Existing cards were kept."),
  ).toBeVisible();
  await page.getByRole("button", { name: /Sign out/ }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await signup(page);
  await expect(
    page.getByRole("button", { name: "Open Tesco Clubcard" }),
  ).toHaveCount(0);
});
test("simultaneous offline edits preserve both versions", async ({
  page,
  context,
  browser,
  browserName,
  request,
}) => {
  const email = await signup(page);
  await add(page);
  await close(page);
  await synced(page);
  const session = (await context.cookies()).find(
    (c) => c.name === "pocket_session",
  )!.value;
  const network = async (offline: boolean) => {
    if (browserName === "webkit")
      await request.post("/__test/network", { data: { offline, session } });
    else await context.setOffline(offline);
  };
  const second = await browser.newContext();
  try {
    const other = await second.newPage();
    await login(other, email);
    await expect(
      other.getByRole("button", { name: "Open Tesco Clubcard" }),
    ).toBeVisible();
    await network(true);
    await page.getByRole("button", { name: "Open Tesco Clubcard" }).click();
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await page.getByLabel("Card name").fill("Offline edit");
    await page.getByRole("button", { name: "Save changes" }).click();
    await close(page);
    await other.getByRole("button", { name: "Open Tesco Clubcard" }).click();
    await other.getByRole("button", { name: "Edit", exact: true }).click();
    await other.getByLabel("Card name").fill("Online edit");
    await other.getByRole("button", { name: "Save changes" }).click();
    await close(other);
    await synced(other);
    await network(false);
    await page
      .getByRole("button", { name: /attention|waiting|synced|offline/ })
      .first()
      .click();
    await expect(
      page.getByRole("button", { name: "Open Online edit", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: "Open Offline edit (conflict copy)",
        exact: true,
      }),
    ).toBeVisible();
  } finally {
    await network(false);
    await second.close();
  }
});
test("invalid codes, blank photos, camera denial, malformed share and backup errors", async ({
  page,
}) => {
  await signup(page);
  await page.getByRole("button", { name: "Add a card", exact: true }).click();
  await page.getByRole("button", { name: /Enter manually/ }).click();
  await page.getByLabel("Card name").fill("Invalid EAN");
  await page.getByLabel("Barcode format").selectOption("EAN13");
  await page.getByLabel("Card number or code").fill("1234567890123");
  await page.getByRole("button", { name: "Add card", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("check digit");
  await close(page);
  await page.getByRole("button", { name: "Add a card", exact: true }).click();
  await page.evaluate(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: () =>
        Promise.reject(new DOMException("Denied", "NotAllowedError")),
      configurable: true,
    });
  });
  await page.getByRole("button", { name: /Scan a card/ }).click();
  await expect(page.getByRole("alert")).toContainText("permission was denied");
  await page.getByLabel("Import card image").setInputFiles({
    name: "bad.png",
    mimeType: "image/png",
    buffer: Buffer.from("not an image"),
  });
  await expect(page.getByRole("alert")).toContainText("could not be opened");
  await close(page);
  await page.goto("/#import=broken");
  await expect(page.getByRole("alert")).toContainText("damaged or unsupported");
  await close(page);
  await page.getByRole("button", { name: "Open settings" }).click();
  await page.getByLabel("Import backup file").setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":1,"cards":[{}]}'),
  });
  await expect(page.getByRole("alert")).toContainText(
    "not a valid Pocket backup",
  );
});

test("camera stream decodes repeated frames and stops after accepting a card", async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === "webkit",
    "WebKit Linux has no canvas captureStream; physical camera check is documented.",
  );
  await signup(page);
  const png = await bwip.toBuffer({
    bcid: "code128",
    text: "000000987654",
    scale: 4,
    height: 25,
    padding: 20,
    backgroundcolor: "FFFFFF",
  });
  await page.evaluate(
    async (data) => {
      const image = new Image();
      image.src = data;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      canvas.getContext("2d")!.drawImage(image, 0, 0);
      const stream = canvas.captureStream(10);
      (window as unknown as { testCamera: MediaStream }).testCamera = stream;
      Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
        value: async () => stream,
        configurable: true,
      });
      Object.defineProperty(navigator.mediaDevices, "enumerateDevices", {
        value: async () => [],
        configurable: true,
      });
    },
    "data:image/png;base64," + png.toString("base64"),
  );
  await page.getByRole("button", { name: "Add a card", exact: true }).click();
  await page.getByRole("button", { name: /Scan a card/ }).click();
  await expect(page.getByText("Code detected · Code 128")).toBeVisible();
  await expect(page.getByLabel("Card number or code")).toHaveValue(
    "000000987654",
  );
  expect(
    await page.evaluate(() =>
      (window as unknown as { testCamera: MediaStream }).testCamera
        .getTracks()
        .every((t) => t.readyState === "ended"),
    ),
  ).toBeTruthy();
});

test("GS1-128 Clubcard scan keeps the application identifier", async ({
  page,
}) => {
  await signup(page);
  const value = "(91)634004123456789012";
  const png = await bwip.toBuffer({
    bcid: "gs1-128",
    text: value,
    scale: 4,
    height: 25,
    padding: 20,
    backgroundcolor: "FFFFFF",
  });
  await page.getByRole("button", { name: "Add a card", exact: true }).click();
  await page
    .getByLabel("Import card image")
    .setInputFiles({
      name: "clubcard.png",
      mimeType: "image/png",
      buffer: png,
    });
  await expect(page.getByText("Code detected · GS1-128")).toBeVisible();
  await expect(page.getByLabel("Card number or code")).toHaveValue(value);
  await page.getByLabel("Card name").fill("Tesco Clubcard");
  await page.getByRole("button", { name: "Add card", exact: true }).click();
  await expect(
    page.getByRole("img", { name: "GS1-128 for Tesco Clubcard" }),
  ).toBeVisible();
});

test("a lost sync acknowledgement retries without duplicating the card", async ({
  page,
  request,
}) => {
  await signup(page);
  await synced(page);
  await request.post("/__test/drop-sync");
  await add(page, "Retry card", "00009876");
  await close(page);
  await expect(
    page.getByText(
      "The connection interrupted the sync acknowledgement. Please retry.",
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await synced(page);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Open Retry card" }),
  ).toHaveCount(1);
});

test("multiple codes in a screenshot require explicit selection", async ({
  page,
}) => {
  await signup(page);
  const sharp = (await import("sharp")).default;
  const first = await bwip.toBuffer({
    bcid: "qrcode",
    text: "00001111",
    scale: 5,
    padding: 20,
    backgroundcolor: "FFFFFF",
  });
  const second = await bwip.toBuffer({
    bcid: "qrcode",
    text: "00002222",
    scale: 5,
    padding: 20,
    backgroundcolor: "FFFFFF",
  });
  const metadata = await sharp(first).metadata();
  const width = metadata.width!,
    height = metadata.height!;
  const png = await sharp({
    create: { width: width * 2 + 40, height, channels: 4, background: "#fff" },
  })
    .composite([
      { input: first, left: 0, top: 0 },
      { input: second, left: width + 40, top: 0 },
    ])
    .png()
    .toBuffer();
  await page.getByRole("button", { name: "Add a card", exact: true }).click();
  await page.getByLabel("Import card image").setInputFiles({
    name: "two-codes.png",
    mimeType: "image/png",
    buffer: png,
  });
  await expect(page.getByText("Choose the code for your card")).toBeVisible();
  await page.locator("button.result").filter({ hasText: "00002222" }).click();
  await expect(page.getByLabel("Card number or code")).toHaveValue("00002222");
});
