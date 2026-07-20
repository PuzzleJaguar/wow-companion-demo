"use strict";

(() => {
  const guildMemberSearch = document.getElementById("guild-member-search");
  const guildMemberStatusFilter = document.getElementById(
    "guild-member-status-filter",
  );
  const guildMemberClassFilter = document.getElementById(
    "guild-member-class-filter",
  );
  const guildMemberRankFilter = document.getElementById(
    "guild-member-rank-filter",
  );
  const guildMemberResetFilters = document.getElementById(
    "guild-member-reset-filters",
  );
  const guildMemberCount = document.getElementById("guild-member-count");
  const guildMemberRows = Array.from(
    document.querySelectorAll(".clickable-row"),
  );
  const guildMemberTableBody = document.getElementById(
    "guild-member-table-body",
  );
  const guildMemberPageSize = document.getElementById("guild-member-page-size");
  const guildMemberPagination = document.getElementById(
    "guild-member-pagination",
  );
  const guildMemberPrevPage = document.getElementById("guild-member-prev-page");
  const guildMemberNextPage = document.getElementById("guild-member-next-page");
  const guildMemberPageSummary = document.getElementById(
    "guild-member-page-summary",
  );
  const guildMemberSortButtons = document.querySelectorAll(
    ".roster-sort-button",
  );
  const guildMemberTotal = guildMemberRows.length;
  const guildMemberStateKey = "wow-companion-guild-member-filters";
  let currentGuildMemberPage = 1;
  let guildMemberSort = {
    key: "last_online",
    order: "desc",
  };

  function getDefaultGuildMemberState() {
    return {
      search: "",
      status: "all",
      className: "all",
      rank: "all",
      pageSize: 50,
    };
  }

  function readSavedGuildMemberState() {
    try {
      return JSON.parse(localStorage.getItem(guildMemberStateKey)) || {};
    } catch (error) {
      return {};
    }
  }

  function hasGuildMemberUrlState(params) {
    return ["q", "status", "class", "rank"].some((key) => params.has(key));
  }

  function getInitialGuildMemberState() {
    const params = new URLSearchParams(window.location.search);
    const defaults = getDefaultGuildMemberState();
    const savedState = hasGuildMemberUrlState(params)
      ? {}
      : readSavedGuildMemberState();
    const pageSize = Number(savedState.pageSize || defaults.pageSize);

    return {
      search: params.get("q") ?? savedState.search ?? defaults.search,
      status: params.get("status") ?? savedState.status ?? defaults.status,
      className:
        params.get("class") ?? savedState.className ?? defaults.className,
      rank: params.get("rank") ?? savedState.rank ?? defaults.rank,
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

  function restoreGuildMemberState() {
    const state = getInitialGuildMemberState();

    if (guildMemberSearch) {
      guildMemberSearch.value = state.search;
    }

    setControlValue(guildMemberStatusFilter, state.status);
    setControlValue(guildMemberClassFilter, state.className);
    setControlValue(guildMemberRankFilter, state.rank);
    setControlValue(guildMemberPageSize, state.pageSize);
  }

  function getCurrentGuildMemberState() {
    return {
      search: guildMemberSearch ? guildMemberSearch.value.trim() : "",
      status: guildMemberStatusFilter ? guildMemberStatusFilter.value : "all",
      className: guildMemberClassFilter ? guildMemberClassFilter.value : "all",
      rank: guildMemberRankFilter ? guildMemberRankFilter.value : "all",
      pageSize: guildMemberPageSize ? Number(guildMemberPageSize.value) : 50,
    };
  }

  function saveGuildMemberState(state) {
    try {
      localStorage.setItem(guildMemberStateKey, JSON.stringify(state));
    } catch (error) {
      return;
    }
  }

  function syncGuildMemberUrlState(state) {
    const params = new URLSearchParams(window.location.search);

    if (state.search) {
      params.set("q", state.search);
    } else {
      params.delete("q");
    }

    if (state.status !== "all") {
      params.set("status", state.status);
    } else {
      params.delete("status");
    }

    if (state.className !== "all") {
      params.set("class", state.className);
    } else {
      params.delete("class");
    }

    if (state.rank !== "all") {
      params.set("rank", state.rank);
    } else {
      params.delete("rank");
    }

    const newUrl = `${window.location.pathname}${
      params.toString() ? `?${params.toString()}` : ""
    }`;
    window.history.replaceState({}, "", newUrl);
  }

  function getSortValue(row, key) {
    if (key === "level") {
      return Number(row.dataset.level);
    }

    if (key === "last_online") {
      return Number(row.dataset.lastOnline);
    }

    if (key === "rank") {
      return row.dataset.rank || "";
    }

    return row.dataset.name || "";
  }

  function sortGuildMemberRows(rows) {
    const direction = guildMemberSort.order === "asc" ? 1 : -1;

    return rows.sort((left, right) => {
      if (guildMemberSort.key === "last_online") {
        const leftOnline = Number(left.dataset.online);
        const rightOnline = Number(right.dataset.online);
        const leftLogout = Number(left.dataset.lastOnline);
        const rightLogout = Number(right.dataset.lastOnline);

        if (leftOnline !== rightOnline) {
          return (leftOnline - rightOnline) * direction;
        }

        if (leftLogout !== rightLogout) {
          return (leftLogout - rightLogout) * direction;
        }

        return (left.dataset.name || "").localeCompare(
          right.dataset.name || "",
        );
      }

      const leftValue = getSortValue(left, guildMemberSort.key);
      const rightValue = getSortValue(right, guildMemberSort.key);

      if (typeof leftValue === "number" && typeof rightValue === "number") {
        if (leftValue !== rightValue) {
          return (leftValue - rightValue) * direction;
        }

        return (left.dataset.name || "").localeCompare(
          right.dataset.name || "",
        );
      }

      const comparison = String(leftValue).localeCompare(String(rightValue));
      if (comparison !== 0) {
        return comparison * direction;
      }

      return (left.dataset.name || "").localeCompare(right.dataset.name || "");
    });
  }

  function updateGuildMemberSortHeaders() {
    guildMemberSortButtons.forEach((button) => {
      const header = button.closest("th");
      const indicator = button.querySelector(".sort-indicator");
      const isActive = button.dataset.sort === guildMemberSort.key;

      if (header) {
        header.classList.toggle("active-sort", isActive);
      }

      if (indicator) {
        indicator.textContent = isActive
          ? guildMemberSort.order === "asc"
            ? "\u25B2"
            : "\u25BC"
          : "";
      }
    });
  }

  function updateGuildMemberCount(filteredCount) {
    if (!guildMemberCount) {
      return;
    }

    const label = filteredCount === 1 ? "Member" : "Members";

    if (filteredCount === 0) {
      guildMemberCount.textContent = `Showing 0 ${label}`;
      return;
    }

    guildMemberCount.textContent = `Showing ${filteredCount} ${label}`;
  }

  function updateGuildMemberPagination(filteredCount) {
    if (!guildMemberPagination || !guildMemberPageSummary) {
      return;
    }

    const pageSize = guildMemberPageSize
      ? Number(guildMemberPageSize.value)
      : 50;
    const pageCount = Math.max(1, Math.ceil(filteredCount / pageSize));
    currentGuildMemberPage = Math.min(currentGuildMemberPage, pageCount);
    guildMemberPageSummary.textContent = `Page ${currentGuildMemberPage} of ${pageCount}`;

    if (guildMemberPrevPage) {
      guildMemberPrevPage.disabled = currentGuildMemberPage <= 1;
    }

    if (guildMemberNextPage) {
      guildMemberNextPage.disabled = currentGuildMemberPage >= pageCount;
    }
  }

  function getGuildMemberPageCount(filteredCount) {
    const pageSize = guildMemberPageSize
      ? Number(guildMemberPageSize.value)
      : 50;
    return Math.max(1, Math.ceil(filteredCount / pageSize));
  }

  function syncGuildMemberToolbarState() {
    if (guildMemberSearch) {
      guildMemberSearch.classList.toggle(
        "is-active",
        guildMemberSearch.value.trim() !== "",
      );
    }

    if (guildMemberStatusFilter) {
      guildMemberStatusFilter.classList.toggle(
        "is-active",
        guildMemberStatusFilter.value !== "all",
      );
    }

    if (guildMemberClassFilter) {
      guildMemberClassFilter.classList.toggle(
        "is-active",
        guildMemberClassFilter.value !== "all",
      );
    }

    if (guildMemberRankFilter) {
      guildMemberRankFilter.classList.toggle(
        "is-active",
        guildMemberRankFilter.value !== "all",
      );
    }
  }

  function rowMatchesGuildMemberSearch(row, searchValue) {
    if (!searchValue) {
      return true;
    }

    return [
      row.dataset.name,
      row.dataset.race,
      row.dataset.class,
      row.dataset.rank,
      row.dataset.level,
    ].some((value) => (value || "").includes(searchValue));
  }

  function applyGuildMemberFilters() {
    const state = getCurrentGuildMemberState();
    const searchValue = state.search.toLowerCase();
    const pageSize = state.pageSize;
    const matchingRows = guildMemberRows.filter((row) => {
      const matchesSearch = rowMatchesGuildMemberSearch(row, searchValue);
      const matchesStatus =
        state.status === "all" ||
        (state.status === "online" && row.dataset.online === "1") ||
        (state.status === "offline" && row.dataset.online === "0");
      const matchesClass =
        state.className === "all" || row.dataset.class === state.className;
      const matchesRank =
        state.rank === "all" || row.dataset.rank === state.rank;

      return matchesSearch && matchesStatus && matchesClass && matchesRank;
    });

    const sortedMatchingRows = sortGuildMemberRows(matchingRows);

    if (guildMemberTableBody) {
      sortedMatchingRows.forEach((row) => {
        guildMemberTableBody.appendChild(row);
      });

      guildMemberRows
        .filter((row) => !sortedMatchingRows.includes(row))
        .forEach((row) => {
          guildMemberTableBody.appendChild(row);
        });
    }

    const filteredCount = matchingRows.length;
    currentGuildMemberPage = Math.min(
      currentGuildMemberPage,
      getGuildMemberPageCount(filteredCount),
    );

    const pageStart = (currentGuildMemberPage - 1) * pageSize;
    const pageEnd = pageStart + pageSize;
    const visibleRows = new Set(sortedMatchingRows.slice(pageStart, pageEnd));
    let pageVisibleCount = 0;

    guildMemberRows.forEach((row) => {
      const isVisible = visibleRows.has(row);

      row.style.display = isVisible ? "" : "none";
      row.classList.remove("roster-row-alt");

      if (isVisible) {
        row.classList.toggle("roster-row-alt", pageVisibleCount % 2 === 1);
        pageVisibleCount += 1;
      }
    });

    updateGuildMemberCount(filteredCount);
    updateGuildMemberPagination(filteredCount);
    updateGuildMemberSortHeaders();
    syncGuildMemberToolbarState();
    saveGuildMemberState(state);
    syncGuildMemberUrlState(state);
  }

  function resetGuildMemberPage() {
    currentGuildMemberPage = 1;
    applyGuildMemberFilters();
  }

  function resetGuildMemberFilters() {
    const defaults = getDefaultGuildMemberState();

    if (guildMemberSearch) {
      guildMemberSearch.value = defaults.search;
    }

    setControlValue(guildMemberStatusFilter, defaults.status);
    setControlValue(guildMemberClassFilter, defaults.className);
    setControlValue(guildMemberRankFilter, defaults.rank);
    currentGuildMemberPage = 1;
    applyGuildMemberFilters();
  }

  function scrollToMemberTableTop() {
    const toolbar = document.querySelector(".guild-member-toolbar");

    requestAnimationFrame(() => {
      if (toolbar) {
        toolbar.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    });
  }

  if (guildMemberSearch) {
    guildMemberSearch.addEventListener("input", resetGuildMemberPage);
  }

  [
    guildMemberStatusFilter,
    guildMemberClassFilter,
    guildMemberRankFilter,
    guildMemberPageSize,
  ].forEach((control) => {
    if (control) {
      control.addEventListener("change", resetGuildMemberPage);
    }
  });

  if (guildMemberResetFilters) {
    guildMemberResetFilters.addEventListener("click", resetGuildMemberFilters);
  }

  guildMemberSortButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const sortKey = button.dataset.sort;

      if (guildMemberSort.key === sortKey) {
        guildMemberSort.order =
          guildMemberSort.order === "asc" ? "desc" : "asc";
      } else {
        guildMemberSort = {
          key: sortKey,
          order: ["level", "last_online"].includes(sortKey) ? "desc" : "asc",
        };
      }

      resetGuildMemberPage();
    });
  });

  if (guildMemberPrevPage) {
    guildMemberPrevPage.addEventListener("click", () => {
      currentGuildMemberPage = Math.max(1, currentGuildMemberPage - 1);
      applyGuildMemberFilters();
      scrollToMemberTableTop();
    });
  }

  if (guildMemberNextPage) {
    guildMemberNextPage.addEventListener("click", () => {
      currentGuildMemberPage += 1;
      applyGuildMemberFilters();
      scrollToMemberTableTop();
    });
  }

  restoreGuildMemberState();
  applyGuildMemberFilters();
})();
