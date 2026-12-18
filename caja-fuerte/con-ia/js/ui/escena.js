// Escena: crea la capa SVG 1376×768 sobre la imagen y el aviso. El escalado min (contain con franjas) lo hace css/base.css (--u).
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});
  var ESPACIO_SVG = 'http://www.w3.org/2000/svg';
  var lienzo = document.getElementById('lienzo');

  // Capa de escena (z 2): anillos, velas, frascos... Las coordenadas son las del lienzo.
  var svg = document.createElementNS(ESPACIO_SVG, 'svg');
  svg.setAttribute('id', 'escena');
  svg.setAttribute('viewBox', '0 0 1376 768');
  lienzo.appendChild(svg);

  // Aviso: icono + frase, entra con fundido y desaparece a los 4 s (salvo fijo).
  var aviso = document.createElement('div');
  aviso.id = 'aviso';
  aviso.setAttribute('role', 'status');
  lienzo.appendChild(aviso);

  var temporizadorAviso = null;
  var ICONOS = { info: 'ⓘ', repetida: '⟲', peligro: '⚠' };

  // tipo: 'info' | 'repetida' | 'peligro'. fijo = no se retira solo.
  function mostrarAviso(texto, tipo, fijo) {
    tipo = tipo || 'info';
    aviso.hidden = false;
    aviso.className = tipo;
    aviso.textContent = ICONOS[tipo] + ' ' + texto;
    // Fuerza el reinicio del fundido si ya estaba visible.
    void aviso.offsetWidth;
    aviso.classList.add('visible');
    clearTimeout(temporizadorAviso);
    if (!fijo) temporizadorAviso = setTimeout(function () { aviso.classList.remove('visible'); }, 4000);
  }

  // Retira el aviso (también el fijo), p. ej. al terminar la partida.
  function ocultarAviso() {
    clearTimeout(temporizadorAviso);
    aviso.classList.remove('visible');
  }

  // Elemento SVG con atributos, añadido a su padre (compartido por anillos y velas).
  function crear(nombre, atributos, padre) {
    var nodo = document.createElementNS(ESPACIO_SVG, nombre);
    for (var atributo in atributos) nodo.setAttribute(atributo, atributos[atributo]);
    if (padre) padre.appendChild(nodo);
    return nodo;
  }

  // Contorno de resaltado: SVG del tamaño del lienzo justo tras el botón de zona; el CSS lo enciende con hover/foco del botón.
  function contorno(boton, trazado) {
    var svg = crear('svg', { 'class': 'contorno', viewBox: '0 0 1376 768', 'aria-hidden': 'true' }, null);
    crear('path', { d: trazado }, svg);
    boton.parentNode.insertBefore(svg, boton.nextSibling);
    return svg;
  }

  // Velas que quedan = intentos que quedan (las apaga la lógica al fallar).
  function velasQuedan(partida) {
    return partida.intentos.max - partida.intentos.usados;
  }

  Sello.escena = { lienzo: lienzo, svg: svg, aviso: aviso, mostrarAviso: mostrarAviso, ocultarAviso: ocultarAviso,
    crear: crear, contorno: contorno, velasQuedan: velasQuedan, ESPACIO_SVG: ESPACIO_SVG };
})();
