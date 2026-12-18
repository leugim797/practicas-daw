// Columna derecha: maná (10 segmentos), Reiniciar (con confirmación) y Sonido (apagado hasta la etapa 6).
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});
  var escena = Sello.escena;
  var partida = Sello.juego.partida;
  var elemento = Sello.ui.elemento;
  var MANA_MAXIMO = Sello.partida.MANA_MAXIMO;

  // Maná: título + cifra, 10 segmentos de abajo arriba y «Sin maná» cuando llega a 0.
  var panelMana = elemento('section', 'panel', null, escena.lienzo);
  panelMana.id = 'panelMana';
  panelMana.setAttribute('aria-label', 'Maná');
  var cabecera = elemento('div', 'mana-cabecera', null, panelMana);
  elemento('h2', '', 'Maná', cabecera);
  var cifraMana = elemento('span', 'mana-cifra', '', cabecera);
  cifraMana.id = 'cifraMana';
  var segmentosMana = elemento('div', 'mana-segmentos', null, panelMana);
  segmentosMana.id = 'segmentosMana';
  var avisoSinMana = elemento('span', 'mana-sin', 'Sin maná', panelMana);
  var segmentos = [];
  for (var i = 0; i < MANA_MAXIMO; i++) segmentos.push(elemento('span', 'segmento', null, segmentosMana));

  var manaAnterior = null;
  function dibujarMana() {
    var mana = partida.mana;
    cifraMana.textContent = mana + '/' + MANA_MAXIMO;
    panelMana.classList.toggle('sin-mana', mana === 0);
    avisoSinMana.style.visibility = mana === 0 ? 'visible' : 'hidden';
    segmentos.forEach(function (segmento, indice) {
      var lleno = indice < mana;
      segmento.classList.toggle('lleno', lleno);
      // Destello de 300 ms en los segmentos recién ganados.
      segmento.classList.remove('gana');
      if (lleno && manaAnterior !== null && indice >= manaAnterior) {
        void segmento.offsetWidth;
        segmento.classList.add('gana');
      }
    });
    manaAnterior = mana;
  }

  // Botón Reiniciar (920,456) y Sonido (920,508), ambos 112×44.
  var botonReiniciar = elemento('button', 'secundario', 'Reiniciar', escena.lienzo);
  botonReiniciar.id = 'botonReiniciar';
  botonReiniciar.type = 'button';

  var botonSonido = elemento('button', 'secundario', null, escena.lienzo);
  botonSonido.id = 'botonSonido';
  botonSonido.type = 'button';
  botonSonido.innerHTML = '<span id="notaSonido" aria-hidden="true">♪</span> Sonido';
  // aria-pressed = sonido activo; al silenciar, la nota se tacha (no solo color).
  function pintarSonido() {
    var activo = !Sello.sonido.estaSilenciado();
    botonSonido.setAttribute('aria-pressed', String(activo));
    document.getElementById('notaSonido').classList.toggle('nota-tachada', !activo);
  }
  botonSonido.addEventListener('click', function () {
    Sello.sonido.silenciar(!Sello.sonido.estaSilenciado());
    Sello.almacen.guardarSilencio(Sello.sonido.estaSilenciado());
    pintarSonido();
  });
  pintarSonido();

  // Diálogo de confirmación (400 de ancho sobre velo): foco inicial en Cancelar, Esc cancela.
  var velo = elemento('div', '', null, escena.lienzo);
  velo.id = 'dialogoReiniciar';
  velo.hidden = true;
  var dialogo = elemento('div', 'dialogo', null, velo);
  dialogo.setAttribute('role', 'alertdialog');
  dialogo.setAttribute('aria-modal', 'true');
  dialogo.setAttribute('aria-labelledby', 'tituloReiniciar');
  var titulo = elemento('p', '', '¿Reiniciar la partida? Se perderá el progreso.', dialogo);
  titulo.id = 'tituloReiniciar';
  var botones = elemento('div', 'dialogo-botones', null, dialogo);
  var botonConfirmar = elemento('button', 'secundario destruye', 'Reiniciar', botones);
  botonConfirmar.id = 'confirmarReiniciar';
  botonConfirmar.type = 'button';
  var botonCancelar = elemento('button', 'secundario', 'Cancelar', botones);
  botonCancelar.id = 'cancelarReiniciar';
  botonCancelar.type = 'button';

  function abrirDialogo() {
    velo.hidden = false;
    Sello.ui.bloquearFondo(velo, true);
    botonCancelar.focus();
  }

  function cerrarDialogo() {
    velo.hidden = true;
    Sello.ui.bloquearFondo(velo, false);
    botonReiniciar.focus();
  }

  botonReiniciar.addEventListener('click', abrirDialogo);
  botonCancelar.addEventListener('click', cerrarDialogo);
  // Partida nueva: recarga sin ?ejemplo para que Sello.partida.generar() cree otra.
  botonConfirmar.addEventListener('click', function () { location.href = location.pathname; });
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape' && !velo.hidden) { evento.stopImmediatePropagation(); cerrarDialogo(); }
  }, true);

  document.addEventListener('sello:cambio', dibujarMana);
  dibujarMana();
})();
