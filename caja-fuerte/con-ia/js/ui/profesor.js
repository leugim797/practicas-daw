// Modo profesor: zona sobre la bola de cristal que abre un diálogo con la combinación secreta (solo lectura).
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});
  var escena = Sello.escena;
  var partida = Sello.juego.partida;
  var elemento = Sello.ui.elemento;

  // Zona transparente (1184,500 · 168×212 del lienzo 1376×768), en % como las demás zonas.
  var zonaBola = elemento('button', 'zona-objeto', null, escena.lienzo);
  zonaBola.id = 'zonaBola';
  zonaBola.type = 'button';
  zonaBola.setAttribute('aria-label', 'Bola de cristal');
  zonaBola.style.left = (1184 / 1376 * 100) + '%';
  zonaBola.style.top = (500 / 768 * 100) + '%';
  zonaBola.style.width = (168 / 1376 * 100) + '%';
  zonaBola.style.height = (212 / 768 * 100) + '%';
  escena.contorno(zonaBola, 'M1198,586 A72,72 0 0 1 1342,586 L1352,596 L1340,606 L1332,640 L1348,672 L1346,686 L1332,684 L1314,668 L1296,664 L1286,700 L1276,712 L1262,712 L1258,670 L1240,662 L1214,678 L1198,688 L1190,676 L1198,664 L1208,636 L1198,606 L1188,598 Z');

  // Diálogo (z 30) con el mismo velo y panel que el de Reiniciar.
  var velo = elemento('div', '', null, escena.lienzo);
  velo.id = 'dialogoProfesor';
  velo.hidden = true;
  var dialogo = elemento('div', 'dialogo', null, velo);
  dialogo.setAttribute('role', 'dialog');
  dialogo.setAttribute('aria-modal', 'true');
  dialogo.setAttribute('aria-labelledby', 'tituloProfesor');
  elemento('h2', '', 'Modo profesor', dialogo).id = 'tituloProfesor';
  elemento('p', '', 'Combinación secreta:', dialogo);
  var runasProfesor = elemento('div', '', null, dialogo);
  runasProfesor.id = 'runasProfesor';
  var valorProfesor = elemento('p', '', null, dialogo);
  valorProfesor.id = 'valorProfesor';
  var botones = elemento('div', 'dialogo-botones', null, dialogo);
  var botonCerrar = elemento('button', 'secundario', 'Cerrar', botones);
  botonCerrar.id = 'cerrarProfesor';
  botonCerrar.type = 'button';

  function abrir() {
    // Se lee la combinación al abrir: es solo lectura, no cambia la partida.
    runasProfesor.textContent = '';
    partida.combinacion.forEach(function (runa) { runasProfesor.appendChild(Sello.ui.runaSvg(runa)); });
    valorProfesor.textContent = partida.combinacion.join(' · ');
    velo.hidden = false;
    Sello.ui.bloquearFondo(velo, true);
    botonCerrar.focus();
  }

  function cerrar() {
    velo.hidden = true;
    Sello.ui.bloquearFondo(velo, false);
    zonaBola.focus();
  }

  zonaBola.addEventListener('click', abrir);
  botonCerrar.addEventListener('click', cerrar);
  // Clic en el velo (fuera del panel) cierra.
  velo.addEventListener('click', function (evento) { if (evento.target === velo) cerrar(); });
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape' && !velo.hidden) { evento.stopImmediatePropagation(); cerrar(); }
  }, true);
})();
