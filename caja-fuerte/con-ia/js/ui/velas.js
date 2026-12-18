// Velas: 5 velas SVG (una por intento), velo de oscuridad y viñeta de peligro. Se repintan con sello:cambio.
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});
  var escena = Sello.escena;
  var partida = Sello.juego.partida;

  var POSICIONES_X = [533, 605, 677, 749, 821];
  var BASE_Y = 624;
  var OSCURIDAD_POR_VELA = 0.12;
  var MAX_VELAS_OSCURAS = 4; // al apagarse la quinta ya hay final: la oscuridad no pasa de .48

  var velo = document.getElementById('velo-oscuridad');
  var vineta = document.createElement('div');
  vineta.id = 'vineta-peligro';
  escena.lienzo.appendChild(vineta);

  var crear = escena.crear;

  var capa = crear('g', { id: 'velas' }, escena.svg);
  var velas = POSICIONES_X.map(function (x, i) {
    var grupo = crear('g', { 'class': 'vela', id: 'vela' + (i + 1) }, capa);
    crear('circle', { 'class': 'halo', cx: x + 20, cy: 536, r: 22 }, grupo);
    // Dos imágenes con la base alineada (la llama ya va pintada en la encendida); el CSS muestra una u otra.
    var cajaImagen = { x: x, y: BASE_Y - 100, width: 40, height: 100 };
    crear('image', Object.assign({ 'class': 'cera-encendida', href: 'img/vela-encendida.webp', 'aria-hidden': 'true' }, cajaImagen), grupo);
    crear('image', Object.assign({ 'class': 'cera-apagada', href: 'img/vela-apagada.webp', 'aria-hidden': 'true' }, cajaImagen), grupo);
    crear('path', { 'class': 'humo', d: 'M' + (x + 20) + ',540C' + (x + 14) + ',530 ' + (x + 26) + ',522 ' + (x + 20) + ',510' }, grupo);
    // Zona pulsable (40×96): avisa de cuántas velas quedan.
    var zona = crear('rect', { 'class': 'zona-vela', x: x, y: BASE_Y - 96, width: 40, height: 96 }, grupo);
    zona.addEventListener('click', function () { Sello.ui.avisarVelas(); });
    return { grupo: grupo, encendida: true };
  });

  function dibujar() {
    var quedan = escena.velasQuedan(partida);
    velas.forEach(function (vela, i) {
      var encendida = i < quedan;
      // Humo solo en el momento de apagarse, no al cargar una partida a medias.
      if (vela.encendida && !encendida) {
        vela.grupo.classList.remove('humeando');
        void vela.grupo.getBoundingClientRect();
        vela.grupo.classList.add('humeando');
        Sello.sonido.efecto('vela');
      }
      if (encendida) vela.grupo.classList.remove('humeando');
      vela.encendida = encendida;
      vela.grupo.classList.toggle('apagada', !encendida);
      vela.grupo.classList.toggle('ultima', encendida && quedan === 1);
    });
    velo.style.opacity = Math.min(partida.intentos.usados, MAX_VELAS_OSCURAS) * OSCURIDAD_POR_VELA;
    vineta.classList.toggle('visible', quedan === 1 && partida.estado === 'jugando');
  }

  document.addEventListener('sello:cambio', dibujar);
  dibujar();
})();
