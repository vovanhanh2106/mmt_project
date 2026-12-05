"use strict";
(async () => {
  await OGK.init();
  const box = document.getElementById("children");
  document.getElementById("greet").textContent = "Xin chào, " + OGK.me.display_name;
  async function load() {
    box.replaceChildren();
    const kids = await OGK.api("GET", "/api/children");
    const pending = kids.reduce((n, c) => n + c.pending_requests, 0);
    document.getElementById("greet-sub").textContent = !kids.length ? "Hãy thêm hồ sơ đầu tiên cho con ở bên dưới."
      : pending ? "Có " + pending + " yêu cầu của con đang chờ bạn trả lời." : "Không có yêu cầu nào đang chờ. Mọi thứ đang ổn.";
    for (const c of kids) {
      const devs = c.devices.length
        ? c.devices.filter(d => !d.revoked).map(d => OGK.el("li", {}, OGK.el("span", { class: "dot " + OGK.live(d.last_seen), "aria-hidden": "true" }), d.hostname, " – ", OGK.ago(d.last_seen)))
        : [OGK.el("li", {}, OGK.el("span", { class: "dot", "aria-hidden": "true" }), "Chưa ghép đôi máy nào")];
      box.append(OGK.el("article", { class: "card kid" },
        OGK.el("div", { class: "kid-head" }, OGK.el("div", { class: "avatar", "aria-hidden": "true" }, (c.name || "?").trim().charAt(0).toUpperCase()),
          OGK.el("div", {}, OGK.el("h3", {}, c.name), OGK.el("small", {}, c.age_band.replace("-", "–") + " tuổi"))),
        OGK.el("ul", {}, devs),
        OGK.el("div", { class: "kid-actions" }, OGK.el("a", { href: "/children/" + c.id }, OGK.el("button", {}, "Mở bảng điều khiển")),
          c.pending_requests ? OGK.el("span", { class: "badge" }, c.pending_requests + " yêu cầu chờ") : "")));
    }
  }
  document.getElementById("addchild").addEventListener("click", async () => {
    const m = document.getElementById("msg");
    try { await OGK.api("POST", "/api/children", { name: document.getElementById("cname").value, age_band: document.getElementById("cage").value }); m.textContent = ""; document.getElementById("cname").value = ""; load(); }
    catch (e) { m.textContent = e.message; }
  });
  load();
})();
