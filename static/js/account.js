"use strict";

(() => {
  document.querySelectorAll(".account-form").forEach((form) => {
    form.addEventListener(
      "invalid",
      (event) => {
        form.classList.add("was-validated");
        event.target.setAttribute("aria-invalid", "true");
      },
      true,
    );

    form.addEventListener("input", (event) => {
      if (!event.target.matches("input:not([type='hidden']), select")) return;

      if (event.target.validity.valid) {
        event.target.removeAttribute("aria-invalid");
      } else if (form.classList.contains("was-validated")) {
        event.target.setAttribute("aria-invalid", "true");
      }
    });
  });
})();
