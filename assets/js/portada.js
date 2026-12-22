"use strict";
const menuPrincipal = document.querySelector("#enlaces");
menuPrincipal.addEventListener("click", (e) => {
  if (e.target.closest("a") && menuPrincipal.classList.contains("show")) {
    bootstrap.Collapse.getOrCreateInstance(menuPrincipal, {
      toggle: false,
    }).hide();
  }
});
