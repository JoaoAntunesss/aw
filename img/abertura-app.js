/* Abertura das páginas das apps: um filme curto por cima da página, uma vez por sessão, que se salta com um toque.
   Não corre com "reduzir movimento", com poupança de dados, em ligações lentas ou quando o endereço já aponta para uma secção. */
(() => {
  const app = document.currentScript.dataset.app, R = document.documentElement, c = navigator.connection || {}, chave = "aw-abertura-" + app;
  const calma = matchMedia("(prefers-reduced-motion: reduce)").matches, lenta = c.saveData || /2g|3g/.test(c.effectiveType || "");
  let vi = false; try { vi = sessionStorage.getItem(chave); } catch (e) {}
  const st = document.createElement("style");
  st.textContent = `#abre{position:fixed;top:0;right:0;bottom:0;left:0;z-index:99;background:#03060d;display:grid;place-items:center;overflow:hidden;transition:opacity .8s}
#abre video{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block}
#abre button{position:absolute;right:16px;right:max(4vw,16px);bottom:24px;bottom:max(24px,env(safe-area-inset-bottom,0px));font-family:inherit;font-weight:600;font-size:1rem;min-height:44px;padding:0 20px;border-radius:22px;border:1px solid #ffffff66;background:#0b122099;color:#fff;cursor:pointer}
@media (max-aspect-ratio:4/5){#abre video{position:static;height:auto;aspect-ratio:748/720;-webkit-mask:linear-gradient(transparent,#000 14%,#000 86%,transparent);mask:linear-gradient(transparent,#000 14%,#000 86%,transparent)}}
.abre-on{overflow:hidden}
.hero .wrap{transition:opacity .7s,transform .9s cubic-bezier(.23,1,.32,1)}.hero .wrap+.wrap{transition-delay:.12s}
.abre-on .hero .wrap{opacity:0;transform:translateY(22px)}
.rever-ab{position:relative;z-index:3;background:none;border:0;padding:0;min-height:44px;font:inherit;font-size:.95rem;color:inherit;opacity:.8;text-decoration:underline;text-underline-offset:4px;cursor:pointer}`;
  document.head.append(st);
  let rever;
  function abrir() {
    if (document.getElementById("abre")) return;
    const d = document.createElement("div"), v = document.createElement("video"), s = document.createElement("button"); let fim = false, guarda;
    d.id = "abre"; Object.assign(s, { type: "button", textContent: "Saltar" });
    Object.assign(v, { muted: true, playsInline: true, preload: "auto", src: matchMedia("(max-aspect-ratio:4/5)").matches ? "img/abertura-m.mp4" : "img/abertura.mp4" });
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
    const EV = ["keydown", "wheel", "touchmove"];
    const acaba = () => { if (fim) return; fim = true; clearTimeout(guarda); R.classList.remove("abre-on"); d.style.opacity = 0; d.style.pointerEvents = "none"; setTimeout(() => d.remove(), 850);
      if (rever) rever.hidden = false; try { sessionStorage.setItem(chave, "1"); } catch (e) {} EV.forEach(n => removeEventListener(n, acaba)); };
    scrollTo(0, 0); R.classList.add("abre-on"); d.append(v, s); document.body.append(d); s.onclick = v.onended = v.onerror = acaba;
    v.ontimeupdate = () => { clearTimeout(guarda); guarda = setTimeout(acaba, 2500); };
    guarda = setTimeout(acaba, 4000); EV.forEach(n => addEventListener(n, acaba, { passive: true })); v.play().catch(acaba);
  }
  if (!calma && !lenta && !vi && !location.hash) abrir();
  document.addEventListener("DOMContentLoaded", () => {
    if (calma) return; const a = [...document.querySelectorAll(".hero .also")].pop(); if (!a) return;
    rever = document.createElement("button"); Object.assign(rever, { type: "button", className: "rever-ab", textContent: "Ver a abertura", onclick: abrir, hidden: !!document.getElementById("abre") }); a.after(rever);
  });
})();
