"use strict";

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".clickable-row[data-href]").forEach((row) => {
    const primaryLink = row.querySelector("a[href]");

    row.tabIndex = 0;
    if (!row.hasAttribute("aria-label") && primaryLink) {
      row.setAttribute("aria-label", primaryLink.textContent.trim());
    }

    const navigate = (event) => {
      if (event.target.closest("a, button, input, label, select, textarea")) return;
      window.location.assign(row.dataset.href);
    };

    row.addEventListener("click", navigate);
    row.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.target !== row) return;
      navigate(event);
    });
  });

  document.querySelectorAll(".data-table-wrap").forEach((wrapper) => {
    if (wrapper.scrollWidth <= wrapper.clientWidth) return;

    wrapper.tabIndex = 0;
    wrapper.setAttribute("role", "region");
    if (!wrapper.hasAttribute("aria-label")) {
      wrapper.setAttribute("aria-label", "Scrollable data table");
    }
  });
});
