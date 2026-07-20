"use strict";

(() => {
  const ACCOUNT_MESSAGES = {
    login: "Signed in to the sample account. No credentials were submitted.",
    register: "Sample account created locally. No account was written to a database.",
    logout: "Signed out of the sample account.",
  };

  function showToast(message) {
    let toast = document.querySelector(".static-demo-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "static-demo-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.append(toast);
    }
    toast.textContent = message;
    toast.hidden = false;
    window.setTimeout(() => {
      toast.hidden = true;
    }, 3600);
  }

  function rememberMessage(message) {
    try {
      sessionStorage.setItem("wow-companion-static-demo-message", message);
    } catch (error) {
      return;
    }
  }

  function showRememberedMessage() {
    try {
      const message = sessionStorage.getItem("wow-companion-static-demo-message");
      if (!message) return;
      sessionStorage.removeItem("wow-companion-static-demo-message");
      showToast(message);
    } catch (error) {
      return;
    }
  }

  function initializeAccountForms() {
    document.querySelectorAll("form[data-static-demo-action]").forEach((form) => {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;

        const action = form.dataset.staticDemoAction;
        const target = form.dataset.staticDemoTarget;
        if (action === "password") {
          form.reset();
          showToast("Password change simulated. No password was stored.");
          return;
        }
        if (action === "gm-level") {
          form.reset();
          showToast("Access-level change simulated. No realm permissions were changed.");
          return;
        }
        if (ACCOUNT_MESSAGES[action] && target) {
          rememberMessage(ACCOUNT_MESSAGES[action]);
          window.location.assign(target);
        }
      });
    });
  }

  function setQueryValue(params, key, value, defaultValue = "") {
    if (value === defaultValue || value === "" || value === null) {
      params.delete(key);
    } else {
      params.set(key, String(value));
    }
  }

  function initializeAuctionHouse() {
    const tableBody = document.getElementById("auction-table-body");
    const filterForm = document.getElementById("auction-filter-form");
    if (!tableBody || !filterForm) return;

    const rows = Array.from(tableBody.querySelectorAll("[data-static-demo-auction]"));
    if (!rows.length) return;

    const searchInput = filterForm.elements.search;
    const qualitySelect = filterForm.elements.quality;
    const categorySelect = filterForm.elements.category;
    const sortSelect = filterForm.elements.sort;
    const orderInput = filterForm.elements.order;
    const count = document.getElementById("auction-count");
    const tableWrap = tableBody.closest(".data-table-wrap");
    const emptyState = document.getElementById("auction-static-empty");
    const pagination = document.getElementById("auction-pagination");
    const pageSizeSelect = document.getElementById("auction-page-size");
    const pageControls = pagination.querySelector(".table-page-controls");
    const sortLinks = Array.from(document.querySelectorAll("[data-static-demo-sort]"));
    const params = new URLSearchParams(window.location.search);
    const allowedPageSizes = new Set([25, 50, 100]);
    const allowedSorts = new Set(["name", "seller", "bid", "buyout", "unit_bid", "unit_buyout", "time_left"]);
    const state = {
      search: params.get("search") || "",
      quality: params.get("quality") || "",
      category: params.get("category") || "",
      sort: allowedSorts.has(params.get("sort")) ? params.get("sort") : "unit_buyout",
      order: params.get("order") === "desc" ? "desc" : "asc",
      page: Math.max(1, Number(params.get("page")) || 1),
      pageSize: allowedPageSizes.has(Number(params.get("page_size"))) ? Number(params.get("page_size")) : 50,
    };

    searchInput.value = state.search;
    qualitySelect.value = state.quality;
    categorySelect.value = state.category;
    sortSelect.value = state.sort;
    orderInput.value = state.order;
    pageSizeSelect.value = String(state.pageSize);

    pageControls.innerHTML = `
      <button type="button" class="table-page-button" data-static-demo-page="previous">Previous</button>
      <span class="table-page-summary"></span>
      <button type="button" class="table-page-button" data-static-demo-page="next">Next</button>
    `;
    const previousButton = pageControls.querySelector('[data-static-demo-page="previous"]');
    const nextButton = pageControls.querySelector('[data-static-demo-page="next"]');
    const pageSummary = pageControls.querySelector(".table-page-summary");

    function syncUrl() {
      const nextParams = new URLSearchParams();
      setQueryValue(nextParams, "search", state.search);
      setQueryValue(nextParams, "quality", state.quality);
      setQueryValue(nextParams, "category", state.category);
      setQueryValue(nextParams, "sort", state.sort, "unit_buyout");
      setQueryValue(nextParams, "order", state.order, "asc");
      setQueryValue(nextParams, "page", state.page, 1);
      setQueryValue(nextParams, "page_size", state.pageSize, 50);
      const query = nextParams.toString();
      window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    }

    function rowValue(row, sort) {
      const keyBySort = {
        name: "name",
        seller: "seller",
        bid: "bid",
        buyout: "buyout",
        unit_bid: "unitBid",
        unit_buyout: "unitBuyout",
        time_left: "timeLeft",
      };
      const value = row.dataset[keyBySort[sort]] || "";
      return ["bid", "buyout", "unit_bid", "unit_buyout", "time_left"].includes(sort) ? Number(value) : value;
    }

    function updateSortHeaders() {
      sortLinks.forEach((link) => {
        const isActive = link.dataset.staticDemoSort === state.sort;
        link.closest("th").classList.toggle("active-sort", isActive);
        const indicator = link.querySelector(".sort-indicator");
        if (indicator) indicator.textContent = isActive ? (state.order === "asc" ? "▲" : "▼") : "";
      });
    }

    function apply() {
      const search = state.search.toLowerCase();
      const matchingRows = rows.filter((row) => {
        const matchesSearch = !search || [row.dataset.name, row.dataset.seller, row.dataset.category]
          .some((value) => (value || "").includes(search));
        const matchesQuality = !state.quality || row.dataset.quality === state.quality;
        const matchesCategory = !state.category || row.dataset.category === state.category;
        return matchesSearch && matchesQuality && matchesCategory;
      });
      const direction = state.order === "asc" ? 1 : -1;
      matchingRows.sort((left, right) => {
        const leftValue = rowValue(left, state.sort);
        const rightValue = rowValue(right, state.sort);
        if (typeof leftValue === "number") return (leftValue - rightValue) * direction;
        return String(leftValue).localeCompare(String(rightValue)) * direction;
      });
      matchingRows.forEach((row) => tableBody.append(row));

      const pageCount = Math.max(1, Math.ceil(matchingRows.length / state.pageSize));
      state.page = Math.min(state.page, pageCount);
      const pageStart = (state.page - 1) * state.pageSize;
      const visibleRows = new Set(matchingRows.slice(pageStart, pageStart + state.pageSize));
      rows.forEach((row) => {
        row.hidden = !visibleRows.has(row);
      });

      count.textContent = matchingRows.length
        ? `Showing ${pageStart + 1}-${pageStart + visibleRows.size} of ${matchingRows.length} Auctions`
        : "Showing 0 Auctions";
      tableWrap.hidden = matchingRows.length === 0;
      emptyState.hidden = matchingRows.length !== 0;
      pagination.hidden = matchingRows.length === 0;
      pageSummary.textContent = `Page ${state.page} of ${pageCount}`;
      previousButton.disabled = state.page <= 1;
      nextButton.disabled = state.page >= pageCount;
      updateSortHeaders();
      syncUrl();
    }

    filterForm.addEventListener("submit", (event) => {
      event.preventDefault();
      state.search = searchInput.value.trim();
      state.quality = qualitySelect.value;
      state.category = categorySelect.value;
      state.sort = sortSelect.value;
      state.order = orderInput.value === "desc" ? "desc" : "asc";
      state.page = 1;
      apply();
    });

    document.querySelector(".auction-reset-link")?.addEventListener("click", (event) => {
      event.preventDefault();
      state.search = "";
      state.quality = "";
      state.category = "";
      state.sort = "unit_buyout";
      state.order = "asc";
      state.page = 1;
      searchInput.value = "";
      qualitySelect.value = "";
      categorySelect.value = "";
      sortSelect.value = "unit_buyout";
      orderInput.value = "asc";
      apply();
    });

    sortLinks.forEach((link) => {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        const sort = link.dataset.staticDemoSort;
        state.order = state.sort === sort && state.order === "asc" ? "desc" : "asc";
        state.sort = sort;
        state.page = 1;
        sortSelect.value = sort;
        orderInput.value = state.order;
        apply();
      });
    });

    pageSizeSelect.addEventListener("change", () => {
      state.pageSize = Number(pageSizeSelect.value);
      state.page = 1;
      apply();
    });
    previousButton.addEventListener("click", () => {
      state.page = Math.max(1, state.page - 1);
      apply();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    nextButton.addEventListener("click", () => {
      state.page += 1;
      apply();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    apply();
  }

  function initializeRoster() {
    const form = document.getElementById("roster-filter-form");
    const rows = Array.from(document.querySelectorAll("[data-static-demo-roster]"));
    if (!form || !rows.length) return;

    const params = new URLSearchParams(window.location.search);
    const searchInput = form.elements.q;
    const factionSelect = form.elements.faction;
    const classSelect = form.elements.class;
    const kindSelect = form.elements.kind;
    const onlineInput = form.elements.online;
    const count = document.getElementById("roster-count");
    const tableWrap = rows[0].closest(".data-table-wrap");

    searchInput.value = params.get("q") || "";
    factionSelect.value = params.get("faction") || "all";
    classSelect.value = params.get("class") || "all";
    kindSelect.value = params.get("kind") || "all";
    onlineInput.checked = params.get("online") === "1";

    function apply() {
      const search = searchInput.value.trim().toLowerCase();
      let visibleCount = 0;
      rows.forEach((row) => {
        const visible = (!search || [row.dataset.name, row.dataset.class, "keepers of hyjal"].some((value) => value.includes(search)))
          && (factionSelect.value === "all" || row.dataset.faction === factionSelect.value)
          && (classSelect.value === "all" || row.dataset.class === classSelect.value)
          && (kindSelect.value === "all" || row.dataset.kind === kindSelect.value)
          && (!onlineInput.checked || row.dataset.online === "1");
        row.hidden = !visible;
        if (visible) visibleCount += 1;
      });
      tableWrap.hidden = visibleCount === 0;
      count.textContent = `Showing ${visibleCount} of 1 Character`;
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const nextParams = new URLSearchParams();
      setQueryValue(nextParams, "q", searchInput.value.trim());
      setQueryValue(nextParams, "faction", factionSelect.value, "all");
      setQueryValue(nextParams, "class", classSelect.value, "all");
      setQueryValue(nextParams, "kind", kindSelect.value, "all");
      if (onlineInput.checked) nextParams.set("online", "1");
      const query = nextParams.toString();
      window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
      apply();
    });
    document.getElementById("roster-reset-filters")?.addEventListener("click", (event) => {
      event.preventDefault();
      searchInput.value = "";
      factionSelect.value = "all";
      classSelect.value = "all";
      kindSelect.value = "all";
      onlineInput.checked = false;
      window.history.replaceState({}, "", window.location.pathname);
      apply();
    });
    apply();
  }

  document.addEventListener("DOMContentLoaded", () => {
    showRememberedMessage();
    initializeAccountForms();
    initializeAuctionHouse();
    initializeRoster();
  });
})();
