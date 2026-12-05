"use strict";
(async () => {
  await OGK.init();
  const $ = id => document.getElementById(id), id = $("title").dataset.child, base = "/api/children/" + id;
  let policy = null, kid = null, lastReport = null;
  const CAT = { education: "Học tập", entertainment: "Giải trí", social: "Mạng xã hội", games: "Trò chơi", inappropriate: "Không phù hợp lứa tuổi", unclassified: "Chưa phân loại" };
  const DAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  const E = OGK.el;

  // ---- tab ----
  function showTab(name) {
    document.querySelectorAll(".tabs button").forEach(x => x.classList.toggle("on", x.dataset.tab === name));
    document.querySelectorAll(".tab").forEach(t => t.classList.toggle("hidden", t.id !== "tab-" + name));
    ({ report: loadReport, devices: loadDevices, requests: loadReqs, audit: loadAudit })[name]?.();
  }
  document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => showTab(b.dataset.tab)));

  // ---- lệnh khẩn dùng chung (hero + tab Thiết bị) ----
  async function sendCommand(d, kind, minutes) {
    if (kind === "lock" && !confirm("Khóa máy của con ngay bây giờ?")) return;
    try {
      const r = await OGK.api("POST", "/api/devices/" + d.id + "/commands", { kind, minutes: minutes || 15 });
      alert(r.pushed ? "Đã gửi tới máy con." : "Máy con chưa kết nối, lệnh sẽ được gửi ở nhịp tim kế tiếp (tối đa 60 giây).");
    } catch (e) { alert(e.message); }
  }

  // ---- tóm tắt hôm nay ----
  async function loadHero() {
    const today = await OGK.api("GET", base + "/report?days=1");
    const used = today.daily.length ? today.daily[today.daily.length - 1].seconds : 0;
    const wd = (new Date().getDay() + 6) % 7, quota = policy.daily_quota_min[wd >= 5 ? "weekend" : "weekday"] * 60;
    const left = Math.max(0, quota - used), active = kid.devices.filter(d => !d.revoked), p = $("hero-text"), acts = $("hero-actions");
    p.replaceChildren(); acts.replaceChildren();
    if (!active.length) {
      p.append("Chưa có máy nào được ghép đôi với ", E("b", {}, kid.name), ". Vào mục Thiết bị để tạo mã ghép.");
      acts.append(E("button", { onclick: () => showTab("devices") }, "Ghép đôi máy"));
      return;
    }
    p.append(...[E("b", {}, kid.name), " đã dùng máy ", E("mark", {}, OGK.fmt(used)), " hôm nay, còn lại ", E("mark", {}, OGK.fmt(left)), ". ",
      today.blocked ? ["Có ", E("b", {}, String(today.blocked)), " lần bị chặn. "] : "Chưa có lần nào bị chặn. ",
      today.pending_requests ? ["Con có ", E("b", {}, String(today.pending_requests)), " yêu cầu đang chờ bạn."] : ""].flat());
    const d = active[0];
    acts.append(E("button", { onclick: () => sendCommand(d, "add_time", 15) }, "Cộng 15 phút"), E("button", { class: "ghost", onclick: () => sendCommand(d, "lock") }, "Khóa máy ngay"),
      today.pending_requests ? E("button", { class: "ghost", onclick: () => showTab("requests") }, "Xem yêu cầu của con") : "");
  }

  // ---- báo cáo ----
  async function loadReport() {
    const r = lastReport = await OGK.api("GET", base + "/report?days=" + $("days").value);
    const quotaSec = policy ? policy.daily_quota_min.weekday * 60 : 0;
    const mx = Math.max(1, quotaSec, ...r.daily.map(d => d.seconds));
    const plot = E("div", { class: "plot", role: "img", "aria-label": "Biểu đồ thời gian dùng máy theo ngày" }), axis = E("div", { class: "axis" });
    r.daily.forEach((d, i) => {
      const bar = E("div", { class: "bar", title: d.day + ": " + OGK.fmt(d.seconds) }); bar.style.setProperty("--h", d.seconds / mx);
      plot.append(E("div", { class: "col" + (i === r.daily.length - 1 ? " today" : "") }, E("div", { class: "val" }, d.seconds ? Math.round(d.seconds / 60) + "p" : ""), bar));
      axis.append(E("span", {}, d.day.slice(8) + "/" + d.day.slice(5, 7)));
    });
    if (quotaSec) { const q = E("div", { class: "quota-line" }); q.style.setProperty("--q", quotaSec / mx); plot.append(q); }
    $("chart").replaceChildren(plot, axis, quotaSec ? E("p", { class: "legend" }, E("span", {}, E("i", { class: "lg-quota" }), "Hạn mức ngày thường: " + policy.daily_quota_min.weekday + " phút")) : "");
    $("total").textContent = "Tổng cộng: " + OGK.fmt(r.total_sec) + " trong " + r.days + " ngày.";
    const empty = t => [E("tr", {}, E("td", { class: "empty" }, t))];
    const mxa = Math.max(1, ...r.top_apps.map(a => a.seconds)), mxd = Math.max(1, ...r.top_domains.map(d => d.count));
    $("apps").replaceChildren(...(r.top_apps.length ? r.top_apps.map(a => E("tr", {}, E("td", {}, a.name), E("td", { class: "mcol", style: "width:35%" }, E("div", { class: "meter" }, E("i", { style: "width:" + Math.round(100 * a.seconds / mxa) + "%" }))), E("td", {}, OGK.fmt(a.seconds)))) : empty("Chưa có dữ liệu.")));
    $("domains").replaceChildren(...(r.top_domains.length ? r.top_domains.map(d => E("tr", {}, E("td", {}, d.name), E("td", { class: "mcol", style: "width:35%" }, E("div", { class: "meter" }, E("i", { style: "width:" + Math.round(100 * d.count / mxd) + "%" }))), E("td", {}, d.count + " lần"))) : empty("Chưa có dữ liệu.")));
    $("blocked").textContent = r.blocked;
    $("pend").textContent = r.pending_requests; $("pend").classList.toggle("hidden", !r.pending_requests);
  }
  $("days").addEventListener("change", loadReport);
  $("print").addEventListener("click", () => window.print());
  $("csv").addEventListener("click", () => {
    if (!lastReport) return;
    const rows = [["loai", "ten", "gia_tri"], ...lastReport.daily.map(d => ["ngay", d.day, d.seconds]), ...lastReport.top_apps.map(a => ["ung_dung", a.name, a.seconds]), ...lastReport.top_domains.map(d => ["ten_mien", d.name, d.count])];
    const esc = v => { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };    // chống CSV injection
    const url = URL.createObjectURL(new Blob(["\ufeff" + rows.map(r => r.map(esc).join(",")).join("\n")], { type: "text/csv" }));
    E("a", { href: url, download: "bao-cao-tuan.csv" }).click(); URL.revokeObjectURL(url);
  });

  // ---- luật ----
  function renderGrid() {
    const g = $("grid"); g.replaceChildren(E("div", {}, ""));
    for (let h = 0; h < 48; h++) g.append(E("div", {}, h % 4 === 0 ? String(h / 2) : ""));
    policy.schedule.forEach((row, d) => {
      g.append(E("div", {}, DAYS[d]));
      for (let s = 0; s < 48; s++) { const c = E("div", { class: "cell" + (row[s] === "1" ? " on" : ""), title: DAYS[d] + " " + String(Math.floor(s / 2)).padStart(2, "0") + ":" + (s % 2 ? "30" : "00") }); c.dataset.d = d; c.dataset.s = s; g.append(c); }
    });
  }
  let painting = null;
  const toggle = (c, v) => { const d = +c.dataset.d, s = +c.dataset.s, r = policy.schedule[d].split(""); r[s] = v; policy.schedule[d] = r.join(""); c.classList.toggle("on", v === "1"); };
  $("grid").addEventListener("pointerdown", e => { const c = e.target.closest(".cell"); if (!c) return; painting = c.classList.contains("on") ? "0" : "1"; toggle(c, painting); });
  $("grid").addEventListener("pointerover", e => { const c = e.target.closest(".cell"); if (painting && c) toggle(c, painting); });
  window.addEventListener("pointerup", () => painting = null);
  $("all-on").addEventListener("click", () => { policy.schedule = Array(7).fill("1".repeat(48)); renderGrid(); });
  $("all-off").addEventListener("click", () => { policy.schedule = Array(7).fill("0".repeat(48)); renderGrid(); });

  function renderRules() {
    const del = (arr, i) => () => { arr.splice(i, 1); renderRules(); };
    $("dr-list").replaceChildren(...policy.domain_rules.map((r, i) => E("tr", {}, E("td", {}, r.domain), E("td", {}, r.action === "block" ? "Chặn" : "Cho phép"), E("td", {}, E("button", { class: "ghost", onclick: del(policy.domain_rules, i) }, "Xóa")))));
    $("ar-list").replaceChildren(...policy.app_rules.map((r, i) => E("tr", {}, E("td", {}, r.name || "(theo hash)"), E("td", {}, (r.sha256 || "").slice(0, 12)), E("td", {}, r.action === "block" ? "Chặn" : "Cho phép"), E("td", {}, r.group || ""), E("td", {}, E("button", { class: "ghost", onclick: del(policy.app_rules, i) }, "Xóa")))));
  }
  $("dr-add").addEventListener("click", () => { const d = $("dr-domain").value.trim().toLowerCase(); if (!d) return; policy.domain_rules.push({ domain: d, action: $("dr-action").value }); $("dr-domain").value = ""; renderRules(); });
  $("ar-add").addEventListener("click", () => {
    const n = $("ar-name").value.trim(), h = $("ar-sha").value.trim().toLowerCase(); if (!n && !h) return;
    if (h && !/^[0-9a-f]{64}$/.test(h)) return alert("SHA-256 phải gồm 64 ký tự hex");
    policy.app_rules.push({ name: n || undefined, sha256: h || undefined, action: $("ar-action").value, group: $("ar-group").value || null }); renderRules();
  });

  async function loadPolicy() {
    policy = await OGK.api("GET", base + "/policy");
    $("q-wd").value = policy.daily_quota_min.weekday; $("q-we").value = policy.daily_quota_min.weekend; $("grace").value = policy.grace_sec; $("idle").value = policy.idle_timeout_sec;
    $("g-games").value = policy.groups.games?.limit_min ?? ""; $("g-social").value = policy.groups.social?.limit_min ?? "";
    $("safesearch").checked = policy.safesearch; $("app-mode").value = policy.app_mode; $("off-days").value = policy.offline_max_days; $("fail").value = policy.fail_mode;
    const cats = $("cats"); cats.replaceChildren();
    for (const [k, v] of Object.entries(CAT)) {
      const sel = E("select", { id: "cat-" + k }, ...[["allow", "Cho phép"], ["block", "Chặn"], ["budget:games", "Tính vào ngân sách Trò chơi"], ["budget:social", "Tính vào ngân sách Mạng xã hội"]].map(([val, txt]) => E("option", { value: val }, txt)));
      sel.value = policy.categories[k]; cats.append(E("label", {}, v, sel));
    }
    renderGrid(); renderRules();
  }
  $("save").addEventListener("click", async () => {
    const m = $("pmsg"); m.className = "msg";
    const lim = v => v === "" ? null : parseInt(v, 10);
    policy.daily_quota_min = { weekday: +$("q-wd").value, weekend: +$("q-we").value }; policy.grace_sec = +$("grace").value; policy.idle_timeout_sec = +$("idle").value;
    policy.groups = {}; if ($("g-games").value !== "") policy.groups.games = { limit_min: lim($("g-games").value) }; if ($("g-social").value !== "") policy.groups.social = { limit_min: lim($("g-social").value) };
    for (const k of Object.keys(CAT)) policy.categories[k] = $("cat-" + k).value;
    policy.safesearch = $("safesearch").checked; policy.app_mode = $("app-mode").value; policy.offline_max_days = +$("off-days").value; policy.fail_mode = $("fail").value;
    try { const r = await OGK.api("PUT", base + "/policy", policy); m.textContent = "Đã lưu – phiên bản " + r.version; m.className = "msg ok"; await loadPolicy(); loadHero(); }
    catch (e) { m.textContent = e.message; }
  });

  // ---- thiết bị ----
  async function loadDevices() {
    kid = (await OGK.api("GET", "/api/children")).find(k => String(k.id) === id) || kid;
    const box = $("devs"); box.replaceChildren();
    if (!kid.devices.length) box.append(E("div", { class: "card" }, E("p", { class: "empty" }, "Chưa có máy nào. Tạo mã ghép ở trên rồi cài agent trên máy của con.")));
    for (const d of kid.devices) box.append(E("div", { class: "card" },
      E("div", { class: "dev-head" }, E("h3", {}, E("span", { class: "dot " + (d.revoked ? "off" : OGK.live(d.last_seen)), "aria-hidden": "true" }), d.hostname), E("small", {}, d.revoked ? "Đã thu hồi" : "Thấy lần cuối " + OGK.ago(d.last_seen) + " – trạng thái: " + (d.state || "?"))),
      d.revoked ? "" : E("div", { class: "row", style: "margin-top:10px" }, E("button", { onclick: () => sendCommand(d, "lock") }, "Khóa ngay"), E("button", { onclick: () => sendCommand(d, "unlock") }, "Mở khóa"), E("button", { onclick: () => sendCommand(d, "add_time", 15) }, "Cộng 15 phút"),
        E("button", { class: "ghost", onclick: () => sendCommand(d, "pause", 120) }, "Tạm nghỉ 2 giờ"), E("button", { class: "ghost", onclick: async () => { if (confirm("Thu hồi thiết bị này?")) { await OGK.api("DELETE", "/api/devices/" + d.id); loadDevices(); } } }, "Thu hồi"))));
  }
  $("pair").addEventListener("click", async () => { const r = await OGK.api("POST", base + "/pairing-code"); $("code").textContent = r.code; });
  $("wipe").addEventListener("click", async () => { if (confirm("Xóa TOÀN BỘ dữ liệu sử dụng của con? Không thể khôi phục.")) { const r = await OGK.api("DELETE", base + "/data"); alert("Đã xóa. Đã báo " + r.devices_notified + " máy xóa bộ đệm."); loadHero(); } });

  // ---- yêu cầu & nhật ký ----
  async function loadReqs() {
    const box = $("reqs"); box.replaceChildren();
    for (const r of (await OGK.api("GET", base + "/requests")).items) {
      const label = r.kind === "more_time" ? "Xin thêm giờ" : "Báo chặn nhầm: " + r.subject;
      const act = ok => async () => { const t = prompt("Lời nhắn cho con (tuỳ chọn)") || ""; try { await OGK.api("POST", "/api/requests/" + r.id + "/resolve", { approve: ok, response_text: t, minutes: 15 }); loadReqs(); loadHero(); } catch (e) { alert(e.message); } };
      box.append(E("div", { class: "card" }, E("h3", {}, r.status === "pending" ? E("mark", {}, label) : label), E("p", { class: "empty" }, OGK.when(r.created_at) + (r.note ? " – “" + r.note + "”" : "")),
        r.status === "pending" ? E("div", { class: "row" }, E("button", { onclick: act(true) }, "Đồng ý"), E("button", { class: "ghost", onclick: act(false) }, "Từ chối")) : E("p", {}, r.status === "approved" ? "Đã đồng ý. " : "Đã từ chối. ", r.response_text)));
    }
    if (!box.children.length) box.append(E("div", { class: "card" }, E("p", { class: "empty" }, "Con chưa gửi yêu cầu nào.")));
  }
  async function loadAudit() {
    const t = $("auditt"); t.replaceChildren(E("tr", {}, ...["Thời điểm", "Ai", "IP", "Hành động", "Chi tiết"].map(h => E("th", {}, h))));
    for (const a of (await OGK.api("GET", base + "/audit")).items) t.append(E("tr", {}, E("td", {}, OGK.when(a.ts)), E("td", {}, a.actor), E("td", {}, a.ip), E("td", {}, a.action), E("td", {}, a.summary)));
  }

  kid = (await OGK.api("GET", "/api/children")).find(k => String(k.id) === id);
  $("title").textContent = kid ? "Bảng điều khiển của " + kid.name : "Bảng điều khiển";
  await loadPolicy();
  await Promise.all([loadReport(), loadHero()]);
})();
