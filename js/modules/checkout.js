import { CONFIG } from "../config.js";
import { formatCurrency } from "../utils.js";
import { qs, on } from "./dom.js";
import { clearCart, loadCart } from "./storage.js";
import { calculateCartTotals, formatCartTotals, hydrateCartItems } from "./cart.js";
import { createFallbackNotice } from "./fallback.js";
import { initFormUX, setSubmitState, validateFormFields } from "./form-ux.js";
import { loadNormalizedProducts } from "./product-data.js";
import { clearUiState, setUiState } from "./ui-state.js";

const getSuccessUrl = (form) =>
  new URL(form.getAttribute("action") || window.location.href, window.location.href);

const getOrderSignature = (items) =>
  items.map((item) => `${item.id}:${item.qty}`).join("|");

const createElement = (tag, className, text = "") => {
  const element = document.createElement(tag);
  element.className = className;
  if (text) element.textContent = text;
  return element;
};

const createSummaryHeading = () => {
  const heading = createElement("h3", "order-summary__subtitle", "Twoje zamówienie");
  heading.tabIndex = -1;
  return heading;
};

const createStateBlock = (options) => {
  const block = document.createElement("div");
  setUiState(block, { ...options, announce: false });
  return block;
};

const createItemsList = (items) => {
  const list = createElement("ul", "order-summary__items");

  items.forEach((item) => {
    const row = createElement("li", "order-summary__item");
    row.setAttribute("data-checkout-item", String(item.id));
    row.append(
      createElement("span", "order-summary__item-name", item.name),
      createElement("span", "order-summary__item-qty", `Ilość: ${item.qty}`),
      createElement(
        "span",
        "order-summary__item-price",
        formatCurrency(item.price * item.qty, item.currency),
      ),
    );
    list.appendChild(row);
  });

  return list;
};

const createTotalsList = (items) => {
  const totals = formatCartTotals(calculateCartTotals(items));
  const list = createElement("dl", "order-summary__totals");

  [
    ["Subtotal", totals.subtotal, "subtotal"],
    ["Dostawa", totals.delivery, "delivery"],
    ["Razem", totals.total, "total"],
  ].forEach(([label, value, key]) => {
    const row = createElement(
      "div",
      key === "total"
        ? "order-summary__total-row order-summary__total-row--total"
        : "order-summary__total-row",
    );
    const valueEl = createElement("dd", "", value);
    valueEl.setAttribute("data-checkout-total", key);
    row.append(createElement("dt", "", label), valueEl);
    list.appendChild(row);
  });

  return list;
};

const createEmptyState = () => {
  const state = createStateBlock({
    type: "empty",
    title: "Koszyk jest pusty",
    message: "Dodaj produkty z katalogu, aby złożyć zamówienie.",
  });
  const link = createElement("a", "btn btn--outline btn--small", "Przejdź do katalogu");
  link.href = "catalog.html";
  const actions = createElement("div", "order-summary__state-actions");
  actions.appendChild(link);
  state.appendChild(actions);
  return state;
};

const BLOCKED_SUBMIT_MESSAGES = {
  loading: {
    type: "info",
    title: "Trwa wczytywanie zamówienia",
    message: "Poczekaj, aż podsumowanie zamówienia się wczyta, i spróbuj ponownie.",
  },
  error: {
    type: "error",
    title: "Nie można złożyć zamówienia",
    message:
      "Nie udało się wczytać produktów z koszyka. Użyj przycisku „Spróbuj ponownie” w podsumowaniu zamówienia.",
  },
  empty: {
    type: "error",
    title: "Koszyk jest pusty",
    message: "Dodaj produkty z katalogu, aby złożyć zamówienie.",
  },
  changed: {
    type: "info",
    title: "Zawartość koszyka uległa zmianie",
    message: "Sprawdź zaktualizowane podsumowanie i złóż zamówienie ponownie.",
  },
};

const createOrderSummary = (container) => {
  const order = { status: "loading", products: [], items: [], signature: "" };

  const render = (...content) => {
    if (!container) return;
    container.replaceChildren(createSummaryHeading(), ...content);
    container.hidden = false;
  };

  const focusAfterRetry = () => {
    if (!container) return;
    const target =
      order.status === "error" ? qs("button", container) : qs("h3", container);
    target?.focus();
  };

  // Re-reads the stored cart so the summary and submission never rely on a
  // snapshot that another tab or a BFCache restore may have made stale.
  const refresh = () => {
    if (order.status !== "ready") return;

    order.items = hydrateCartItems(order.products, loadCart());
    order.signature = getOrderSignature(order.items);

    if (order.items.length) {
      render(createItemsList(order.items), createTotalsList(order.items));
    } else {
      render(createEmptyState());
    }
  };

  const load = async ({ moveFocus = false } = {}) => {
    order.status = "loading";
    render(
      createStateBlock({
        type: "loading",
        title: "Wczytywanie zamówienia",
        message: "Pobieramy produkty z Twojego koszyka.",
      }),
    );

    try {
      order.products = await loadNormalizedProducts();
      order.status = "ready";
      refresh();
    } catch (error) {
      console.error("Checkout data error", error);
      order.status = "error";
      render(
        createFallbackNotice({
          message: "Nie udało się wczytać produktów z koszyka.",
          actionLabel: "Spróbuj ponownie",
          onAction: () => load({ moveFocus: true }),
        }),
      );
    }

    if (moveFocus) focusAfterRetry();
  };

  // Returns the reason the order cannot be submitted, or null when the
  // current cart matches the summary the user has seen.
  const getBlockingReason = () => {
    if (order.status !== "ready") return order.status;

    const seenSignature = order.signature;
    refresh();

    if (!order.items.length) return "empty";
    if (order.signature !== seenSignature) return "changed";
    return null;
  };

  return { load, refresh, getBlockingReason };
};

export const initCheckout = () => {
  const form = qs(CONFIG.selectors.checkoutForm);
  if (!form) return;

  initFormUX(form);

  const status =
    qs(CONFIG.selectors.checkoutStatus) || qs("[data-checkout-status]", form);
  const orderSummary = createOrderSummary(qs(CONFIG.selectors.checkoutSummary));

  on(form, "submit", (event) => {
    event.preventDefault();

    const { firstInvalidField } = validateFormFields(form);

    if (firstInvalidField) {
      setUiState(status, {
        type: "error",
        title: "Formularz zawiera błędy",
        message: "Uzupełnij wymagane pola i popraw oznaczone wartości.",
      });
      firstInvalidField.focus();
      return;
    }

    const blockingReason = orderSummary.getBlockingReason();
    if (blockingReason) {
      setUiState(status, BLOCKED_SUBMIT_MESSAGES[blockingReason]);
      return;
    }

    setSubmitState(form, true, "Składanie zamówienia...");

    clearCart();
    window.location.assign(getSuccessUrl(form));
  });

  on(form, "input", () => {
    clearUiState(status);
  });

  window.addEventListener("pageshow", (event) => {
    if (event.persisted) orderSummary.refresh();
  });

  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key === CONFIG.storageKey) orderSummary.refresh();
  });

  void orderSummary.load();
};
