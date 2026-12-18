// Grimorio: vista con los 4 hechizos. Costes y reglas salen de Sello.hechizos; aquí solo se dibujan y se lanzan.
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});
  var escena = Sello.escena;
  var juego = Sello.juego;
  var partida = juego.partida;
  var elemento = Sello.ui.elemento;
  var COSTES = Sello.hechizos.COSTES;
  var MANA_MAXIMO = Sello.partida.MANA_MAXIMO;
  var MS_PULSO = 1500;

  // Textos de cada hechizo y página donde van (1-2 izquierda, 3-4 derecha). conAnillo = pide anillo 1-5.
  var HECHIZOS = [
    { clave: 'revelacion', nombre: 'Revelación', efecto: 'Dice si la runa secreta del anillo es alta o baja.', conAnillo: true },
    { clave: 'anclaje', nombre: 'Anclaje', efecto: 'Fija el anillo: ya no se mueve con su gemelo ni solo.', conAnillo: true },
    { clave: 'clarividencia', nombre: 'Clarividencia', efecto: 'Apaga la mitad de las runas incorrectas del anillo.', conAnillo: true },
    { clave: 'aliento', nombre: 'Aliento de fuego', efecto: 'Vuelve a encender una vela apagada: recuperas un intento.', conAnillo: false },
  ];

  // Botón Grimorio de la columna derecha (920,92 · 112×56).
  var botonGrimorio = elemento('button', 'secundario', 'Grimorio', escena.lienzo);
  botonGrimorio.id = 'botonGrimorio';
  botonGrimorio.type = 'button';
  botonGrimorio.setAttribute('aria-expanded', 'false');

  // Vista a pantalla completa (z 20): imagen del libro, dos páginas, maná, mensaje y Cerrar.
  var vista = elemento('div', '', null, escena.lienzo);
  vista.id = 'vistaGrimorio';
  vista.hidden = true;
  vista.setAttribute('role', 'dialog');
  vista.setAttribute('aria-modal', 'true');
  vista.setAttribute('aria-label', 'Grimorio');
  var fondo = elemento('img', 'fondo-vista', null, vista);
  fondo.src = 'img/grimorio.webp';
  fondo.alt = '';
  var paginaIzquierda = elemento('div', 'pagina-grimorio', null, vista);
  paginaIzquierda.id = 'paginaGrimorioIzq';
  var paginaDerecha = elemento('div', 'pagina-grimorio', null, vista);
  paginaDerecha.id = 'paginaGrimorioDer';

  var manaGrimorio = elemento('div', 'panel', null, vista);
  manaGrimorio.id = 'manaGrimorio';
  elemento('h2', '', 'Maná', manaGrimorio);
  var cifraGrimorio = elemento('span', 'mana-cifra', '', manaGrimorio);
  var mensaje = elemento('p', 'panel', '', vista);
  mensaje.id = 'mensajeGrimorio';
  mensaje.setAttribute('role', 'status');

  var botonCerrar = elemento('button', 'secundario', '✕', vista);
  botonCerrar.id = 'botonCerrarGrimorio';
  botonCerrar.type = 'button';
  botonCerrar.setAttribute('aria-label', 'Cerrar');

  // Un bloque por hechizo: nombre, coste, efecto, selector de anillo (o botón Lanzar) y aviso de falta de maná.
  var tarjetas = HECHIZOS.map(function (hechizo, indice) {
    var Clave = hechizo.clave.charAt(0).toUpperCase() + hechizo.clave.slice(1);
    var tarjeta = elemento('section', 'hechizo', null, indice < 2 ? paginaIzquierda : paginaDerecha);
    tarjeta.id = 'hechizo' + Clave;
    tarjeta.setAttribute('aria-labelledby', 'nombre' + Clave);
    elemento('h3', '', hechizo.nombre, tarjeta).id = 'nombre' + Clave;
    elemento('p', 'hechizo-coste', 'Cuesta ' + COSTES[hechizo.clave] + ' de maná', tarjeta);
    elemento('p', 'hechizo-efecto', hechizo.efecto, tarjeta);
    var botones = [];
    if (hechizo.conAnillo) {
      elemento('p', 'hechizo-etiqueta', 'Lanzar en el anillo:', tarjeta);
      var selector = elemento('div', 'selector-anillo', null, tarjeta);
      selector.id = 'selector' + Clave;
      // El Anclaje solo admite los anillos 3, 4 y 5.
      for (var numero = hechizo.clave === 'anclaje' ? 3 : 1; numero <= 5; numero++) {
        var boton = elemento('button', 'boton-anillo', String(numero), selector);
        boton.id = 'lanzar' + Clave + numero;
        boton.type = 'button';
        boton.setAttribute('aria-label', hechizo.nombre + ' en el anillo ' + numero);
        boton.addEventListener('click', lanzar.bind(null, hechizo, numero - 1));
        botones.push(boton);
      }
    } else {
      var lanzarAliento = elemento('button', 'boton-lanzar', 'Lanzar', tarjeta);
      lanzarAliento.id = 'lanzar' + Clave;
      lanzarAliento.type = 'button';
      lanzarAliento.addEventListener('click', lanzar.bind(null, hechizo, undefined));
      botones.push(lanzarAliento);
    }
    var falta = elemento('p', 'hechizo-falta', '', tarjeta);
    falta.id = 'falta' + Clave;
    return { hechizo: hechizo, tarjeta: tarjeta, botones: botones, falta: falta };
  });

  // Maná: si no alcanza para un hechizo se apaga con aria-disabled y un texto que lo explica.
  function dibujar() {
    cifraGrimorio.textContent = partida.mana + '/' + MANA_MAXIMO;
    tarjetas.forEach(function (item) {
      var coste = COSTES[item.hechizo.clave];
      var sinMana = partida.mana < coste;
      item.tarjeta.classList.toggle('sin-mana', sinMana);
      item.falta.textContent = sinMana ? 'Necesitas ' + coste + ' de maná; tienes ' + partida.mana + '.' : '';
      item.botones.forEach(function (boton) {
        if (sinMana) boton.setAttribute('aria-disabled', 'true'); else boton.removeAttribute('aria-disabled');
        if (sinMana) boton.setAttribute('aria-describedby', item.falta.id); else boton.removeAttribute('aria-describedby');
      });
    });
  }

  function decir(texto, error) {
    mensaje.textContent = texto;
    mensaje.classList.toggle('error', !!error);
  }

  // Último efecto: al cerrar el grimorio se avisa en la habitación y se resalta el anillo afectado.
  var ultimo = null;

  function lanzar(hechizo, anillo, evento) {
    if (evento.currentTarget.getAttribute('aria-disabled') === 'true') {
      decir(tarjetas.filter(function (item) { return item.hechizo === hechizo; })[0].falta.textContent, true);
      return;
    }
    if (hechizo.clave === 'aliento') {
      // Se pregunta a la lógica con una copia y maná de sobra, para no duplicar su regla ni cobrar nada.
      var prueba = JSON.parse(JSON.stringify(partida));
      prueba.mana = 99;
      var posible = Sello.hechizos.lanzar(prueba, 'aliento');
      if (!posible.ok && posible.motivo === 'sin-velas-apagadas') { decir(posible.mensaje + '.', true); return; }
      abrirDialogo();
      return;
    }
    ejecutar(hechizo, anillo);
  }

  function ejecutar(hechizo, anillo) {
    var resultado = Sello.hechizos.lanzar(partida, hechizo.clave, anillo);
    if (!resultado.ok) { decir(resultado.mensaje + '.', true); return; }
    var texto = resultado.mensaje;
    if (hechizo.clave === 'revelacion') texto = 'Anillo ' + (anillo + 1) + ': ' + (resultado.alta ? 'la runa secreta es alta ▲' : 'la runa secreta es baja ▼');
    else if (anillo !== undefined) texto = 'Anillo ' + (anillo + 1) + ': ' + texto.charAt(0).toLowerCase() + texto.slice(1);
    decir(texto + '.', false);
    ultimo = { texto: texto, anillo: anillo };
    juego.dibujarSello(); // repinta anillos, velas y maná (evento sello:cambio)
    dibujar();
  }

  // Diálogo de Aliento de fuego, dentro de la vista (z 30): foco inicial en Cancelar, Esc cancela, el resto queda inerte.
  var velo = elemento('div', '', null, vista);
  velo.id = 'dialogoAliento';
  velo.hidden = true;
  var dialogo = elemento('div', 'dialogo', null, velo);
  dialogo.setAttribute('role', 'alertdialog');
  dialogo.setAttribute('aria-modal', 'true');
  dialogo.setAttribute('aria-labelledby', 'tituloAliento');
  elemento('p', '', '¿Lanzar Aliento de fuego? Volverá a encender una vela apagada.', dialogo).id = 'tituloAliento';
  var botonesDialogo = elemento('div', 'dialogo-botones', null, dialogo);
  var botonConfirmar = elemento('button', 'secundario destruye', 'Lanzar', botonesDialogo);
  botonConfirmar.id = 'confirmarAliento';
  botonConfirmar.type = 'button';
  var botonCancelar = elemento('button', 'secundario', 'Cancelar', botonesDialogo);
  botonCancelar.id = 'cancelarAliento';
  botonCancelar.type = 'button';

  function inertarVista(inerte) {
    Array.prototype.forEach.call(vista.children, function (hijo) { if (hijo !== velo) hijo.inert = inerte; });
  }
  function abrirDialogo() {
    velo.hidden = false;
    inertarVista(true);
    botonCancelar.focus();
  }
  function cerrarDialogo() {
    velo.hidden = true;
    inertarVista(false);
    document.getElementById('lanzarAliento').focus();
  }
  botonCancelar.addEventListener('click', cerrarDialogo);
  botonConfirmar.addEventListener('click', function () {
    cerrarDialogo();
    ejecutar(HECHIZOS[3], undefined);
  });
  // En captura y antes que el Esc del grimorio: cancela el diálogo sin cerrar la vista.
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape' && !velo.hidden) { evento.stopImmediatePropagation(); cerrarDialogo(); }
  }, true);

  function abrir() {
    dibujar();
    decir('', false);
    ultimo = null;
    vista.hidden = false;
    botonGrimorio.setAttribute('aria-expanded', 'true');
    Sello.ui.bloquearFondo(vista, true);
    botonCerrar.focus();
  }

  function cerrar() {
    vista.hidden = true;
    botonGrimorio.setAttribute('aria-expanded', 'false');
    Sello.ui.bloquearFondo(vista, false);
    botonGrimorio.focus();
    if (!ultimo) return;
    // Efecto en la habitación: aviso con el resultado y pulso del anillo (si el hechizo usa anillo).
    escena.mostrarAviso(ultimo.texto + '.', 'info');
    if (ultimo.anillo !== undefined) {
      var grupo = document.getElementById('anillo' + (ultimo.anillo + 1));
      grupo.classList.add('pulso');
      setTimeout(function () { grupo.classList.remove('pulso'); }, MS_PULSO);
    }
    ultimo = null;
  }

  botonGrimorio.addEventListener('click', abrir);
  botonCerrar.addEventListener('click', cerrar);
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape' && !vista.hidden) cerrar();
  });
  document.addEventListener('sello:cambio', dibujar);
  dibujar();
})();
