"use strict";

(() => {
  const filterForm = document.getElementById("roster-filter-form");
  const rosterSearch = document.getElementById("roster-search");
  const pageSizeForm = document.getElementById("roster-page-size-form");
  const pageSize = document.getElementById("roster-page-size");
  const serverFilters = [
    document.getElementById("faction-filter"),
    document.getElementById("class-filter"),
    document.getElementById("kind-filter"),
    document.getElementById("online-filter"),
  ];

  if (rosterSearch) {
    rosterSearch.addEventListener("input", () => {
      rosterSearch.classList.toggle(
        "is-active",
        rosterSearch.value.trim() !== "",
      );
    });
  }

  serverFilters.forEach((filter) => {
    if (filter && filterForm) {
      filter.addEventListener("change", () => filterForm.requestSubmit());
    }
  });

  if (pageSize && pageSizeForm) {
    pageSize.addEventListener("change", () => pageSizeForm.requestSubmit());
  }
})();
