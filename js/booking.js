(() => {
  const get = id => document.getElementById(id);
  const choices = [...document.querySelectorAll("#options input")];
  const extra = choices.pop();
  const dialog = document.querySelector("dialog");
  const day = get("date");
  const text = get("message");
  const book = get("book");
  const vk = get("manual");
  const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Krasnoyarsk" }).format(new Date());

  function update() {
    const selected = choices.filter(input => input.checked);
    extra.disabled = !selected.length;
    if (extra.disabled) extra.checked = false;
    const result = quote(selected.map(input => Number(input.value)), extra.checked ? Number(extra.value) : 0);
    const { count, subtotal, discount, total } = result;
    get("count").textContent = ["Выберите хотя бы одну зону", "1 зона", "2 зоны", "3 зоны"][count];
    get("old").textContent = discount ? rubles(subtotal) : "";
    get("total").textContent = rubles(total);
    get("benefit").textContent = discount ? "Выгода " + rubles(discount) : "";
    book.disabled = !count;
    book.textContent = discount ? "Зафиксировать скидку и записаться" : "Выбрать день и записаться";
    if (extra.checked) selected.push(extra);
    const list = selected.map(item => item.parentElement.querySelector("strong").textContent);
    text.value = [
      "Лина, здравствуйте! Хочу записаться.",
      ...list.map(title => "• " + title),
      discount && "Скидка " + rubles(discount),
      "Итого " + rubles(total),
      day.value && "Удобный день — " + day.value.split("-").reverse().join("."),
      "Какое время свободно?"
    ].filter(Boolean).join("\n");
    vk.hidden = true;
  }

  get("options").addEventListener("change", update);
  window.addEventListener("pageshow", update);
  book.onclick = () => {
    day.min = today();
    if (day.value < day.min) day.value = "";
    update();
    dialog.showModal();
  };
  day.oninput = update;
  get("close").onclick = () => dialog.close();
  get("request").onsubmit = async event => {
    event.preventDefault();
    day.min = today();
    if (!day.reportValidity()) return;
    update();
    try {
      await navigator.clipboard.writeText(text.value);
      vk.hidden = false;
      vk.textContent = "Расчёт скопирован. Открыть диалог ВК ↗";
      window.open(vk.href, "_blank", "noopener");
    } catch {
      text.focus();
      text.select();
      vk.hidden = false;
      vk.textContent = "Скопируйте выделенный текст вручную и откройте ВК ↗";
    }
  };
  update();
})();
