// Finales: vista de victoria o derrota sobre la habitación. El estado y la valoración salen de Sello.*.
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});
  var escena = Sello.escena;
  var partida = Sello.juego.partida;
  var elemento = Sello.ui.elemento;
  var MS_ANTES_DEL_FINAL = 800; // deja ver cómo se iluminan los anillos tras el último Invocar

  // Capa de fin (z 40, sobre pergamino y diálogos): disco de luz u oscuridad + textos.
  var vistaFin = elemento('section', '', null, escena.lienzo);
  vistaFin.id = 'vistaFin';
  vistaFin.hidden = true;
  vistaFin.setAttribute('role', 'alertdialog');
  vistaFin.setAttribute('aria-modal', 'true');
  vistaFin.setAttribute('aria-labelledby', 'tituloFin');
  elemento('div', '', null, vistaFin).id = 'discoFin';
  var contenido = elemento('div', '', null, vistaFin);
  contenido.id = 'contenidoFin';
  var tituloFin = elemento('h2', '', null, contenido);
  tituloFin.id = 'tituloFin';
  var magoFin = elemento('p', '', null, contenido);
  magoFin.id = 'magoFin';
  var fraseFin = elemento('p', '', null, contenido);
  fraseFin.id = 'fraseFin';
  var detalleFin = elemento('p', '', null, contenido);
  detalleFin.id = 'detalleFin';
  var runasFin = elemento('div', '', null, contenido);
  runasFin.id = 'runasFin';
  // Mejores partidas (solo en victoria): lista de las 5 con menos intentos.
  var mejoresFin = elemento('div', '', null, contenido);
  mejoresFin.id = 'mejoresFin';
  elemento('h3', '', 'Mejores partidas', mejoresFin);
  var listaMejores = elemento('ol', '', null, mejoresFin);
  listaMejores.id = 'listaMejores';
  var botonJugarDeNuevo = elemento('button', 'secundario', 'Jugar de nuevo', contenido);
  botonJugarDeNuevo.id = 'botonJugarDeNuevo';
  botonJugarDeNuevo.type = 'button';

  // Partida nueva directa: recarga sin ?ejemplo (igual que el Reiniciar tras su diálogo).
  botonJugarDeNuevo.addEventListener('click', function () { location.href = location.pathname; });

  // Rellena y muestra la vista; estatico = sin animación (carga con ?ejemplo).
  function mostrarFin(estatico) {
    var victoria = partida.estado === 'victoria';
    var valoracion = Sello.valoracion(partida.intentos.usados, victoria);
    vistaFin.className = (victoria ? 'victoria' : 'derrota') + (estatico ? ' estatico' : '');
    tituloFin.textContent = victoria ? 'Conseguiste abrir el portal' : 'Fallaste en la conjuración';
    magoFin.textContent = valoracion.titulo;
    fraseFin.textContent = valoracion.texto;
    fraseFin.hidden = !valoracion.texto;
    detalleFin.textContent = victoria ? 'Intentos usados: ' + partida.intentos.usados + ' de ' + partida.intentos.max : 'La combinación era:';
    runasFin.textContent = '';
    runasFin.hidden = victoria;
    if (!victoria) partida.combinacion.forEach(function (runa) { runasFin.appendChild(Sello.ui.runaSvg(runa)); });
    // Con partida real se guarda la victoria y se resalta en la lista; con ?ejemplo solo se muestra lo guardado.
    var actual = { intentos: partida.intentos.usados, fecha: new Date().toISOString() };
    var mejores = victoria ? (estatico ? Sello.almacen.leerMejores() : Sello.almacen.guardarVictoria(actual)) : [];
    var resaltada = estatico ? null : mejores.filter(function (mejor) { return mejor.fecha === actual.fecha; })[0];
    listaMejores.textContent = '';
    mejores.forEach(function (mejor) {
      var fila = elemento('li', mejor === resaltada ? 'actual' : '', null, listaMejores);
      var fecha = new Date(mejor.fecha);
      var textoFecha = isNaN(fecha) ? mejor.fecha : fecha.toLocaleDateString('es-ES');
      fila.textContent = mejor.intentos + (mejor.intentos === 1 ? ' intento' : ' intentos') + ' · ' + textoFecha + (mejor === resaltada ? ' · esta partida' : '');
    });
    mejoresFin.hidden = mejores.length === 0;
    // Cierra lo que hubiera abierto debajo (sin devolver el foco al fondo) y oculta el aviso de verdad.
    // Los diálogos de la partida tienen id «dialogo…» (profesor, reinicio, aliento).
    Array.prototype.forEach.call(escena.lienzo.querySelectorAll('[id^="dialogo"], #vistaPergamino, #vistaGrimorio, #vistaCerca'), function (capa) {
      capa.hidden = true;
    });
    ['botonPergamino', 'botonGrimorio'].forEach(function (id) {
      var boton = document.getElementById(id);
      if (boton) boton.setAttribute('aria-expanded', 'false');
    });
    escena.ocultarAviso();
    escena.aviso.hidden = true;
    escena.lienzo.classList.remove('camara');
    vistaFin.hidden = false;
    // Lo abierto antes dejó inertes a sus hermanos (también la vista de fin): se limpia y se bloquea solo el fondo.
    Array.prototype.forEach.call(escena.lienzo.children, function (hijo) { hijo.inert = false; });
    Sello.ui.bloquearFondo(vistaFin, true);
    botonJugarDeNuevo.focus();
    if (!estatico) Sello.sonido.efecto(victoria ? 'victoria' : 'derrota');
  }

  var mostrada = false;
  function comprobarFin(estatico) {
    if (mostrada || partida.estado === 'jugando') return;
    mostrada = true;
    if (estatico) mostrarFin(true);
    else setTimeout(function () { mostrarFin(false); }, MS_ANTES_DEL_FINAL);
  }

  document.addEventListener('sello:cambio', function () { comprobarFin(false); });
  comprobarFin(true);
})();
