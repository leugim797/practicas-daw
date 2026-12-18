// Pergamino: vista con el historial de los 5 intentos (número, runas y pista de cada anillo). Se abre desde el atril.
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});
  var escena = Sello.escena;
  var partida = Sello.juego.partida;
  var elemento = Sello.ui.elemento;

  // Zona pulsable del atril (16,552,232,136).
  var botonAtril = elemento('button', 'zona-atril', null, escena.lienzo);
  botonAtril.id = 'botonPergamino';
  botonAtril.type = 'button';
  botonAtril.setAttribute('aria-label', 'Abrir el pergamino con tus intentos');
  botonAtril.setAttribute('aria-expanded', 'false');
  escena.contorno(botonAtril, 'M8,590 L22,574 L70,556 L128,552 L140,566 L150,590 L190,610 L236,622 L246,634 L258,646 L252,658 L180,668 L140,688 L110,684 L70,672 L30,640 L8,626 Z');

  // Vista a pantalla completa (z 20): fondo de papel y la zona de historial encima.
  var vista = elemento('div', '', null, escena.lienzo);
  vista.id = 'vistaPergamino';
  vista.hidden = true;
  vista.setAttribute('role', 'dialog');
  vista.setAttribute('aria-modal', 'true');
  vista.setAttribute('aria-labelledby', 'tituloPergamino');
  var fondo = elemento('img', 'fondo-vista', null, vista);
  fondo.src = 'img/pergamino.webp';
  fondo.alt = '';
  var zona = elemento('div', '', null, vista);
  zona.id = 'historial';
  elemento('h2', '', 'Intentos', zona).id = 'tituloPergamino';
  var lista = elemento('ol', '', null, zona);
  lista.id = 'listaHistorial';

  var botonCerrar = elemento('button', 'secundario', '✕', vista);
  botonCerrar.id = 'botonCerrarPergamino';
  botonCerrar.type = 'button';
  botonCerrar.setAttribute('aria-label', 'Cerrar');

  // Siempre 5 filas: las usadas con sus runas y pistas, las demás vacías.
  function dibujar() {
    lista.textContent = '';
    for (var n = 0; n < partida.intentos.max; n++) {
      var entrada = partida.historial[n];
      var fila = elemento('li', 'intento' + (entrada ? '' : ' vacio'), null, lista);
      elemento('span', 'intento-numero', 'Intento ' + (n + 1), fila);
      for (var anillo = 0; anillo < 5; anillo++) {
        var celda = elemento('span', 'intento-celda' + (entrada ? ' pista-' + entrada.pistas[anillo] : ''), null, fila);
        if (entrada) {
          celda.appendChild(Sello.ui.runaSvg(entrada.runas[anillo]));
          elemento('span', 'pista-simbolo', Sello.SIMBOLOS_PISTA[entrada.pistas[anillo]], celda).setAttribute('aria-hidden', 'true');
          elemento('span', 'pista-palabra', entrada.pistas[anillo], celda);
        } else {
          elemento('span', '', '—', celda);
        }
      }
    }
  }

  function abrir() {
    dibujar();
    vista.hidden = false;
    botonAtril.setAttribute('aria-expanded', 'true');
    Sello.ui.bloquearFondo(vista, true);
    botonCerrar.focus();
  }

  function cerrar() {
    vista.hidden = true;
    botonAtril.setAttribute('aria-expanded', 'false');
    Sello.ui.bloquearFondo(vista, false);
    botonAtril.focus();
  }

  botonAtril.addEventListener('click', abrir);
  botonCerrar.addEventListener('click', cerrar);
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape' && !vista.hidden) cerrar();
  });
})();
