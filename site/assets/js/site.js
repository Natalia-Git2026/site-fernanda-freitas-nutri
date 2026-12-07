/* Fernanda Freitas · Nutrição e Saúde Feminina — script exclusivo da prévia.
   Sem dependências, sem rastreamento, sem coleta de dados. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Cabeçalho: estado ao rolar ---------- */
  var topo = document.querySelector('[data-topo]');
  function atualizaTopo() {
    if (topo) topo.classList.toggle('is-rolado', window.scrollY > 8);
  }
  atualizaTopo();
  window.addEventListener('scroll', atualizaTopo, { passive: true });

  /* ---------- Menu mobile (popover nativo + reserva para navegadores antigos) ---------- */
  var menu = document.querySelector('[data-menu]');
  var botaoMenu = document.querySelector('[data-menu-botao]');
  var temPopover = typeof HTMLElement !== 'undefined' && HTMLElement.prototype.hasOwnProperty('popover');

  function menuAberto() {
    if (!menu) return false;
    try { return menu.matches(':popover-open'); } catch (e) { return menu.classList.contains('is-aberto'); }
  }
  function fechaMenu() {
    if (!menu) return;
    if (temPopover) { if (menuAberto()) menu.hidePopover(); }
    else { menu.classList.remove('is-aberto'); sincronizaMenu(false); }
  }
  function sincronizaMenu(aberto) {
    if (botaoMenu) botaoMenu.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    document.body.style.overflow = aberto ? 'hidden' : '';
  }

  if (menu && botaoMenu) {
    if (temPopover) {
      menu.addEventListener('toggle', function (ev) {
        var aberto = ev.newState === 'open';
        sincronizaMenu(aberto);
        if (aberto) {
          var primeiro = menu.querySelector('.nav__lista a');
          if (primeiro) primeiro.focus();
        } else if (window.matchMedia('(max-width: 999px)').matches) {
          botaoMenu.focus();
        }
      });
    } else {
      // Navegadores sem suporte a popover: alternância por classe
      menu.removeAttribute('popover');
      botaoMenu.addEventListener('click', function () {
        var aberto = !menu.classList.contains('is-aberto');
        menu.classList.toggle('is-aberto', aberto);
        sincronizaMenu(aberto);
      });
      var fechar = menu.querySelector('.menu-fechar');
      if (fechar) fechar.addEventListener('click', fechaMenu);
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') fechaMenu(); });
    }

    menu.addEventListener('click', function (ev) {
      var link = ev.target.closest('a[href^="#"]');
      if (link) fechaMenu();
    });

    window.matchMedia('(min-width: 1000px)').addEventListener('change', function (mq) {
      if (mq.matches) fechaMenu();
    });
  }

  /* ---------- Seção ativa no menu ---------- */
  var linksMenu = Array.prototype.slice.call(document.querySelectorAll('.nav__lista a[href^="#"]'));
  var mapaSecoes = {
    inicio: 'inicio', acolhimento: 'inicio',
    atuacao: 'atuacao',
    sobre: 'sobre', valores: 'sobre',
    palestras: 'palestras', conteudos: 'palestras',
    contato: 'contato', agendar: 'contato'
  };
  function marcaAtivo(id) {
    linksMenu.forEach(function (a) {
      if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  if ('IntersectionObserver' in window && linksMenu.length) {
    var obsSecoes = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) marcaAtivo(mapaSecoes[e.target.id] || e.target.id);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(mapaSecoes).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) obsSecoes.observe(el);
    });
  }

  /* ---------- Revelação durante a rolagem ---------- */
  var alvos = Array.prototype.slice.call(document.querySelectorAll('.revelar, .desenhar, [data-linha-tempo]'));

  if ('IntersectionObserver' in window && !reduzMovimento.matches && alvos.length) {
    // Itens já visíveis na abertura não são ocultados (evita piscar).
    var alturaJanela = window.innerHeight;
    alvos.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < alturaJanela * 0.92 && r.bottom > 0) el.classList.add('is-visivel', 'is-concluido');
    });

    doc.classList.add('anima');

    var obsRevela = new IntersectionObserver(function (entradas, obs) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        el.classList.add('is-visivel');
        obs.unobserve(el);
        if (el.classList.contains('desenhar')) {
          // devolve o traço contínuo depois do desenho (garante nitidez)
          window.setTimeout(function () { el.classList.add('is-concluido'); }, 3200);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });

    alvos.forEach(function (el) {
      if (!el.classList.contains('is-visivel')) obsRevela.observe(el);
    });
  }

  /* ---------- Carrossel de temas ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-carrossel]'), function (car) {
    var trilho = car.querySelector('[data-trilho]');
    var ant = car.querySelector('[data-anterior]');
    var prox = car.querySelector('[data-proximo]');
    var status = car.querySelector('[data-status]');
    var progresso = car.querySelector('[data-progresso]');
    if (!trilho) return;
    car.classList.add('is-pronto');
    var itens = Array.prototype.slice.call(trilho.children);
    var total = itens.length;

    function passo() {
      return itens.length > 1 ? itens[1].offsetLeft - itens[0].offsetLeft : trilho.clientWidth;
    }
    function indiceAtual() {
      var esquerda = trilho.scrollLeft;
      var melhor = 0, dist = Infinity;
      itens.forEach(function (it, i) {
        var d = Math.abs(it.offsetLeft - itens[0].offsetLeft - esquerda);
        if (d < dist) { dist = d; melhor = i; }
      });
      return melhor;
    }
    function atualiza() {
      // Primeiro todas as leituras de layout, depois as escritas (evita reflow forçado)
      var largura = trilho.clientWidth, total_px = trilho.scrollWidth, esquerda = trilho.scrollLeft;
      var noFim = esquerda >= total_px - largura - 2;
      var visiveis = Math.max(1, Math.round(largura / passo()));
      var primeiro = noFim ? Math.max(0, total - visiveis) : indiceAtual();
      var ultimo = Math.min(total, primeiro + visiveis);
      if (progresso && total_px > 0 && largura > 0) {
        progresso.style.setProperty('--fracao', Math.min(1, largura / total_px).toFixed(4));
        progresso.style.setProperty('--posicao', (esquerda / largura).toFixed(4));
      }
      if (ant) ant.disabled = esquerda <= 2;
      if (prox) prox.disabled = noFim;
      if (status) {
        status.textContent = visiveis > 1
          ? (primeiro + 1) + '–' + ultimo + ' de ' + total
          : (primeiro + 1) + ' de ' + total;
      }
    }
    function vai(direcao) {
      trilho.scrollBy({ left: direcao * passo(), behavior: reduzMovimento.matches ? 'auto' : 'smooth' });
    }

    if (ant) ant.addEventListener('click', function () { vai(-1); });
    if (prox) prox.addEventListener('click', function () { vai(1); });

    trilho.addEventListener('keydown', function (ev) {
      if (ev.target !== trilho) return;
      if (ev.key === 'ArrowRight') { ev.preventDefault(); vai(1); }
      else if (ev.key === 'ArrowLeft') { ev.preventDefault(); vai(-1); }
      else if (ev.key === 'Home') { ev.preventDefault(); trilho.scrollTo({ left: 0 }); }
      else if (ev.key === 'End') { ev.preventDefault(); trilho.scrollTo({ left: trilho.scrollWidth }); }
    });

    var pendente = false;
    trilho.addEventListener('scroll', function () {
      if (pendente) return;
      pendente = true;
      window.requestAnimationFrame(function () { pendente = false; atualiza(); });
    }, { passive: true });
    window.addEventListener('resize', atualiza);
    window.requestAnimationFrame(atualiza);
  });
})();
