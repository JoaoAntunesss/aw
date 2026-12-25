/* Só é carregado por browsers antigos (Chrome abaixo do 88: boxes Android e TVs sem atualizações).
   Lê os estilos da página, troca o que esses browsers não entendem e acerta espaços e proporções. Escrito em JavaScript antigo de propósito. */
(function () {
  var W = window.innerWidth, H = window.innerHeight, razoes = [], D = document;
  function fecha(s, i) { for (var n = 0; i < s.length; i++) { if (s[i] === "(") n++; else if (s[i] === ")" && --n === 0) return i; } return -1; }
  function parte(s, sep) { var r = [], n = 0, a = ""; for (var i = 0; i < s.length; i++) { var c = s[i]; if (c === "(") n++; if (c === ")") n--; if (c === sep && !n) { r.push(a); a = ""; } else a += c; } r.push(a); return r; }
  function conta(s) { /* + - * / e parêntesis, sem eval por causa da política de segurança da página */
    var t = s.match(/\d*\.?\d+|[()+\-*\/]/g) || [], i = 0;
    function f() { var v; if (t[i] === "(") { i++; v = soma(); i++; return v; } if (t[i] === "-") { i++; return -f(); } if (t[i] === "+") i++; return parseFloat(t[i++]); }
    function prod() { var v = f(); while (t[i] === "*" || t[i] === "/") v = t[i++] === "*" ? v * f() : v / f(); return v; }
    function soma() { var v = prod(); while (t[i] === "+" || t[i] === "-") v = t[i++] === "+" ? v + prod() : v - prod(); return v; }
    var r = soma(); return isFinite(r) ? r : null;
  }
  /* conta em píxeis; null se depender de percentagens ou de variáveis */
  function px(e) {
    e = e.replace(/env\([^,()]*,\s*([^)]*)\)/g, "$1").replace(/calc\(/g, "(");
    if (/%|var\(|[a-z]+\(/.test(e)) return null;
    e = e.replace(/(\d*\.?\d+)(px|rem|em|vw|vh|svh|dvh|lvh)/g, function (_, n, u) { return "(" + n * (u === "px" ? 1 : /em$/.test(u) ? 16 : u === "vw" ? W / 100 : H / 100) + ")"; });
    if (!/^[\d\s.()+\-*\/]+$/.test(e)) return null;
    return conta(e);
  }
  var semMin = !(window.CSS && CSS.supports("width", "min(1px,2px)"));
  function contas(s) {
    var m; while ((m = /(^|[^a-z-])(clamp|min|max)\((?!.*[^a-z-](?:clamp|min|max)\()/.exec(s))) {
      var a = m.index + m[1].length, f = fecha(s, a), p = parte(s.slice(a + m[2].length + 1, f), ","), v = p.map(px), r;
      if (v.indexOf(null) < 0) r = (m[2] === "min" ? Math.min.apply(0, v) : m[2] === "max" ? Math.max.apply(0, v) : Math.max(v[0], Math.min(v[1], v[2]))) + "px";
      else r = "calc(" + p[m[2] === "clamp" ? 1 : v[0] === null ? 0 : p.length - 1] + ")";
      s = s.slice(0, a) + r + s.slice(f + 1);
    } return s;
  }
  function seletor(s) {
    s = s.replace(/:not\(\.builder \*\)/g, "").replace(/:focus-visible/g, ":focus").replace(/:where\(/g, ":is(");
    var i = s.indexOf(":is("); if (i < 0) return s;
    return parte(s, ",").map(function (x) { var i = x.indexOf(":is("); if (i < 0) return x; var f = fecha(x, i + 3);
      return parte(x.slice(i + 4, f), ",").map(function (o) { return seletor(/^[a-z]/.test(o.trim()) && /[^\s>+~]$/.test(x.slice(0, i)) ? x.slice(0, i) + x.slice(f + 1) : x.slice(0, i) + o.trim() + x.slice(f + 1)); }).join(","); }).join(",");
  }
  function lados(v) { v = parte(v.trim(), " ").filter(Boolean); return [v[0], v[1] || v[0], v[2] || v[0], v[3] || v[1] || v[0]]; }
  function valor(d, sel) {
    var i = d.indexOf(":"); if (i < 0) return d; var k = d.slice(0, i).trim(), v = d.slice(i + 1), imp = /!important/.test(v) ? "!important" : "", l;
    v = v.replace("!important", "").replace(/(\d)[sdl]vh/g, "$1vh");
    v = v.replace(/color-mix\(in srgb,\s*((?:var\([^)]*\)|[^,()])+?)\s+[\d.]+%,[^()]*\)/g, "$1");
    if (semMin) v = contas(v);
    if (k === "inset") { l = lados(v); return "top:" + l[0] + imp + ";right:" + l[1] + imp + ";bottom:" + l[2] + imp + ";left:" + l[3] + imp; }
    if ((l = /^(padding|margin)-(inline|block)$/.exec(k))) { var q = lados(v), z = l[2] === "inline" ? ["left", "right"] : ["top", "bottom"]; return l[1] + "-" + z[0] + ":" + q[0] + imp + ";" + l[1] + "-" + z[1] + ":" + q[1] + imp; }
    if (k === "border-block") return "border-top:" + v + imp + ";border-bottom:" + v + imp;
    if (k === "aspect-ratio") { if (razoes.indexOf(sel) < 0) razoes.push(sel); return "--razao:" + (v.trim() === "auto" ? "0" : "calc(" + v + ")") + ";--razao-t:" + v; }
    return k + ":" + v + imp;
  }
  function regras(css) {
    var out = "", i = 0; while (i < css.length) {
      var a = css.indexOf("{", i); if (a < 0) break; var n = 0, f = a; for (; f < css.length; f++) { if (css[f] === "{") n++; else if (css[f] === "}" && --n === 0) break; }
      var s = css.slice(i, a).trim(), c = css.slice(a + 1, f);
      if (/^@(media|supports)/.test(s)) out += s + "{" + regras(c) + "}\n";
      else if (s[0] === "@") out += s + "{" + c + "}\n";
      else { s = seletor(s); out += s + "{" + parte(c, ";").map(function (d) { return valor(d, s); }).join(";") + "}\n"; }
      i = f + 1;
    } return out;
  }
  [].forEach.call(D.querySelectorAll("style"), function (e) { try { e.textContent = regras(e.textContent.replace(/\/\*[\s\S]*?\*\//g, "")); } catch (x) {} });
  var extra = D.createElement("style"); extra.textContent = ".ih-exp{display:none}"; D.head.appendChild(extra);

  /* espaço entre elementos numa linha (gap) e proporções, que estes browsers ignoram */
  var temGap = true, espera;
  function acerta() {
    var t = D.querySelectorAll("body *"), i, e, c;
    if (!temGap) for (i = 0; i < t.length; i++) { e = t[i]; c = getComputedStyle(e); if (!/flex/.test(c.display) || e.getAttribute("data-gap") === String(e.children.length)) continue;
      var x = parseFloat(c.columnGap) || 0, y = parseFloat(c.rowGap) || 0; if (!x && !y) continue; e.setAttribute("data-gap", e.children.length);
      var col = /column/.test(c.flexDirection), wrap = c.flexWrap !== "nowrap", f = [].filter.call(e.children, function (k) { var s = getComputedStyle(k); return s.display !== "none" && s.position !== "absolute" && s.position !== "fixed"; });
      f.forEach(function (k, j) { if (col) { if (j) k.style.marginTop = y + "px"; } else if (wrap) { if (j < f.length - 1) k.style.marginRight = x + "px"; k.style.marginBottom = y + "px"; } else if (j) k.style.marginLeft = x + "px"; }); }
    razoes.forEach(function (s) { try { [].forEach.call(D.querySelectorAll(s), function (e) { var r = parte(getComputedStyle(e).getPropertyValue("--razao-t"), "/"), n = parseFloat(r[0]) / (parseFloat(r[1]) || 1); if (n && e.offsetWidth) e.style.height = e.offsetWidth / n + "px"; else e.style.height = ""; }); } catch (x) {} });
  }
  function daqui() { clearTimeout(espera); espera = setTimeout(acerta, 60); }
  D.addEventListener("DOMContentLoaded", function () {
    var d = D.createElement("div"); d.style.cssText = "display:flex;flex-direction:column;row-gap:1px;position:absolute"; d.innerHTML = "<i></i><i></i>"; D.body.appendChild(d); temGap = d.scrollHeight === 1; D.body.removeChild(d);
    acerta(); new MutationObserver(daqui).observe(D.body, { childList: true, subtree: true });
    window.addEventListener("resize", daqui); window.addEventListener("hashchange", daqui); window.addEventListener("load", daqui);
  });
})();
