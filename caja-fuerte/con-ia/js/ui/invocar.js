// Invocar y pistas: botón Invocar, aviso de repetida o de velas, y panel «Última invocación». Las reglas salen de Sello.partida.invocar.
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});
  var escena = Sello.escena;
  var juego = Sello.juego;
  var partida = juego.partida;
  var NS = escena.ESPACIO_SVG;

  // Utilidades de interfaz compartidas con velas, panel y pergamino.
  function elemento(etiqueta, clase, texto, padre) {
    var nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== undefined && texto !== null) nodo.textContent = texto;
    if (padre) padre.appendChild(nodo);
    return nodo;
  }

  // Runa k como SVG en línea (Alegreya no incluye el futhark): mismo trazo que los anillos.
  function runaSvg(k, clase) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '-11 -11 22 22');
    svg.setAttribute('class', 'runa-icono ' + (clase || ''));
    svg.setAttribute('aria-hidden', 'true');
    var trazo = document.createElementNS(NS, 'path');
    trazo.setAttribute('d', Sello.TRAZOS_RUNAS[k]);
    svg.appendChild(trazo);
    return svg;
  }

  // Inerte el resto del lienzo mientras hay una vista o un diálogo encima (foco y lectores no se salen).
  function bloquearFondo(superpuesto, bloquear) {
    // Con la vista de fin visible el fondo queda inerte: ningún cierre de diálogo lo desbloquea.
    var vistaFin = document.getElementById('vistaFin');
    if (vistaFin && !vistaFin.hidden && superpuesto !== vistaFin) return;
    Array.prototype.forEach.call(escena.lienzo.children, function (hijo) {
      if (hijo !== superpuesto) hijo.inert = bloquear;
    });
  }

  Sello.ui = { elemento: elemento, runaSvg: runaSvg, bloquearFondo: bloquearFondo };

  // Botón Invocar (608,692,176,56).
  var botonInvocar = elemento('button', '', 'Invocar', escena.lienzo);
  botonInvocar.id = 'botonInvocar';
  botonInvocar.type = 'button';

  // Panel de pistas (284,92,184,240): título, subtítulo y 5 filas (anillo, runa, símbolo, palabra).
  var panelPistas = elemento('section', 'panel', null, escena.lienzo);
  panelPistas.id = 'panelPistas';
  panelPistas.setAttribute('aria-label', 'Pistas de la última invocación');
  elemento('h2', '', 'Última invocación', panelPistas);
  var subtituloPistas = elemento('p', 'ayuda', 'La runa secreta es…', panelPistas);
  var vacioPistas = elemento('p', 'ayuda', 'Gira los anillos y pulsa Invocar.', panelPistas);
  vacioPistas.id = 'pistasVacio';
  var listaPistas = elemento('ol', '', null, panelPistas);
  listaPistas.id = 'listaPistas';

  function dibujarPistas() {
    var ultima = partida.historial[partida.historial.length - 1];
    vacioPistas.hidden = !!ultima;
    subtituloPistas.hidden = !ultima;
    listaPistas.hidden = !ultima;
    listaPistas.textContent = '';
    // Invocar se apaga al terminar la partida; si tenía el foco, pasa al primer anillo.
    var terminada = partida.estado !== 'jugando';
    if (terminada && document.activeElement === botonInvocar) document.getElementById('anillo1').focus();
    botonInvocar.disabled = terminada;
    if (!ultima) return;
    ultima.pistas.forEach(function (pista, i) {
      var fila = elemento('li', 'pista pista-' + pista, null, listaPistas);
      fila.setAttribute('data-anillo', i);
      elemento('span', 'pista-anillo', String(i + 1), fila);
      fila.appendChild(runaSvg(ultima.runas[i]));
      elemento('span', 'pista-simbolo', Sello.SIMBOLOS_PISTA[pista], fila).setAttribute('aria-hidden', 'true');
      elemento('span', 'pista-palabra', pista, fila);
    });
  }

  // Aviso de velas: la última vela es un peligro y no se retira sola.
  function avisarVelas() {
    var quedan = escena.velasQuedan(partida);
    if (partida.estado !== 'jugando') return;
    if (quedan === 1) escena.mostrarAviso('Última vela: un fallo más y el sello te devora.', 'peligro', true);
    else escena.mostrarAviso('Te quedan ' + quedan + ' velas', 'info');
  }

  botonInvocar.addEventListener('click', function () {
    var resultado = Sello.partida.invocar(partida);
    if (resultado.repetida) {
      escena.mostrarAviso(resultado.mensaje, 'repetida');
      return;
    }
    if (!resultado.ok) return;
    Sello.sonido.efecto('invocar');
    juego.dibujarSello(); // repinta anillos y lanza sello:cambio
    // Al terminar la partida se retira el aviso fijo de última vela.
    if (partida.estado !== 'jugando') escena.ocultarAviso();
    else avisarVelas();
  });

  document.addEventListener('sello:cambio', dibujarPistas);
  Sello.ui.avisarVelas = avisarVelas;
  dibujarPistas();
  // Al cargar con la última vela (?ejemplo=ultimaVela) el peligro se ve desde el principio.
  if (partida.estado === 'jugando' && escena.velasQuedan(partida) === 1) avisarVelas();
})();
