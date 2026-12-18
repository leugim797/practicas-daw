/* Reescala las zonas clicables del mapa de imagen cuando la imagen cambia de tamaño.
   Sin JavaScript el mapa sigue funcionando con las coordenadas originales (800x500). */
(function () {
  var img = document.getElementById('mapa');
  var mapa = document.getElementById('granja');
  if (!img || !mapa) { return; }
  var zonas = Array.prototype.slice.call(mapa.querySelectorAll('area'));
  zonas.forEach(function (z) { z.setAttribute('data-original', z.getAttribute('coords')); });
  function ajustar() {
    var k = img.clientWidth / 800;
    zonas.forEach(function (z) {
      var c = z.getAttribute('data-original').split(',').map(function (n) { return Math.round(Number(n) * k); });
      z.setAttribute('coords', c.join(','));
    });
  }
  img.addEventListener('load', ajustar);
  window.addEventListener('resize', ajustar);
  ajustar();
})();
