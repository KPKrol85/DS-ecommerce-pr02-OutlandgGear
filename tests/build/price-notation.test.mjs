/**
 * Contract tests for the displayed price notation. Prices reach the page three
 * ways: static HTML, the build prerender, and client-side rendering. All of them
 * must show the formatCurrency output, including its non-breaking spaces.
 */
import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

import { formatCurrency } from "../../js/modules/currency.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const readSource = (name) => fs.readFile(path.join(ROOT, name), "utf8");
const readPriceText = (html) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/[ \n]+/g, " ")
    .replace(/&nbsp;/g, "\u00a0")
    .replace(/^ | $/g, "");

describe("formatCurrency", () => {
  for (const { name, args, expected } of [
    { name: "a whole amount", args: [139], expected: "139\u00a0zł" },
    { name: "a fractional amount", args: [129.99], expected: "129,99\u00a0zł" },
    { name: "zero", args: [0], expected: "0\u00a0zł" },
    { name: "a grouped amount", args: [12162], expected: "12\u00a0162\u00a0zł" },
    { name: "a given currency", args: [139, "EUR"], expected: "139\u00a0€" },
  ]) {
    it(`formats ${name}`, () => {
      assert.equal(formatCurrency(...args), expected);
    });
  }
});

describe("browser price formatting", () => {
  let browserModules;

  before(async () => {
    // Load the browser .js modules as ESM without relying on Node's module detection.
    const bundle = await build({
      stdin: {
        contents: `
          export { formatCurrency } from "./js/utils.js";
          export { calculateCartTotals, formatCartTotals } from "./js/modules/cart.js";
        `,
        resolveDir: ROOT,
      },
      bundle: true,
      format: "esm",
      target: ["es2020"],
      write: false,
    });
    const moduleSource = Buffer.from(bundle.outputFiles[0].text).toString("base64");
    browserModules = await import(`data:text/javascript;base64,${moduleSource}`);
  });

  it("keeps formatCurrency available through js/utils.js", () => {
    for (const amount of [0, 139, 129.99, 12162]) {
      assert.equal(browserModules.formatCurrency(amount), formatCurrency(amount));
    }
  });

  it("formats free and paid delivery like the other cart totals", () => {
    const { calculateCartTotals, formatCartTotals } = browserModules;

    assert.deepEqual(formatCartTotals(calculateCartTotals([{ price: 899, qty: 1 }])), {
      subtotal: "899\u00a0zł",
      delivery: "0\u00a0zł",
      total: "899\u00a0zł",
    });
    assert.deepEqual(formatCartTotals(calculateCartTotals([{ price: 139, qty: 1 }])), {
      subtotal: "139\u00a0zł",
      delivery: "24\u00a0zł",
      total: "163\u00a0zł",
    });
  });
});

describe("static price markup", () => {
  it("writes every amount with a non-breaking space and zł", async () => {
    const pages = (await fs.readdir(ROOT)).filter((name) => name.endsWith(".html"));
    const amounts = [];
    for (const page of pages) {
      const html = await readSource(page);
      for (const [text] of html.matchAll(/\d(?:\s|&nbsp;)*(?:PLN|zł)(?!\p{L})/gu)) {
        assert.match(text, /^\d&nbsp;zł$/, `Price notation in ${page}`);
        amounts.push(text);
      }
    }

    assert.ok(amounts.length > 0, "No static prices found");
  });

  it("shows homepage card prices exactly as the catalog renders them", async () => {
    const products = JSON.parse(await readSource("data/products.json"));
    const cards = Array.from(
      (await readSource("index.html")).matchAll(
        /<div class="product-card__price">([\s\S]*?)<\/div>[\s\S]*?href="\/produkt\/([^/"]+)\/"/g,
      ),
      ([, price, slug]) => ({ slug, price: readPriceText(price) }),
    );

    assert.equal(cards.length, 4);
    for (const { slug, price } of cards) {
      const product = products.find((item) => item.slug === slug);
      assert.ok(product, `Unknown homepage product: ${slug}`);
      assert.equal(
        price,
        [product.price, product.oldPrice]
          .filter(Boolean)
          .map((amount) => formatCurrency(amount, product.currency))
          .join(" "),
        `Homepage price of ${slug}`,
      );
    }
  });
});
