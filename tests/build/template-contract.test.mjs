/**
 * Contract tests for detail routing, prerender transforms, and travel-kit
 * product references against the real catalog and page templates.
 *
 * The unit tests in html-transforms.test.mjs prove each transform works on
 * markup shaped the way the transform expects. They cannot catch the failure
 * that actually happened in this project: a regex that still worked in
 * isolation but stopped matching `product.html` / `travel-kits.html` after those
 * files were reformatted. The build kept exiting 0 and shipped corrupted
 * output.
 *
 * These tests run the real prerender transforms over the real templates and
 * assert on the result, so a pattern that stops matching fails the suite.
 */
import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inspect } from "node:util";
import { build } from "esbuild";

import {
  applyProductPrerender,
  applyTravelKitPrerender,
  buildPrerenderedDetailPages,
} from "../../scripts/build-dist.mjs";
import {
  INDEXABLE_PAGE_PATHS,
  SEO_ORIGIN,
  buildProductPath,
  buildSitemapXml,
  buildTravelKitPath,
} from "../../scripts/seo-config.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const readTemplate = (name) => fs.readFile(path.join(ROOT, name), "utf8");
const readSitemapUrls = (xml) =>
  Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => url);
const readTagText = (html) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();

// Text stays HTML-escaped so assertions also prove the transform escaped it.
const readBreadcrumbItems = (html) => {
  const list = html.match(/<ol class="breadcrumbs__list">([\s\S]*?)<\/ol>/)?.[1] ?? "";
  return Array.from(
    list.matchAll(/<li\b([^>]*)>([\s\S]*?)<\/li>/g),
    ([, attrs, body]) => ({
      text: readTagText(body),
      href: body.match(/\shref="([^"]*)"/)?.[1] ?? null,
      hidden: /\shidden\b/.test(attrs),
      current: /aria-current="page"/.test(body),
    }),
  );
};

const readRelatedCategoryLink = (html) => {
  const link = html.match(
    /<a\b([^>]*\sdata-related-category-link\b[^>]*)>([\s\S]*?)<\/a/,
  );
  return (
    link && { href: link[1].match(/\shref="([^"]*)"/)?.[1], text: readTagText(link[2]) }
  );
};

// The header's category navigation is the URL convention product pages follow.
const readHeaderCategoryHrefs = (headerHtml) => {
  const hrefsByCategory = new Map();
  for (const [, href, body] of headerHtml.matchAll(
    /<a\b[^>]*\shref="(catalog\.html\?category=[^"]*)"[^>]*>([\s\S]*?)<\/a/g,
  )) {
    const category = readTagText(body);
    const knownHref = hrefsByCategory.get(category);
    assert.ok(
      !knownHref || knownHref === href,
      `Header links ${category} inconsistently`,
    );
    hrefsByCategory.set(category, href);
  }
  return hrefsByCategory;
};

const assertTravelKitProductReferences = (travelKits, products) => {
  const catalogIds = products.map((product) => product?.id);

  for (const { slug, productIds } of travelKits) {
    const kit = `Travel kit ${inspect(slug)}`;
    assert.ok(
      Array.isArray(productIds),
      `${kit} must have a productIds array, received ${inspect(productIds)}`,
    );
    assert.ok(productIds.length > 0, `${kit} must have nonempty productIds, received []`);

    const seenIds = new Set();
    for (const id of productIds) {
      const reference = `${kit} productIds entry ${inspect(id)}`;
      assert.ok(Number.isInteger(id), `${reference} must be an integer number`);
      assert.ok(!seenIds.has(id), `${reference} is duplicated`);
      seenIds.add(id);

      // Keep every raw ID that would become this number in the browser.
      const matchingIds = catalogIds.filter((catalogId) => Number(catalogId) === id);
      assert.ok(matchingIds.length > 0, `${reference} has no matching catalog product`);
      assert.ok(
        matchingIds.length === 1,
        `${reference} is ambiguous, matching catalog IDs ${inspect(matchingIds)}`,
      );
      assert.ok(
        matchingIds[0] === id,
        `${reference} requires a numeric catalog ID, found ${inspect(matchingIds[0])}`,
      );
    }
  }
};

const PRODUCT = {
  id: 4242,
  slug: "contract-test-product",
  name: "Contract Test Backpack",
  category: "Plecaki",
  subcategory: "Plecaki trekkingowe",
  shortDescription: "Plecak uzyty w tescie kontraktowym.",
  price: 599,
  oldPrice: 699,
  currency: "PLN",
  stockStatus: "Dostepny",
  rating: 4.7,
  reviewsCount: 88,
  imageAlt: "Alt tekst z testu kontraktowego",
  images: [
    "assets/img/products/contract-test-01.webp",
    "assets/img/products/contract-test-02.webp",
    "assets/img/products/contract-test-03.webp",
  ],
  highlights: ["Lekka konstrukcja", "Wodoodporny materiał"],
  specs: { Pojemnosc: "55 l", Waga: "1,4 kg" },
};

const TRAVEL_KIT = {
  slug: "contract-test-kit",
  title: "Contract Test Kit",
  label: "Test",
  eyebrow: "Outland Gear Travel Kits",
  description: "Komplet uzyty w tescie kontraktowym.",
  duration: "3 dni",
  heroImage: "assets/img/kits/contract-test.webp",
  heroAlt: "Zdjecie kompletu testowego",
  meta: ["3 dni", "2 osoby"],
  supportTitle: "Wsparcie",
  supportText: "Tekst wsparcia.",
  highlights: ["Kompaktowy", "Sprawdzony"],
  productIds: [PRODUCT.id],
  ctaQuery: "plecak",
  ctaLabel: "Przejdz do katalogu",
  secondaryCtaHref: "index.html#travel-kits",
  secondaryCtaLabel: "Wroc do zestawow",
};

describe("product.html prerender contract", () => {
  it("marks the page root as prerendered", async () => {
    const result = applyProductPrerender(await readTemplate("product.html"), PRODUCT);
    assert.match(result, /data-prerendered="true"/);
  });

  it("injects a base href so nested routes resolve their assets", async () => {
    const result = applyProductPrerender(await readTemplate("product.html"), PRODUCT);
    assert.match(result, /<base href="\/" \/>/);
  });

  it("writes the product name into the heading and breadcrumb", async () => {
    const result = applyProductPrerender(await readTemplate("product.html"), PRODUCT);

    assert.match(result, /<h1 data-product-title>Contract Test Backpack<\/h1>/);
    assert.match(result, /aria-current="page"\s*>Contract Test Backpack</);
  });

  it("links the product's category between the catalog and the product", async () => {
    const result = applyProductPrerender(await readTemplate("product.html"), PRODUCT);

    assert.deepEqual(readBreadcrumbItems(result), [
      { text: "Strona główna", href: "index.html", hidden: false, current: false },
      { text: "Katalog", href: "catalog.html", hidden: false, current: false },
      {
        text: "Plecaki",
        href: "catalog.html?category=Plecaki",
        hidden: false,
        current: false,
      },
      { text: "Contract Test Backpack", href: null, hidden: false, current: true },
    ]);
  });

  it("points the related products link to the same category URL", async () => {
    const result = applyProductPrerender(await readTemplate("product.html"), PRODUCT);

    assert.deepEqual(readRelatedCategoryLink(result), {
      href: "catalog.html?category=Plecaki",
      text: "Zobacz więcej",
    });
  });

  it("encodes the category URL and escapes the category text", async () => {
    const category = 'Śpiwory & "maty" <zimowe>';
    const result = applyProductPrerender(await readTemplate("product.html"), {
      ...PRODUCT,
      category,
    });
    const categoryHref = `catalog.html?category=${encodeURIComponent(category)}`;
    const categoryItem = readBreadcrumbItems(result)[2];

    assert.equal(
      categoryHref,
      "catalog.html?category=%C5%9Apiwory%20%26%20%22maty%22%20%3Czimowe%3E",
    );
    assert.equal(categoryItem.href, categoryHref);
    assert.equal(categoryItem.text, "Śpiwory &amp; &quot;maty&quot; &lt;zimowe&gt;");
    assert.equal(readRelatedCategoryLink(result).href, categoryHref);
    assert.doesNotMatch(result, /<zimowe>/);
  });

  it("keeps the category crumb hidden and the catalog link without a category", async () => {
    const result = applyProductPrerender(await readTemplate("product.html"), {
      ...PRODUCT,
      category: " ",
    });
    const [, catalogItem, categoryItem, currentItem] = readBreadcrumbItems(result);

    assert.equal(catalogItem.href, "catalog.html");
    assert.equal(categoryItem.hidden, true);
    assert.equal(currentItem.text, "Contract Test Backpack");
    assert.equal(readRelatedCategoryLink(result).href, "catalog.html");
  });

  for (const hook of [
    "data-product-category-link",
    "data-product-breadcrumb-current",
    "data-related-category-link",
  ]) {
    it(`fails instead of shipping the placeholder when ${hook} is missing`, async () => {
      const template = (await readTemplate("product.html")).replace(` ${hook}`, "");

      assert.throws(() => applyProductPrerender(template, PRODUCT), {
        message: new RegExp(`Missing <\\w+ ${hook}>`),
      });
    });
  }

  it("writes price, stock, rating and description into the page", async () => {
    const result = applyProductPrerender(await readTemplate("product.html"), PRODUCT);

    assert.match(result, /data-product-price>599\u00a0zł<\/div>/);
    assert.match(result, /data-product-old-price>699\u00a0zł<\/div>/);
    assert.match(result, /Dostepny/);
    assert.match(result, /Ocena 4\.7/);
    assert.match(result, /Plecak uzyty w tescie kontraktowym\./);
  });

  it("formats a fractional price for display and keeps the offer price numeric", async () => {
    const result = applyProductPrerender(await readTemplate("product.html"), {
      ...PRODUCT,
      price: 129.5,
      oldPrice: undefined,
    });

    assert.match(result, /data-product-price>129,5\u00a0zł<\/div>/);
    assert.match(result, /data-product-old-price><\/div>/);
    assert.match(result, /"priceCurrency": "PLN",\s+"price": "129\.50"/);
  });

  it("leaves a malformed price blank", async () => {
    const result = applyProductPrerender(await readTemplate("product.html"), {
      ...PRODUCT,
      price: undefined,
    });

    assert.match(result, /data-product-price><\/div>/);
  });

  it("renders highlights and spec rows from the product data", async () => {
    const result = applyProductPrerender(await readTemplate("product.html"), PRODUCT);

    assert.match(result, /<li>Lekka konstrukcja<\/li>/);
    assert.match(result, /<th scope="row">Pojemnosc<\/th><td>55 l<\/td>/);
  });

  it("rewrites title, canonical and JSON-LD from the product data", async () => {
    const result = applyProductPrerender(await readTemplate("product.html"), PRODUCT);

    assert.match(result, /<title>Contract Test Backpack \| Plecaki \| Outland Gear/);
    // The templates write link tags one attribute per line, so this assertion
    // must tolerate whitespace between rel and href.
    assert.match(
      result,
      /rel="canonical"\s+href="[^"]*\/produkt\/contract-test-product\//,
    );
    assert.match(result, /"@type": "Product"/);
  });

  // Both patterns previously assumed single-space attribute separation
  // (`<img data-product-main`, `<button type="button" data-product-thumb`) and
  // silently stopped matching once product.html was reformatted to one
  // attribute per line. They now tolerate arbitrary whitespace.
  it("replaces the main gallery image with the product's own image", async () => {
    const result = applyProductPrerender(await readTemplate("product.html"), PRODUCT);

    assert.match(result, /assets\/img\/products\/contract-test-01\.webp/);
    assert.doesNotMatch(result, /data-product-main[^>]*product-placeholder/);
  });

  it("personalises the gallery thumbnails", async () => {
    const result = applyProductPrerender(await readTemplate("product.html"), PRODUCT);

    assert.match(result, /assets\/img\/products\/contract-test-02\.webp/);
    assert.match(result, /aria-label="Pokaz zdjecie 1 produktu Contract Test Backpack"/);
  });
});

describe("travel-kits.html prerender contract", () => {
  it("marks the page root as prerendered", async () => {
    const result = applyTravelKitPrerender(
      await readTemplate("travel-kits.html"),
      TRAVEL_KIT,
      [PRODUCT],
    );
    assert.match(result, /data-prerendered="true"/);
  });

  // The regression that shipped every kit page with its content hidden.
  it("strips the hidden attribute from the kit detail block", async () => {
    const result = applyTravelKitPrerender(
      await readTemplate("travel-kits.html"),
      TRAVEL_KIT,
      [PRODUCT],
    );

    assert.match(
      result,
      /<div class="kit-detail product-layout" data-kit-content>/,
      "kit detail block must not ship with a hidden attribute",
    );
    assert.doesNotMatch(result, /data-kit-content hidden>/);
  });

  it("strips the hidden attribute from the kit label", async () => {
    const result = applyTravelKitPrerender(
      await readTemplate("travel-kits.html"),
      TRAVEL_KIT,
      [PRODUCT],
    );

    assert.doesNotMatch(result, /data-kit-label hidden>/);
    assert.match(result, /data-kit-label>Test</);
  });

  it("writes the kit's own copy into the page", async () => {
    const result = applyTravelKitPrerender(
      await readTemplate("travel-kits.html"),
      TRAVEL_KIT,
      [PRODUCT],
    );

    assert.match(result, /data-kit-title>Contract Test Kit</);
    assert.match(result, /Komplet uzyty w tescie kontraktowym\./);
    assert.match(result, /<li>Kompaktowy<\/li>/);
  });

  it("renders the kit's meta tags as tinted chips, without empty ones", async () => {
    const result = applyTravelKitPrerender(
      await readTemplate("travel-kits.html"),
      { ...TRAVEL_KIT, meta: ["3 dni", "", "2 osoby & <pies>"] },
      [PRODUCT],
    );

    assert.equal(
      result.match(/<div class="kit-detail__meta" data-kit-meta>([\s\S]*?)<\/div>/)?.[1],
      '<span class="ui-chip ui-chip--tinted">3 dni</span>' +
        '<span class="ui-chip ui-chip--tinted">2 osoby &amp; &lt;pies&gt;</span>',
    );
  });

  it("renders the kit's matched product cards", async () => {
    const result = applyTravelKitPrerender(
      await readTemplate("travel-kits.html"),
      TRAVEL_KIT,
      [PRODUCT],
    );

    assert.match(result, /kit-product-card/);
    assert.match(result, /class="kit-product-card__price">599\u00a0zł<\/div>/);
    assert.match(result, /\/produkt\/contract-test-product\//);
    assert.match(result, /Contract Test Backpack/);
  });

  // Both CTA patterns previously required `" data-kit-primary-cta>` with the
  // closing bracket immediately after the attribute. Prettier writes the
  // anchor as `... data-kit-primary-cta\n  >` and splits the closing tag as
  // `</a\n  >`, so neither matched. Both now tolerate that formatting.
  it("rewrites the primary CTA to the kit's catalog query", async () => {
    const result = applyTravelKitPrerender(
      await readTemplate("travel-kits.html"),
      TRAVEL_KIT,
      [PRODUCT],
    );

    assert.match(result, /catalog\.html\?q=plecak/);
    assert.match(result, /Przejdz do katalogu/);
  });

  it("rewrites the secondary CTA to the kit's own target", async () => {
    const result = applyTravelKitPrerender(
      await readTemplate("travel-kits.html"),
      TRAVEL_KIT,
      [PRODUCT],
    );
    assert.match(result, /Wroc do zestawow/);
  });
});

describe("travel-kit product reference validation", () => {
  const slug = "fixture-kit";
  const products = [{ id: 101 }, { id: 102 }];
  const validKit = { slug, productIds: [101, 102] };

  it("accepts valid product references", () => {
    assertTravelKitProductReferences([validKit], products);
  });

  it("accepts a valid reference shared by two kits", () => {
    assertTravelKitProductReferences(
      [validKit, { slug: "another-kit", productIds: [101] }],
      products,
    );
  });

  const invalidCases = [
    {
      name: "rejects a missing productIds property",
      kitFields: {},
      message: "must have a productIds array, received undefined",
    },
    {
      name: "rejects a non-array productIds value",
      kitFields: { productIds: "101" },
      message: "must have a productIds array, received '101'",
    },
    {
      name: "rejects an empty productIds array",
      kitFields: { productIds: [] },
      message: "must have nonempty productIds, received []",
    },
    {
      name: "rejects duplicate references within a kit",
      kitFields: { productIds: [101, 101] },
      message: "productIds entry 101 is duplicated",
    },
    {
      name: "rejects a string reference",
      kitFields: { productIds: ["101"] },
      message: "productIds entry '101' must be an integer number",
    },
    {
      name: "rejects a fractional reference",
      kitFields: { productIds: [101.5] },
      message: "productIds entry 101.5 must be an integer number",
    },
    {
      name: "rejects a reference to a nonexistent product",
      kitFields: { productIds: [999] },
      message: "productIds entry 999 has no matching catalog product",
    },
    {
      name: "rejects duplicate numeric catalog IDs",
      catalog: [{ id: 101 }, { id: 101 }],
      message: "productIds entry 101 is ambiguous, matching catalog IDs [ 101, 101 ]",
    },
    {
      name: "rejects numeric-equivalent catalog IDs with different types",
      catalog: [{ id: 101 }, { id: "0101" }],
      message: "productIds entry 101 is ambiguous, matching catalog IDs [ 101, '0101' ]",
    },
    {
      name: "rejects a catalog match that exists only as a string ID",
      catalog: [{ id: "101" }],
      message: "productIds entry 101 requires a numeric catalog ID, found '101'",
    },
  ];

  for (const {
    name,
    kitFields = { productIds: [101] },
    catalog = products,
    message,
  } of invalidCases) {
    it(name, () => {
      assert.throws(
        () => assertTravelKitProductReferences([{ slug, ...kitFields }], catalog),
        { code: "ERR_ASSERTION", message: `Travel kit '${slug}' ${message}` },
      );
    });
  }
});

describe("detail route contract", () => {
  const slugWithSpecialCharacters = "Łódź / 50%?#";
  const encodedSlug = "%C5%81%C3%B3d%C5%BA%20%2F%2050%25%3F%23";
  const staticSitemapUrls = INDEXABLE_PAGE_PATHS.map(
    (pathname) => new URL(pathname, SEO_ORIGIN).href,
  );
  let browserRoutes;
  let catalog;
  let routeFamilies;

  before(async () => {
    const [productData, travelKitData, bundle] = await Promise.all([
      fs.readFile(path.join(ROOT, "data/products.json"), "utf8"),
      fs.readFile(path.join(ROOT, "data/travel-kits.json"), "utf8"),
      // Load the browser .js module as ESM without relying on Node's module detection.
      build({
        entryPoints: [path.join(ROOT, "js/modules/routes.js")],
        bundle: true,
        format: "esm",
        target: ["es2020"],
        write: false,
      }),
    ]);
    const moduleSource = Buffer.from(bundle.outputFiles[0].text).toString("base64");
    browserRoutes = await import(`data:text/javascript;base64,${moduleSource}`);
    catalog = {
      products: JSON.parse(productData),
      travelKits: JSON.parse(travelKitData),
    };
    routeFamilies = [
      {
        segment: "produkt",
        template: "product.html",
        items: catalog.products,
        buildUrl: browserRoutes.buildProductUrl,
        buildPath: buildProductPath,
        resolveSlug: browserRoutes.resolveProductSlug,
      },
      {
        segment: "komplety",
        template: "travel-kits.html",
        items: catalog.travelKits,
        buildUrl: browserRoutes.buildTravelKitUrl,
        buildPath: buildTravelKitPath,
        resolveSlug: browserRoutes.resolveTravelKitSlug,
      },
    ];
  });

  it("resolves every checked-in travel-kit product reference to one numeric catalog ID", () => {
    assertTravelKitProductReferences(catalog.travelKits, catalog.products);
  });

  it("keeps browser links, sitemap URLs and prerendered pages aligned for the full catalog", async () => {
    const pages = new Map();
    await buildPrerenderedDetailPages(
      catalog.products,
      catalog.travelKits,
      (relativePath, html) => {
        assert.ok(
          !pages.has(relativePath),
          `Duplicate prerender output: ${relativePath}`,
        );
        pages.set(relativePath, html);
      },
    );

    const expectedDetailUrls = [];
    for (const { segment, items, buildUrl, buildPath } of routeFamilies) {
      for (const { slug } of items) {
        const pathname = `/${segment}/${slug}/`;
        const canonicalUrl = new URL(pathname, SEO_ORIGIN).href;
        const relativePath = path.join(segment, slug, "index.html");
        const html = pages.get(relativePath);

        assert.equal(buildUrl(slug), pathname);
        assert.equal(buildPath(slug), pathname);
        assert.ok(html, `Missing prerender output: ${relativePath}`);
        assert.equal(html.match(/rel="canonical"\s+href="([^"]+)"/)?.[1], canonicalUrl);
        expectedDetailUrls.push(canonicalUrl);
      }
    }
    assert.equal(pages.size, expectedDetailUrls.length);
    assert.deepEqual(readSitemapUrls(buildSitemapXml(catalog)), [
      ...staticSitemapUrls,
      ...expectedDetailUrls,
    ]);
  });

  it("links every prerendered product to its header category URL", async () => {
    const headerCategoryHrefs = readHeaderCategoryHrefs(
      await readTemplate("partials/header.html"),
    );
    const pages = new Map();
    await buildPrerenderedDetailPages(catalog.products, [], (relativePath, html) => {
      pages.set(relativePath, html);
    });

    assert.ok(headerCategoryHrefs.size > 0, "Header has no category links");
    for (const [category, href] of headerCategoryHrefs) {
      assert.equal(browserRoutes.buildCatalogCategoryPath(category), href);
    }

    for (const { slug, name, category } of catalog.products) {
      const html = pages.get(path.join("produkt", slug, "index.html"));
      const [, , categoryItem, currentItem] = readBreadcrumbItems(html);
      const expectedHref = headerCategoryHrefs.get(category);

      assert.ok(expectedHref, `Product ${slug} has a category missing from the header`);
      assert.deepEqual(
        categoryItem,
        { text: category, href: expectedHref, hidden: false, current: false },
        `Category breadcrumb of ${slug}`,
      );
      assert.equal(currentItem.text, name);
      assert.equal(readRelatedCategoryLink(html).href, expectedHref);
    }

    const summitPage = pages.get(path.join("produkt", "outland-summit-2p", "index.html"));
    assert.deepEqual(
      readBreadcrumbItems(summitPage).map(({ text }) => text),
      ["Strona główna", "Katalog", "Kemping", "Outland Summit 2P"],
    );
  });

  it("links the static homepage detail cards to catalog entries", async () => {
    const homepage = await readTemplate("index.html");
    const detailLinks = Array.from(
      homepage.matchAll(/\bhref="(\/(?:produkt|komplety)\/[^"]*)"/g),
      ([, href]) => href,
    );
    const catalogPaths = new Set(
      routeFamilies.flatMap(({ segment, items }) =>
        items.map(({ slug }) => `/${segment}/${slug}/`),
      ),
    );

    assert.equal(detailLinks.length, 7);
    for (const href of detailLinks) {
      assert.ok(catalogPaths.has(href), `Unknown homepage detail URL: ${href}`);
    }
  });

  it("preserves slug encoding and normalization in browser links and SEO", () => {
    const paddedSlug = `  ${slugWithSpecialCharacters}  `;
    const items = [
      { slug: paddedSlug },
      { slug: slugWithSpecialCharacters },
      { slug: " " },
      { slug: 42 },
      {},
    ];
    const expectedDetailUrls = [];
    for (const { segment, buildUrl, buildPath } of routeFamilies) {
      assert.equal(buildUrl(paddedSlug), `/${segment}/${encodedSlug}/`);
      assert.equal(buildPath(paddedSlug), `/${segment}/%20%20${encodedSlug}%20%20/`);
      for (const emptySlug of ["", " \t ", null, undefined, 42]) {
        assert.equal(buildUrl(emptySlug), `/${segment}//`);
      }
      assert.equal(buildPath(""), `/${segment}//`);
      assert.equal(buildPath(undefined), `/${segment}/undefined/`);
      expectedDetailUrls.push(new URL(`/${segment}/${encodedSlug}/`, SEO_ORIGIN).href);
    }
    assert.deepEqual(
      readSitemapUrls(buildSitemapXml({ products: items, travelKits: items })),
      [...staticSitemapUrls, ...expectedDetailUrls],
    );
  });

  it("resolves direct and template URLs with the existing query precedence", (context) => {
    const window = { location: null };
    globalThis.window = window;
    context.after(() => {
      delete globalThis.window;
    });
    const resolveAt = (resolveSlug, href) => {
      window.location = new URL(href, SEO_ORIGIN);
      return resolveSlug();
    };

    for (const { segment, template, items, resolveSlug } of routeFamilies) {
      for (const { slug } of items) {
        assert.equal(resolveAt(resolveSlug, `/${segment}/${slug}/`), slug);
        assert.equal(resolveAt(resolveSlug, `/${template}?slug=${slug}`), slug);
      }
      assert.equal(resolveAt(resolveSlug, `/${template}`), "");
      assert.equal(
        resolveAt(resolveSlug, `/${segment}/path/?slug=+query+slug+`),
        "query slug",
      );
      assert.equal(resolveAt(resolveSlug, `/${segment}/path/?slug=%20`), "");
      assert.equal(
        resolveAt(resolveSlug, `/${segment}//%20${encodedSlug}%20?slug=`),
        slugWithSpecialCharacters,
      );
    }
  });
});
