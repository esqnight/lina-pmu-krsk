(() => {
  const menu = document.querySelector("#menu");
  const nav = document.querySelector("#nav");
  function toggle(open) {
    menu.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
  }
  document.addEventListener("click", event => toggle(menu.contains(event.target) && !nav.classList.contains("open")));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") toggle(false);
  });

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return;
  for (const card of document.querySelectorAll(".card")) {
    card.onpointermove = event => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      card.style.transform = `perspective(950px) rotateX(${-3*y}deg) rotateY(${3*x}deg)`;
    };
    card.onpointerleave = () => card.style.transform = "";
  }
})();

(() => {
  const slider = document.getElementById("curtain");
  const reveal = value => {
    slider.parentElement.style.setProperty("--split", value + "%");
    slider.setAttribute("aria-valuetext", Math.round(value) + "% исходного образа");
  };
  let motion;
  function stop() {
    cancelAnimationFrame(motion);
    reveal(slider.value);
  }
  for (const event of ["pointerdown", "input", "focus", "keydown"]) {
    slider.addEventListener(event, stop);
  }
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const start = performance.now();
    function hint(now) {
      const t = Math.min(1, (now-start)/2150);
      reveal(Number(slider.value) + 12 * Math.sin(t*2*Math.PI) * Math.sin(t*Math.PI));
      if (t < 1) motion = requestAnimationFrame(hint);
    }
    motion = requestAnimationFrame(hint);
  }

  function toggleGroup(selector, select) {
    const buttons = [...document.querySelectorAll(selector)];
    buttons.forEach((button, index) => {
      button.onclick = () => {
        buttons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
        select(index, button);
      };
    });
  }
  const folio = document.querySelector(".folio");
  toggleGroup(".filters button", (_, button) => {
    const category = button.dataset.filter;
    folio.dataset.show = category;
    for (const work of folio.children) {
      work.hidden = category !== "all" && work.dataset.category !== category;
    }
  });
  const tones = ["#a34c45", "#bf7772", "#e3aaa0", "#cb857a"];
  toggleGroup(".stages button", index => {
    document.querySelectorAll(".stage > div:not(.sample)").forEach((panel,i) => {
      panel.hidden = i !== index;
    });
    document.querySelector(".sample").style.setProperty("--tone", tones[index]);
  });
})();
