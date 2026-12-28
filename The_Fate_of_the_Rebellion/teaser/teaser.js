(() => {
  "use strict";
  const data = window.PUBLIC_CAST || {};
  const slots = [...document.querySelectorAll("[data-cv]")];
  let count = 0;
  for (const el of slots) {
    const item = Object.hasOwn(data, el.dataset.cv) && data[el.dataset.cv];
    if (!item || typeof item.name !== "string" || !item.name.trim()) continue;
    const label = el.querySelector(".pending");
    let x;
    try { const u = new URL(item.x); if (u.protocol === "https:" && ["x.com","twitter.com"].includes(u.hostname)) x=u.href; } catch {}
    if (x) {
      const a = document.createElement("a");
      a.href = x; a.target = "_blank"; a.rel="noopener noreferrer"; a.textContent=item.name.trim(); label.replaceWith(a);
    } else { label.textContent = item.name.trim(); label.classList.remove("pending"); }
    count++;
  }
  document.getElementById("cast-count").textContent = `公開済み ${count} / ${slots.length}`;
  for (const button of document.querySelectorAll("[data-filter]")) {
    button.addEventListener("click", () => {
      const selected = button.dataset.filter;
      for (const b of document.querySelectorAll("[data-filter]")) b.setAttribute("aria-pressed", String(b === button));
      for (const s of document.querySelectorAll("[data-group]")) s.hidden=selected!=="all" && s.dataset.group!==selected;
    });
  }
})();
