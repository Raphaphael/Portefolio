(function () {
  var reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var temRato = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var raiz = document.documentElement;

  var abertura = document.querySelector(".entrada");
  if (abertura) {
    if (reduzir || sessionStorage.getItem("entrada-vista")) {
      abertura.remove();
    } else {
      sessionStorage.setItem("entrada-vista", "1");
      window.addEventListener("load", function () {
        setTimeout(function () {
          abertura.classList.add("sai");
          setTimeout(function () { abertura.remove(); }, 700);
        }, 1100);
      });
    }
  }

  if (temRato && !reduzir) {
    document.addEventListener("pointermove", function (e) {
      raiz.style.setProperty("--lx", e.clientX + "px");
      raiz.style.setProperty("--ly", e.clientY + "px");
      raiz.classList.add("luz-ativa");
    });
  }

  if (temRato && !reduzir) {
    var ponto = document.createElement("div");
    var anel = document.createElement("div");
    ponto.className = "cursor-ponto";
    anel.className = "cursor-anel";
    ponto.setAttribute("aria-hidden", "true");
    anel.setAttribute("aria-hidden", "true");
    document.body.append(ponto, anel);
    raiz.classList.add("cursor-proprio");

    var mx = -100, my = -100, ax = mx, ay = my, aMexer = false;
    var seguir = function () {
      ax += (mx - ax) * 0.18;
      ay += (my - ay) * 0.18;
      anel.style.transform = "translate(" + ax + "px," + ay + "px)";
      if (Math.abs(mx - ax) > 0.3 || Math.abs(my - ay) > 0.3) {
        requestAnimationFrame(seguir);
      } else {
        aMexer = false;
      }
    };
    document.addEventListener("pointermove", function (e) {
      mx = e.clientX; my = e.clientY;
      raiz.classList.add("cursor-mexeu");
      ponto.style.transform = "translate(" + mx + "px," + my + "px)";
      if (!aMexer) { aMexer = true; requestAnimationFrame(seguir); }
    });
    document.addEventListener("pointerover", function (e) {
      var alvo = e.target.closest("a, button, [data-tilt], .faixa span, .anel b");
      anel.classList.toggle("sobre", !!alvo);
    });
    document.addEventListener("pointerdown", function () { anel.classList.add("carrega"); });
    document.addEventListener("pointerup", function () { anel.classList.remove("carrega"); });
  }

  if (temRato && !reduzir) {
    document.querySelectorAll(".botao, .botao-linha, .filtro").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.25;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.35;
        b.style.translate = dx + "px " + dy + "px";
      });
      b.addEventListener("pointerleave", function () { b.style.translate = ""; });
    });
  }

  if (!reduzir) {
    var simbolos = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*+=<>";
    document.querySelectorAll(".topo .nav-link, .voltar, .link-tec").forEach(function (link) {
      var no = Array.prototype.find.call(link.childNodes, function (n) {
        return n.nodeType === 3 && n.textContent.trim();
      });
      if (!no) return;
      var original = no.textContent;
      var a_correr = false;
      link.addEventListener("pointerenter", function () {
        if (a_correr) return;
        a_correr = true;
        var passo = 0;
        var total = original.length;
        var t = setInterval(function () {
          no.textContent = original.split("").map(function (c, i) {
            if (c === " " || i < passo) return c;
            return simbolos[Math.floor(Math.random() * simbolos.length)];
          }).join("");
          passo += 0.6;
          if (passo >= total) {
            clearInterval(t);
            no.textContent = original;
            a_correr = false;
          }
        }, 28);
      });
    });
  }

  if (temRato && !reduzir) {
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      var forca = parseFloat(el.dataset.tilt) || 6;
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        el.style.setProperty("--rx", ((0.5 - py) * forca).toFixed(2) + "deg");
        el.style.setProperty("--ry", ((px - 0.5) * forca).toFixed(2) + "deg");
        el.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
        el.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
        el.classList.add("inclinado");
      });
      el.addEventListener("pointerleave", function () {
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
        el.classList.remove("inclinado");
      });
    });
  }

  var contadores = document.querySelectorAll("[data-contar]");
  if (contadores.length) {
    var formatar = function (n) { return n.toLocaleString("pt-PT"); };
    var contar = function (el) {
      var alvo = parseInt(el.dataset.contar, 10);
      if (reduzir) { el.textContent = formatar(alvo); return; }
      var inicio = performance.now(), dur = 1400;
      (function passo(agora) {
        var p = Math.min((agora - inicio) / dur, 1);
        var suave = 1 - Math.pow(1 - p, 3);
        el.textContent = formatar(Math.round(alvo * suave));
        if (p < 1) requestAnimationFrame(passo);
      })(inicio);
    };
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) { contar(en.target); obs.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    contadores.forEach(function (c) { obs.observe(c); });
  }

  if (!reduzir) {
    var pendente = false;
    var atualizar = function () {
      raiz.style.setProperty("--scroll", String(scrollY));
      pendente = false;
    };
    addEventListener("scroll", function () {
      if (!pendente) { pendente = true; requestAnimationFrame(atualizar); }
    }, { passive: true });
    atualizar();
  }

  var cabeca = document.querySelector(".abertura");
  if (cabeca && temRato && !reduzir) {
    var coord = cabeca.querySelector(".mira-coord");
    if (coord) {
      cabeca.addEventListener("pointermove", function (e) {
        var caixa = cabeca.getBoundingClientRect();
        var x = Math.round(e.clientX - caixa.left);
        var y = Math.round(e.clientY - caixa.top);
        cabeca.style.setProperty("--mx", x + "px");
        cabeca.style.setProperty("--my", y + "px");
        coord.textContent = "x " + x + "   y " + y;
        cabeca.classList.add("mira-ativa");
      });
      cabeca.addEventListener("pointerleave", function () {
        cabeca.classList.remove("mira-ativa");
      });
    }
  }
})();
