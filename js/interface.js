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
  const canvas = document.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  let offset = 0;
  function draw() {
    const { clientWidth: w, clientHeight: h } = canvas;
    canvas.width = w;
    canvas.height = h;
    ctx.strokeStyle = "rgba(184,107,88,.09)";
    ctx.lineWidth = .8;
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.moveTo(-10, h * .81 + i * 10);
      ctx.bezierCurveTo(w * .17, h * 1.08 + offset, w * .31, h * .85 + i * 7, w * .62, h * 1.07);
      ctx.stroke();
    }
  }
  draw();
  window.addEventListener("resize", draw);
  if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return;
  canvas.parentElement.onpointermove = e => {
    offset = (e.clientY / innerHeight - .5) * 55;
    requestAnimationFrame(draw);
  };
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
