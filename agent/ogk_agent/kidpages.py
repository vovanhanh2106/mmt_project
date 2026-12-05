"""Màn hình minh bạch cho trẻ (NT1, NT3, NT5). Ngôn ngữ đơn giản cho học sinh cấp 1; HTML thuần, không gọi dịch vụ ngoài.
Cùng ngôn ngữ thiết kế "sổ liên lạc" với dashboard phụ huynh, nhưng chữ to, nút lớn, có vòng tròn thời gian."""
from __future__ import annotations
import html, math, time

CSS = """
:root{--paper:#F6F3FF;--sheet:#fff;--ink:#241C4A;--ink2:#5E5882;--violet:#4A2FA3;--violet-s:#E9E4FB;--red:#C93A34;--red-s:#FBE4E2;--hl:#FFE55C;--grass:#2A8553;--grass-s:#D9F1E3;--rule:#DAD8EC;--serif:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif}
@media (prefers-color-scheme:dark){:root{--paper:#14122A;--sheet:#1F1B40;--ink:#F0EDFF;--ink2:#B9B3DC;--violet:#B3A6FF;--violet-s:#2E2860;--red:#FF8F89;--red-s:#472B34;--hl:#E8CF3A;--grass:#6FD39A;--grass-s:#1F3D33;--rule:#342F60}}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,"Segoe UI",Roboto,Arial,sans-serif;background:var(--paper);color:var(--ink);font-size:19px;line-height:1.55}
.wrap{max-width:760px;margin:0 auto;padding:14px 16px 40px}
nav{display:flex;gap:8px;flex-wrap:wrap;padding:10px 0 4px}
nav a{display:inline-flex;align-items:center;gap:6px;padding:9px 16px;border-radius:999px;background:var(--sheet);border:2px solid var(--rule);color:var(--ink);text-decoration:none;font-weight:700;font-size:.9rem}
nav a:hover,nav a.on{background:var(--violet);border-color:var(--violet);color:var(--sheet)}
h1{font-family:var(--serif);font-size:clamp(1.8rem,7vw,2.5rem);margin:.5em 0 .3em;line-height:1.2}
h2{font-size:1.15rem;margin:0 0 .5em}
mark{background:linear-gradient(transparent 52%,var(--hl) 52%);color:inherit;padding:0 .1em}
.card{background:var(--sheet);border:2px solid var(--rule);border-radius:22px;padding:20px;margin:14px 0}
.card.margin{border-left:8px solid var(--red)}
.ring-card{display:flex;align-items:center;gap:22px;flex-wrap:wrap}
.ring{position:relative;width:170px;height:170px;flex:none}
.ring svg{width:100%;height:100%;transform:rotate(-90deg)}
.ring .bg{stroke:var(--violet-s)} .ring .fg{stroke:var(--violet);stroke-linecap:round;transition:stroke-dashoffset .6s}
.ring.warn .fg{stroke:var(--red)}
.ring .mid{position:absolute;inset:0;display:grid;place-content:center;text-align:center}
.ring .num{font-family:var(--serif);font-size:2.6rem;font-weight:700;line-height:1}
.ring .unit{font-size:.85rem;color:var(--ink2)}
.ring-text{flex:1;min-width:200px}
.ring-text p{margin:.2em 0}
.state{display:inline-block;padding:4px 14px;border-radius:999px;font-weight:800;font-size:.9rem;background:var(--grass-s);color:var(--grass)}
.state.warn{background:var(--hl);color:#241C4A} .state.bad{background:var(--red-s);color:var(--red)}
.btns{display:flex;flex-direction:column;gap:10px}
button{font:inherit;font-weight:800;border:0;border-radius:16px;padding:16px 20px;font-size:1.05rem;cursor:pointer;background:var(--violet);color:var(--sheet);text-align:left}
button.alt{background:var(--violet-s);color:var(--violet)}
button:active{transform:translateY(2px)}
:focus-visible,a:focus-visible{outline:4px solid var(--hl);outline-offset:2px}
ul.notes{list-style:none;margin:0;padding:0;display:grid;gap:10px}
ul.notes li{padding:12px 14px;border-radius:14px;background:var(--paper);border:1px solid var(--rule)}
.ok{color:var(--grass);font-weight:800}.no{color:var(--red);font-weight:800}
.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
.two .card{margin:0}
.bar{height:14px;background:var(--violet-s);border-radius:99px;overflow:hidden;margin:4px 0 12px}.bar i{display:block;height:100%;background:var(--violet);border-radius:99px}
.help{background:var(--hl);color:#241C4A;border-radius:18px;padding:14px 18px;font-weight:700;margin-top:18px}
.when{color:var(--ink2);font-size:.85rem}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
"""

NAV = [("", "🏠 Trang chủ"), ("what", "🔍 Máy ghi gì?"), ("today", "📊 Hôm nay"), ("rules", "📜 Ai đổi luật?")]


def page(title: str, body: str, token: str = "", active: str = "") -> str:
    q = f"?t={html.escape(token)}" if token else ""
    nav = "".join(f'<a href="/{p}{q}" class="{"on" if p == active else ""}">{t}</a>' for p, t in NAV)
    return (f"<!doctype html><html lang=vi><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'>"
            f"<meta name=color-scheme content='light dark'><title>{html.escape(title)}</title><style>{CSS}</style>"
            f"<div class=wrap><nav aria-label='Menu'>{nav}</nav><h1>{html.escape(title)}</h1>{body}"
            f"<div class=help>Cần người giúp đỡ? Gọi tổng đài bảo vệ trẻ em <b>111</b> (miễn phí).</div></div></html>")


def fmt_min(sec) -> str:
    sec = int(sec or 0)
    return f"{sec // 3600} giờ {sec % 3600 // 60} phút" if sec >= 3600 else f"{sec // 60} phút"


STATES = {"ok": ("Đang ổn", ""), "warn": ("Sắp hết giờ", "warn"), "grace": ("Hãy lưu bài nhé", "warn"), "locked": ("Máy đang khóa", "bad"),
          "paused": ("Bố/Mẹ tạm nghỉ luật", ""), "degraded_open": ("Chưa nối được máy chủ", "warn"), "no_policy": ("Đang chờ luật từ Bố/Mẹ", "warn")}


def ring(status: dict) -> str:
    rem, used = status.get("remaining_sec"), status.get("used_sec") or 0
    c = 2 * math.pi * 54
    frac = 1.0 if rem is None else (rem / (rem + used) if (rem + used) > 0 else 0)
    warn = rem is not None and rem <= 600
    num = "∞" if rem is None else str(max(0, int(rem // 60)))
    unit = "không giới hạn" if rem is None else "phút còn lại"
    return (f'<div class="ring{" warn" if warn else ""}" role=img aria-label="{html.escape(num)} {html.escape(unit)}">'
            f'<svg viewBox="0 0 120 120"><circle class=bg cx=60 cy=60 r=54 fill=none stroke-width=11 />'
            f'<circle class=fg cx=60 cy=60 r=54 fill=none stroke-width=11 stroke-dasharray="{c:.1f}" stroke-dashoffset="{c * (1 - max(0, min(1, frac))):.1f}" /></svg>'
            f'<div class=mid><span class=num>{num}</span><span class=unit>{unit}</span></div></div>')


STATUS_ICON = {"pending": ("⏳", "Đang chờ Bố/Mẹ"), "approved": ("✅", "Bố/Mẹ đồng ý"), "denied": ("❌", "Bố/Mẹ chưa đồng ý")}


def home(status: dict, requests: list, token: str) -> str:
    label, cls = STATES.get(status.get("state", ""), ("Đang ổn", ""))
    who = html.escape(status.get("set_by") or "Bố/Mẹ")
    reqs = "".join(
        f"<li><b>{'Xin thêm giờ' if r.get('kind') == 'more_time' else 'Báo chặn nhầm: ' + html.escape(r.get('subject', ''))}</b><br>"
        f"{STATUS_ICON.get(r.get('status', ''), ('', ''))[0]} {html.escape(r.get('response_text') or STATUS_ICON.get(r.get('status', ''), ('', ''))[1])}</li>" for r in requests[:6]
    ) or "<li>Em chưa gửi yêu cầu nào. Cần gì cứ nhờ Bố/Mẹ nhé!</li>"
    js = """<script>
async function send(kind,subject){const note=prompt('Em muốn nhắn gì cho Bố/Mẹ? (không bắt buộc)')||'';
const r=await fetch('/api/request'+location.search,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,subject,note})});
alert(r.ok?'Đã gửi cho Bố/Mẹ rồi nhé!':'Chưa gửi được, em thử lại sau nhé.');location.reload()}
document.getElementById('more').onclick=()=>send('more_time','more_time');
document.getElementById('wrong').onclick=()=>{const d=prompt('Trang nào bị chặn nhầm? (ví dụ: vietjack.com)');if(d)send('unblock',d)};
</script>"""
    return page("Chào em!", f"""
<section class="card margin ring-card">{ring(status)}
<div class="ring-text"><span class="state {cls}">{label}</span>
<p>Hôm nay em đã dùng máy <mark>{fmt_min(status.get('used_sec'))}</mark>.</p>
<p class=when>Luật do <b>{who}</b> đặt. Mọi thay đổi em đều xem được ở mục “Ai đổi luật?”.</p></div></section>
<section class="card btns"><button id=more>⏰ Xin thêm giờ</button><button id=wrong class=alt>🙋 Em nghĩ trang này bị chặn nhầm</button></section>
<section class=card><h2>Yêu cầu của em</h2><ul class=notes>{reqs}</ul></section>{js}""", token, "")


def what() -> str:
    return page("Ứng dụng này ghi nhận gì về em?", """
<div class=two>
<section class=card><h2 class=ok>✔ Máy CÓ ghi</h2><ul class=notes><li>Tên chương trình em mở (ví dụ: <i>Minecraft</i>)</li>
<li>Tên chính của trang web em vào (ví dụ: <i>youtube.com</i>)</li><li>Em dùng trong bao lâu</li><li>Lúc nào</li></ul></section>
<section class=card><h2 class=no>✘ Máy KHÔNG ghi</h2><ul class=notes><li>Em gõ chữ gì trên bàn phím</li><li>Tin nhắn, thư, bài làm của em</li>
<li>Hình chụp màn hình</li><li>Địa chỉ đầy đủ của trang web, tiêu đề trang</li></ul></section></div>
<section class="card margin"><p>Bố/Mẹ xem được <mark>đúng những điều này</mark> – em cũng xem được ở mục “Hôm nay”.</p>
<p>Biểu tượng của chương trình luôn hiện ở góc màn hình để em biết nó đang chạy. Dữ liệu tự xóa sau 90 ngày.</p></section>""", "", "what")


def today(summary: dict, token: str = "") -> str:
    apps, doms = summary.get("top_apps", []), summary.get("top_domains", [])
    mx = max([a["seconds"] for a in apps] + [1]); md = max([d["count"] for d in doms] + [1])
    arows = "".join(f"<div><b>{html.escape(a['name'])}</b> – {fmt_min(a['seconds'])}<div class=bar><i style='width:{int(100 * a['seconds'] / mx)}%'></i></div></div>" for a in apps) or "<p>Chưa có gì.</p>"
    drows = "".join(f"<div><b>{html.escape(d['name'])}</b> – {d['count']} lần<div class=bar><i style='width:{int(100 * d['count'] / md)}%'></i></div></div>" for d in doms) or "<p>Chưa có gì.</p>"
    return page("Hôm nay em đã dùng gì?", f"""
<section class="card margin"><p>Em đã dùng máy <mark>{fmt_min(summary.get('total_sec'))}</mark>.
Có <b>{summary.get('blocked', 0)}</b> lần máy chặn giúp em.</p></section>
<div class=two><section class=card><h2>🧩 Chương trình em dùng nhiều</h2>{arows}</section><section class=card><h2>🌐 Trang web em hay vào</h2>{drows}</section></div>""", token, "today")


def rules(audit: list, token: str = "") -> str:
    rows = "".join(f"<li><span class=when>{time.strftime('%d/%m %H:%M', time.localtime(a['ts']))}</span><br><b>{html.escape(a['actor'])}</b>: {html.escape(a['summary'])}</li>" for a in audit) or "<li>Chưa có thay đổi nào.</li>"
    return page("Ai đã đổi luật?", f"<section class='card margin'><p>Mỗi lần Bố/Mẹ đổi luật, em đều được biết ở đây.</p><ul class=notes>{rows}</ul></section>", token, "rules")
