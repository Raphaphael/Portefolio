(function () {
  var reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var VELOCIDADE = 24;
  var PAUSA_AUTO = 1600;

  function Caixa(el) {
    this.el = el;
    this.falasEl = el.querySelector(".vn-falas");
    this.textos = Array.prototype.map.call(this.falasEl.querySelectorAll("p"), function (p) {
      return p.textContent.replace(/\s+/g, " ").trim();
    });
    this.nome = (el.querySelector(".vn-nome") || {}).textContent || "";
    this.rosto = el.querySelector(".vn-rosto");
    this.atual = -1;
    this.aEscrever = false;
    this.auto = false;
    this.lidas = [];
    this.falasEl.innerHTML = "";
  }

  Caixa.prototype.escrever = function (texto) {
    var self = this;
    clearInterval(this.temporizador);
    clearTimeout(this.esperaAuto);
    this.el.classList.remove("pronta");

    var p = document.createElement("p");
    p.className = "atual";
    var inteira = document.createElement("span");
    inteira.className = "visualmente-oculto";
    inteira.textContent = texto;
    this.visivel = document.createElement("span");
    this.visivel.setAttribute("aria-hidden", "true");
    p.append(inteira, this.visivel);
    this.falasEl.replaceChildren(p);
    this.textoAtual = texto;
    this.lidas.push(texto);
    this.atualizarHistorico();

    if (this.rosto && !reduzir) {
      this.rosto.classList.remove("pula");
      void this.rosto.offsetWidth;
      this.rosto.classList.add("pula");
    }

    if (reduzir) { this.terminar(); return; }
    this.aEscrever = true;
    var n = 0;
    this.temporizador = setInterval(function () {
      n += 1;
      self.visivel.textContent = texto.slice(0, n);
      if (n >= texto.length) self.terminar();
    }, VELOCIDADE);
  };

  Caixa.prototype.terminar = function () {
    var self = this;
    clearInterval(this.temporizador);
    this.aEscrever = false;
    this.visivel.textContent = this.textoAtual;
    if (this.el.hasAttribute("data-reage")) return;

    if (this.atual >= this.textos.length - 1) {
      this.el.classList.add("fim");
      this.el.classList.remove("pronta");
      this.ligarAuto(false);
    } else {
      this.el.classList.add("pronta");
      if (this.auto) this.esperaAuto = setTimeout(function () { self.avancar(); }, PAUSA_AUTO);
    }
  };

  Caixa.prototype.avancar = function () {
    if (this.el.classList.contains("fim")) return;
    if (this.aEscrever) { this.terminar(); return; }
    this.atual += 1;
    this.escrever(this.textos[this.atual]);
  };

  Caixa.prototype.saltar = function () {
    this.atual = this.textos.length - 1;
    this.lidas = this.textos.slice(0, -1);
    this.escrever(this.textos[this.atual]);
    this.terminar();
  };

  Caixa.prototype.ligarAuto = function (ligar) {
    this.auto = ligar;
    var botao = this.el.querySelector('[data-acao="auto"]');
    if (botao) botao.setAttribute("aria-pressed", String(ligar));
    if (ligar && !this.aEscrever && this.el.classList.contains("pronta")) this.avancar();
  };

  Caixa.prototype.atualizarHistorico = function () {
    var lista = this.el.querySelector(".vn-historico ol");
    if (!lista) return;
    var nome = this.nome;
    lista.replaceChildren.apply(lista, this.lidas.map(function (t) {
      var li = document.createElement("li");
      var b = document.createElement("b");
      b.textContent = nome;
      li.append(b, document.createTextNode(t));
      return li;
    }));
  };

  var caixas = [];
  document.querySelectorAll("[data-vn]").forEach(function (el) {
    var caixa = new Caixa(el);
    caixas.push(caixa);

    el.addEventListener("click", function (e) {
      if (e.target.closest("a, button, .vn-historico")) return;
      if (el.hasAttribute("data-reage")) { if (caixa.aEscrever) caixa.terminar(); return; }
      caixa.avancar();
    });

    var rapido = el.querySelector(".vn-rapido");
    if (rapido) {
      rapido.hidden = false;
      var painel = el.querySelector(".vn-historico");
      rapido.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        var acao = b.dataset.acao;
        if (acao === "saltar") caixa.saltar();
        if (acao === "auto") caixa.ligarAuto(!caixa.auto);
        if (acao === "historico") {
          painel.hidden = !painel.hidden;
          b.setAttribute("aria-expanded", String(!painel.hidden));
          if (!painel.hidden) painel.scrollTop = painel.scrollHeight;
        }
      });
    }

    if (!el.hasAttribute("data-reage")) {
      el.tabIndex = 0;
      el.setAttribute("aria-label", "Caixa de texto. Enter para continuar.");
      el.addEventListener("keydown", function (e) {
        if (e.target !== el) return;
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); caixa.avancar(); }
      });
    }
  });

  var comecar = function (caixa) {
    if (caixa.atual >= 0 || caixa.lidas.length) return;
    if (caixa.el.hasAttribute("data-reage")) caixa.escrever(caixa.textos[0]);
    else caixa.avancar();
  };
  if ("IntersectionObserver" in window) {
    var vista = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        var caixa = caixas.find(function (c) { return c.el === en.target; });
        comecar(caixa);
        vista.unobserve(en.target);
      });
    }, { threshold: 0.4 });
    caixas.forEach(function (c) { vista.observe(c.el); });
  } else {
    caixas.forEach(comecar);
  }

  var palavras = document.querySelectorAll(".palavras button");
  var fecharResposta = function (r) {
    if (!r) return;
    r.classList.remove("aberta");
    var anterior = r.previousElementSibling && r.previousElementSibling.querySelector("button");
    if (anterior) { anterior.classList.remove("escolhida"); anterior.setAttribute("aria-expanded", "false"); }
    var remover = function () { r.remove(); };
    if (reduzir) remover(); else setTimeout(remover, 340);
  };
  palavras.forEach(function (botao, i) {
    var id = "resposta-" + i;
    botao.setAttribute("aria-expanded", "false");
    botao.setAttribute("aria-controls", id);
    botao.addEventListener("click", function () {
      var li = botao.closest("li");
      var aberta = li.nextElementSibling && li.nextElementSibling.classList.contains("resposta");
      fecharResposta(document.querySelector(".resposta.aberta"));
      if (aberta) return;

      var r = document.createElement("li");
      r.className = "resposta";
      r.id = id;
      r.setAttribute("role", "status");
      var dentro = document.createElement("div");
      var balao = document.createElement("p");
      balao.className = "resposta-balao";
      var rosto = document.createElement("img");
      rosto.src = "assets/img/monika.jpg";
      rosto.alt = "";
      var texto = document.createElement("span");
      var nome = document.createElement("b");
      nome.textContent = "Raphael";
      texto.append(nome, document.createTextNode(botao.dataset.fala));
      balao.append(rosto, texto);
      dentro.append(balao);
      r.append(dentro);
      li.after(r);

      botao.classList.add("escolhida");
      botao.setAttribute("aria-expanded", "true");
      requestAnimationFrame(function () { requestAnimationFrame(function () { r.classList.add("aberta"); }); });
    });
  });

  document.querySelectorAll(".spoiler").forEach(function (s) {
    s.addEventListener("click", function () { s.setAttribute("aria-expanded", "true"); });
  });

  var ligacoes = document.querySelectorAll(".menu a");
  var seccoes = Array.prototype.map.call(ligacoes, function (a) {
    return document.querySelector(a.getAttribute("href"));
  });
  if ("IntersectionObserver" in window) {
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        ligacoes.forEach(function (a, i) {
          if (seccoes[i] === en.target) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    seccoes.forEach(function (s) { if (s) obs.observe(s); });
  }
})();

(function () {
  var ultimas = "";
  var cliques = 0;
  var relogio;

  function abrirSegredo() {
    if (document.querySelector(".segredo")) return;
    var anterior = document.activeElement;

    var cena = document.createElement("div");
    cena.className = "segredo";

    var janela = document.createElement("div");
    janela.className = "confirmar";
    janela.setAttribute("role", "alertdialog");
    janela.setAttribute("aria-modal", "true");
    janela.setAttribute("aria-labelledby", "segredo-frase");

    var frase = document.createElement("p");
    frase.id = "segredo-frase";
    frase.textContent = "Just Monika.";

    var ok = document.createElement("button");
    ok.type = "button";
    ok.textContent = "OK";

    janela.append(frase, ok);
    cena.append(janela);
    document.body.append(cena);
    ok.focus();

    var fechar = function () {
      document.removeEventListener("keydown", tecla, true);
      cena.classList.add("a-sair");
      setTimeout(function () {
        cena.remove();
        if (anterior && anterior.focus) anterior.focus();
      }, 180);
    };
    var tecla = function (e) {
      if (e.key === "Escape") { e.preventDefault(); fechar(); }
      if (e.key === "Tab") { e.preventDefault(); ok.focus(); }
    };
    ok.addEventListener("click", fechar);
    document.addEventListener("keydown", tecla, true);
  }

  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    if (e.target.closest && e.target.closest("input, textarea, [contenteditable]")) return;
    ultimas = (ultimas + e.key.toLowerCase()).slice(-6);
    if (ultimas === "monika") { ultimas = ""; abrirSegredo(); }
  });

  document.querySelectorAll(".chibi, .autocolante").forEach(function (el) {
    el.addEventListener("click", function () {
      cliques++;
      clearTimeout(relogio);
      relogio = setTimeout(function () { cliques = 0; }, 700);
      if (cliques >= 3) { cliques = 0; abrirSegredo(); }
    });
  });
})();
