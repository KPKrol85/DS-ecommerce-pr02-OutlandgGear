// Single source of the displayed price notation, shared by the browser modules
// (through js/utils.js) and the build. The output contains non-breaking spaces;
// static HTML prices write them as &nbsp;.
export const formatCurrency = (amount, currency = "PLN") =>
  new Intl.NumberFormat("pl-PL", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
  }).format(amount);
