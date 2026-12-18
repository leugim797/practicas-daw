// Inicio: portada con título, introducción y Empezar. Con ?ejemplo= no aparece. Deja el resto inerte mientras está.
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});
  if (new URLSearchParams(location.search).get('ejemplo')) return;
  var escena = Sello.escena;
  var elemento = Sello.ui.elemento;

  var vistaInicio = elemento('section', '', null, escena.lienzo);
  vistaInicio.id = 'vistaInicio';
  vistaInicio.setAttribute('aria-labelledby', 'tituloInicio');
  var imagen = elemento('img', '', null, vistaInicio);
  imagen.src = 'img/inicio.webp';
  imagen.alt = '';
  imagen.id = 'fondoInicio';
  var caja = elemento('div', '', null, vistaInicio);
  caja.id = 'cajaInicio';
  var titulo = elemento('h1', '', 'El Sello del Archimago', caja);
  titulo.id = 'tituloInicio';
  elemento('p', '', 'El archimago ha desaparecido y su grimorio permanece tras un sello de cinco anillos de runas. Investiga la habitación, descifra las pistas y alinea las runas antes de que se apague la última vela. Solo tienes cinco intentos.', caja);
  var botonEmpezar = elemento('button', 'secundario', 'Empezar', caja);
  botonEmpezar.id = 'botonEmpezar';
  botonEmpezar.type = 'button';

  Sello.ui.bloquearFondo(vistaInicio, true);
  botonEmpezar.focus();

  // El clic es el gesto que permite crear el audio.
  botonEmpezar.addEventListener('click', function () {
    Sello.sonido.iniciar();
    vistaInicio.remove();
    Sello.ui.bloquearFondo(vistaInicio, false);
  });
})();
