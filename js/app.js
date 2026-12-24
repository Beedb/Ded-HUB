(function () {
  'use strict';

  var NOMES = {
    nivel: { iniciante: 'Iniciante', intermediario: 'Intermediário', avancado: 'Avançado' },
    tipo: { documentacao: 'Documentação', artigo: 'Artigo', curso: 'Curso', ferramenta: 'Ferramenta', forum: 'Fórum' },
    idioma: { pt: 'Português', en: 'Inglês' }
  };
  var SECOES = ['inicio', 'html', 'css', 'ferramentas', 'pratica', 'duvidas', 'sobre'];
  var COM_FILTRO = ['html', 'css', 'ferramentas', 'pratica', 'busca'];
  var NOME_SECAO = { html: 'HTML', css: 'CSS', ferramentas: 'Ferramentas', pratica: 'Prática', duvidas: 'Dúvidas', geral: 'Geral' };

  var estado = { secao: 'inicio', busca: '', filtros: { nivel: null, tipo: null, idioma: null } };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function semAcento(s) {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  // ---------- dados ----------

  function daSecao(secao) {
    if (secao === 'busca') {
      var q = semAcento(estado.busca.trim());
      if (!q) return [];
      var termos = q.split(/\s+/);
      return RECURSOS.filter(function (r) {
        var texto = semAcento([r.titulo, r.desc, r.site, r.autor || ''].join(' '));
        return termos.every(function (t) { return texto.indexOf(t) !== -1; });
      });
    }
    return RECURSOS.filter(function (r) { return r.secoes.indexOf(secao) !== -1; });
  }

  function passa(r, ignorar) {
    return Object.keys(estado.filtros).every(function (g) {
      var v = estado.filtros[g];
      return g === ignorar || !v || r[g] === v;
    });
  }

  // ---------- desenho ----------

  function meta(r) {
    var partes = [];
    if (r.nivel) partes.push(NOMES.nivel[r.nivel]);
    partes.push(NOMES.tipo[r.tipo]);
    partes.push(r.idioma === 'pt' ? 'em português' : 'em inglês');
    return partes.join(' · ');
  }

  function item(r, mostrarSecao) {
    var autor = r.autor
      ? ' · mantido por <a href="https://github.com/' + esc(r.autor) + '" target="_blank" rel="noopener">' + esc(r.autor) + '</a>'
      : '';
    var onde = mostrarSecao
      ? '<span class="onde">' + esc(r.secoes.map(function (s) { return NOME_SECAO[s]; }).join(', ')) + '</span>'
      : '';
    return '<li class="item nivel-' + esc(r.nivel || 'forum') + '">' +
      '<p class="item-site">' + esc(r.site) + autor + onde + '</p>' +
      '<h3><a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.titulo) + '</a></h3>' +
      '<p class="item-desc">' + esc(r.desc) + '</p>' +
      '<p class="item-meta">' + esc(meta(r)) + '</p>' +
      '</li>';
  }

  function duvida(r) {
    return '<li class="item duvida">' +
      '<p class="item-site">' + esc(r.site) + '</p>' +
      '<h3><a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.titulo) + '</a></h3>' +
      '<p class="item-desc">' + esc(r.desc) + '</p>' +
      '</li>';
  }

  function vazio() {
    return '<li class="vazio">Nada com esses filtros. <button type="button" class="link" data-acao="limpar">Limpar filtros</button></li>';
  }

  function desenharLista(secao) {
    var pagina = $('#pagina-' + secao);
    var lista = $('.lista', pagina);
    var todos = daSecao(secao);
    var visiveis = todos.filter(function (r) { return passa(r); });
    var contagem = $('.contagem', pagina);

    if (secao === 'busca') {
      $('h1', pagina).textContent = 'Busca: ' + estado.busca.trim();
      if (!todos.length) {
        lista.innerHTML = '<li class="vazio">Não achei nada com “' + esc(estado.busca.trim()) + '”. Tente outra palavra, como flexbox ou unidades.</li>';
        contagem.textContent = '';
        return;
      }
    }
    lista.innerHTML = visiveis.length ? visiveis.map(function (r) { return item(r, secao === 'busca'); }).join('') : vazio();
    contagem.textContent = visiveis.length === todos.length
      ? todos.length + (todos.length === 1 ? ' material' : ' materiais')
      : visiveis.length + ' de ' + todos.length + ' materiais';
  }

  function desenharDuvidas() {
    $('#pagina-duvidas .lista').innerHTML = daSecao('duvidas').map(duvida).join('');
  }

  function sortear() {
    var pool = RECURSOS.filter(function (r) { return r.destaque; });
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    $('#lista-sorteio').innerHTML = pool.slice(0, 4).map(function (r) { return item(r, false); }).join('');
  }

  function desenharFiltros() {
    var base = daSecao(estado.secao);
    $$('.filtro-grupo').forEach(function (grupoEl) {
      var g = grupoEl.dataset.grupo;
      var linhas = Object.keys(NOMES[g]).map(function (v) {
        var n = base.filter(function (r) { return r[g] === v && passa(r, g); }).length;
        var ativo = estado.filtros[g] === v;
        if (!n && !ativo) return '';
        return '<li><button type="button" data-grupo="' + g + '" data-valor="' + v + '" aria-pressed="' + ativo + '">' +
          '<span>' + NOMES[g][v] + '</span><span class="n">' + n + '</span></button></li>';
      }).join('');
      $('ul', grupoEl).innerHTML = linhas;
      grupoEl.hidden = !linhas;
    });
    var algum = Object.keys(estado.filtros).some(function (g) { return estado.filtros[g]; });
    $('#limpar').hidden = !algum;
  }

  function desenhar() {
    var s = estado.secao;
    $$('.pagina').forEach(function (p) { p.hidden = p.id !== 'pagina-' + s; });
    $$('.abas a').forEach(function (a) {
      if (a.dataset.secao === s) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    var comFiltro = COM_FILTRO.indexOf(s) !== -1;
    $('#filtros').hidden = !comFiltro;
    document.body.classList.toggle('sem-filtro', !comFiltro);
    if (comFiltro) { desenharLista(s); desenharFiltros(); }
    document.title = s === 'inicio' ? 'Ded Hub' : ($('#pagina-' + s + ' h1').textContent + ' · Ded Hub');
  }

  // ---------- navegação ----------

  function lerEndereco() {
    var h = location.hash.replace('#', '');
    if (h === 'conteudo') return;
    if (h.indexOf('busca=') === 0) {
      estado.busca = decodeURIComponent(h.slice(6));
      $('#busca').value = estado.busca;
      estado.secao = estado.busca.trim() ? 'busca' : 'inicio';
    } else {
      estado.secao = SECOES.indexOf(h) !== -1 ? h : 'inicio';
      if (estado.busca) { estado.busca = ''; $('#busca').value = ''; }
    }
    desenhar();
  }

  var espera;
  function aoDigitar() {
    clearTimeout(espera);
    espera = setTimeout(function () {
      estado.busca = $('#busca').value;
      if (estado.busca.trim()) {
        history.replaceState(null, '', '#busca=' + encodeURIComponent(estado.busca.trim()));
        estado.secao = 'busca';
      } else if (estado.secao === 'busca') {
        history.replaceState(null, '', '#inicio');
        estado.secao = 'inicio';
      }
      desenhar();
    }, 120);
  }

  function limpar() {
    estado.filtros = { nivel: null, tipo: null, idioma: null };
    desenhar();
  }

  // ---------- tema ----------

  var raiz = document.documentElement;
  function rotulosTema() {
    $('#botao-tema').textContent = raiz.dataset.tema === 'escuro' ? 'Claro' : 'Escuro';
    $('#botao-cor').textContent = raiz.dataset.cor === 'vinho' ? 'Preto e branco' : 'Vinho';
  }

  // ---------- eventos ----------

  $('#busca').addEventListener('input', aoDigitar);
  $('#busca').addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { this.value = ''; aoDigitar(); }
  });
  document.addEventListener('keydown', function (e) {
    var digitando = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
    if (e.key === '/' && !digitando) { e.preventDefault(); $('#busca').focus(); }
  });

  $('#filtros').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-grupo]');
    if (!b) return;
    var g = b.dataset.grupo, v = b.dataset.valor;
    estado.filtros[g] = estado.filtros[g] === v ? null : v;
    desenhar();
  });
  $('#limpar').addEventListener('click', limpar);
  $('main').addEventListener('click', function (e) {
    if (e.target.closest('[data-acao="limpar"]')) limpar();
  });

  $$('.trilha a[data-busca]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      location.hash = 'busca=' + a.dataset.busca;
      window.scrollTo(0, 0);
    });
  });

  $('#sortear').addEventListener('click', sortear);

  $('#botao-tema').addEventListener('click', function () {
    raiz.dataset.tema = raiz.dataset.tema === 'escuro' ? 'claro' : 'escuro';
    localStorage.setItem('dedhub-tema', raiz.dataset.tema);
    rotulosTema();
  });
  $('#botao-cor').addEventListener('click', function () {
    raiz.dataset.cor = raiz.dataset.cor === 'vinho' ? 'pb' : 'vinho';
    localStorage.setItem('dedhub-cor', raiz.dataset.cor);
    rotulosTema();
  });

  // no celular os filtros começam fechados
  var celular = matchMedia('(max-width: 760px)');
  if (celular.matches) $('#filtros').open = false;
  $('#filtros summary').addEventListener('click', function (e) {
    if (!celular.matches) e.preventDefault();
  });

  window.addEventListener('hashchange', lerEndereco);
  rotulosTema();
  sortear();
  desenharDuvidas();
  lerEndereco();
})();
