"use strict";

(() => {
  const guildSearch = document.getElementById("guild-search");
  const guildFactionFilter = document.getElementById("guild-faction-filter");
  const guildResetFilters = document.getElementById("guild-reset-filters");
  const guildCount = document.getElementById("guild-count");
  const guildRows = Array.from(document.querySelectorAll(".clickable-row"));
  const guildTotal = guildRows.length;
  const guildPageSize = document.getElementById("guild-page-size");
  const guildPagination = document.getElementById("guild-pagination");
  const guildPrevPage = document.getElementById("guild-prev-page");
  const guildNextPage = document.getElementById("guild-next-page");
  const guildPageSummary = document.getElementById("guild-page-summary");
  const sortHeaderLinks = document.querySelectorAll(".sort-header-link");
  const guildStateKey = "wow-companion-guild-filters";
  let currentGuildPage = 1;

  function getDefaultGuildState() {
    return {
      search: "",
      faction: "all",
      pageSize: 25,
    };
  }

  function readSavedGuildState() {
    try {
      return JSON.parse(localStorage.getItem(guildStateKey)) || {};
    } catch (error) {
      return {};
    }
  }

  function getInitialGuildState() {
    const params = new URLSearchParams(window.location.search);
    const defaults = getDefaultGuildState();
    const savedState = ["q", "faction"].some((key) => params.has(key))
      ? {}
      : readSavedGuildState();
    const pageSize = Number(savedState.pageSize || defaults.pageSize);

    return {
      search: params.get("q") ?? savedState.search ?? defaults.search,
      faction: params.get("faction") ?? savedState.faction ?? defaults.faction,
      pageSize: [25, 50, 100].includes(pageSize) ? pageSize : defaults.pageSize,
    };
  }

  function setControlValue(control, value) {
    if (!control) {
      return;
    }

    const hasOption = Array.from(control.options || []).some(
      (option) => option.value === String(value),
    );

    if (hasOption) {
      control.value = String(value);
    }
  }

  function restoreGuildState() {
    const state = getInitialGuildState();

    if (guildSearch) {
      guildSearch.value = state.search;
    }

    setControlValue(guildPageSize, state.pageSize);
    setControlValue(guildFactionFilter, state.faction);
  }

  function getCurrentGuildState() {
    return {
      search: guildSearch ? guildSearch.value.trim() : "",
      faction: guildFactionFilter ? guildFactionFilter.value : "all",
      pageSize: guildPageSize ? Number(guildPageSize.value) : 25,
    };
  }

  function saveGuildState(state) {
    try {
      localStorage.setItem(guildStateKey, JSON.stringify(state));
    } catch (error) {
      return;
    }
  }

  function syncGuildUrlState(state) {
    const params = new URLSearchParams(window.location.search);

    if (state.search) {
      params.set("q", state.search);
    } else {
      params.delete("q");
    }

    if (state.faction !== "all") {
      params.set("faction", state.faction);
    } else {
      params.delete("faction");
    }

    const newUrl = `${window.location.pathname}${
      params.toString() ? `?${params.toString()}` : ""
    }`;
    window.history.replaceState({}, "", newUrl);
  }

  function updateGuildSortLinks(state) {
    sortHeaderLinks.forEach((link) => {
      const url = new URL(link.href, window.location.origin);
      const params = new URLSearchParams(window.location.search);

      params.set("sort", url.searchParams.get("sort"));
      params.set("order", url.searchParams.get("order"));

      if (state.search) {
        params.set("q", state.search);
      }

      if (state.faction !== "all") {
        params.set("faction", state.faction);
      }

      link.href = `${window.location.pathname}?${params.toString()}`;
    });
  }

  function updateGuildCount(pageVisibleCount, filteredCount) {
    if (!guildCount) {
      return;
    }

    const label = guildTotal === 1 ? "Guild" : "Guilds";

    if (filteredCount === 0) {
      guildCount.textContent = `Showing 0 of 0 ${label}`;
      return;
    }

    const pageSize = guildPageSize ? Number(guildPageSize.value) : 25;
    const start = (currentGuildPage - 1) * pageSize + 1;
    const end = start + pageVisibleCount - 1;
    guildCount.textContent = `Showing ${start}-${end} of ${filteredCount} ${label}`;
  }

  function updateGuildPagination(filteredCount) {
    if (!guildPagination || !guildPageSummary) {
      return;
    }

    const pageSize = guildPageSize ? Number(guildPageSize.value) : 25;
    const pageCount = Math.max(1, Math.ceil(filteredCount / pageSize));
    currentGuildPage = Math.min(currentGuildPage, pageCount);
    guildPageSummary.textContent = `Page ${currentGuildPage} of ${pageCount}`;

    if (guildPrevPage) {
      guildPrevPage.disabled = currentGuildPage <= 1;
    }

    if (guildNextPage) {
      guildNextPage.disabled = currentGuildPage >= pageCount;
    }
  }

  function getGuildPageCount(filteredCount) {
    const pageSize = guildPageSize ? Number(guildPageSize.value) : 25;
    return Math.max(1, Math.ceil(filteredCount / pageSize));
  }

  function syncGuildToolbarState() {
    if (guildSearch) {
      guildSearch.classList.toggle(
        "is-active",
        guildSearch.value.trim() !== "",
      );
    }

    if (guildFactionFilter) {
      guildFactionFilter.classList.toggle(
        "is-active",
        guildFactionFilter.value !== "all",
      );
      guildFactionFilter.classList.toggle(
        "filter-alliance",
        guildFactionFilter.value === "alliance",
      );
      guildFactionFilter.classList.toggle(
        "filter-horde",
        guildFactionFilter.value === "horde",
      );
    }
  }

  function rowMatchesGuildSearch(row, searchValue) {
    if (!searchValue) {
      return true;
    }

    return [
      row.dataset.name,
      row.dataset.faction,
      row.dataset.master,
      row.dataset.members,
      row.dataset.online,
      row.dataset.averageLevel,
    ].some((value) => (value || "").includes(searchValue));
  }

  function applyGuildFilters() {
    const state = getCurrentGuildState();
    const searchValue = state.search.toLowerCase();
    const pageSize = state.pageSize;
    const matchingRows = guildRows.filter((row) => {
      const matchesSearch = rowMatchesGuildSearch(row, searchValue);
      const matchesFaction =
        state.faction === "all" || row.dataset.faction === state.faction;

      return matchesSearch && matchesFaction;
    });

    const filteredCount = matchingRows.length;
    currentGuildPage = Math.min(
      currentGuildPage,
      getGuildPageCount(filteredCount),
    );

    const pageStart = (currentGuildPage - 1) * pageSize;
    const pageEnd = pageStart + pageSize;
    const visibleRows = new Set(matchingRows.slice(pageStart, pageEnd));
    let pageVisibleCount = 0;

    guildRows.forEach((row) => {
      const isVisible = visibleRows.has(row);

      row.style.display = isVisible ? "" : "none";
      row.classList.remove("roster-row-alt");

      if (isVisible) {
        row.classList.toggle("roster-row-alt", pageVisibleCount % 2 === 1);
        pageVisibleCount += 1;
      }
    });

    updateGuildCount(pageVisibleCount, filteredCount);
    updateGuildPagination(filteredCount);
    syncGuildToolbarState();
    saveGuildState(state);
    syncGuildUrlState(state);
    updateGuildSortLinks(state);
  }

  function resetGuildPage() {
    currentGuildPage = 1;
    applyGuildFilters();
  }

  function resetGuildFilters() {
    const defaults = getDefaultGuildState();

    if (guildSearch) {
      guildSearch.value = defaults.search;
    }

    setControlValue(guildFactionFilter, defaults.faction);

    currentGuildPage = 1;
    applyGuildFilters();
  }

  function scrollToPageTop() {
    requestAnimationFrame(() => {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    });
  }

  if (guildSearch) {
    guildSearch.addEventListener("input", resetGuildPage);
  }

  if (guildFactionFilter) {
    guildFactionFilter.addEventListener("change", resetGuildPage);
  }

  if (guildPageSize) {
    guildPageSize.addEventListener("change", resetGuildPage);
  }

  if (guildResetFilters) {
    guildResetFilters.addEventListener("click", resetGuildFilters);
  }

  if (guildPrevPage) {
    guildPrevPage.addEventListener("click", () => {
      currentGuildPage = Math.max(1, currentGuildPage - 1);
      applyGuildFilters();
      scrollToPageTop();
    });
  }

  if (guildNextPage) {
    guildNextPage.addEventListener("click", () => {
      currentGuildPage += 1;
      applyGuildFilters();
      scrollToPageTop();
    });
  }

  restoreGuildState();
  applyGuildFilters();
})();
