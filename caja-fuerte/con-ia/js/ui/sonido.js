// Sonido: todo sintetizado con Web Audio, sin archivos. Nada suena hasta un gesto del usuario (iniciar).
// Si no hay AudioContext, todas las funciones son inofensivas.
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});
  var Contexto = globalThis.AudioContext || globalThis.webkitAudioContext;
  var contexto = null;
  var maestro = null; // ganancia general: 0 cuando está silenciado
  var silenciado = Sello.almacen.silencioGuardado(); // el silencio se recuerda entre partidas
  var ambienteIniciado = false;
  var VOLUMEN = 0.5;

  // Crea o reanuda el contexto; debe llamarse desde un gesto (clic o tecla).
  function iniciar() {
    if (!Contexto) return;
    try {
      if (!contexto) {
        contexto = new Contexto();
        maestro = contexto.createGain();
        maestro.gain.value = silenciado ? 0 : VOLUMEN;
        maestro.connect(contexto.destination);
      }
      if (contexto.state === 'suspended') contexto.resume();
      if (!ambienteIniciado) { ambienteIniciado = true; iniciarAmbiente(); }
    } catch (error) { contexto = null; }
  }

  // Ambiente: dos senos graves ligeramente desafinados y un parpadeo lento de volumen (LFO).
  function iniciarAmbiente() {
    var ganancia = contexto.createGain();
    ganancia.gain.value = 0.12;
    ganancia.connect(maestro);
    [55, 82.7].forEach(function (frecuencia, i) {
      var oscilador = contexto.createOscillator();
      oscilador.type = 'sine';
      oscilador.frequency.value = frecuencia;
      oscilador.detune.value = i * 5;
      oscilador.connect(ganancia);
      oscilador.start();
    });
    var lfo = contexto.createOscillator();
    var profundidad = contexto.createGain();
    lfo.frequency.value = 0.35;
    profundidad.gain.value = 0.03;
    lfo.connect(profundidad);
    profundidad.connect(ganancia.gain);
    lfo.start();
  }

  // Nota con envolvente rápida: tipo, frecuencia (con glissando opcional), inicio, duración y volumen.
  function nota(tipo, desde, hasta, inicio, duracion, volumen) {
    var t0 = contexto.currentTime + inicio;
    var oscilador = contexto.createOscillator();
    var ganancia = contexto.createGain();
    oscilador.type = tipo;
    oscilador.frequency.setValueAtTime(desde, t0);
    if (hasta) oscilador.frequency.exponentialRampToValueAtTime(hasta, t0 + duracion);
    ganancia.gain.setValueAtTime(0.0001, t0);
    ganancia.gain.exponentialRampToValueAtTime(volumen, t0 + 0.02);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, t0 + duracion);
    oscilador.connect(ganancia);
    ganancia.connect(maestro);
    oscilador.start(t0);
    oscilador.stop(t0 + duracion + 0.05);
  }

  // Soplido: ruido blanco filtrado que se apaga en medio segundo.
  function soplido() {
    var largo = Math.floor(contexto.sampleRate * 0.5);
    var buffer = contexto.createBuffer(1, largo, contexto.sampleRate);
    var datos = buffer.getChannelData(0);
    for (var i = 0; i < largo; i++) datos[i] = Math.random() * 2 - 1;
    var fuente = contexto.createBufferSource();
    var filtro = contexto.createBiquadFilter();
    var ganancia = contexto.createGain();
    fuente.buffer = buffer;
    filtro.type = 'bandpass';
    filtro.frequency.value = 900;
    ganancia.gain.setValueAtTime(0.25, contexto.currentTime);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, contexto.currentTime + 0.5);
    fuente.connect(filtro);
    filtro.connect(ganancia);
    ganancia.connect(maestro);
    fuente.start();
  }

  var EFECTOS = {
    invocar: function () { nota('sine', 1320, null, 0, 0.9, 0.18); nota('sine', 1980, null, 0.08, 0.7, 0.1); },
    vela: soplido,
    victoria: function () { [261.6, 329.6, 392, 523.3].forEach(function (f, i) { nota('triangle', f, null, i * 0.18, 1.4, 0.16); }); },
    derrota: function () { nota('sawtooth', 220, 55, 0, 1.6, 0.14); }
  };

  function efecto(nombre) {
    if (!contexto || silenciado || !EFECTOS[nombre]) return;
    try { EFECTOS[nombre](); } catch (error) { /* sin sonido, sin error */ }
  }

  function silenciar(valor) {
    silenciado = !!valor;
    if (maestro) maestro.gain.value = silenciado ? 0 : VOLUMEN;
  }

  Sello.sonido = { iniciar: iniciar, efecto: efecto, silenciar: silenciar, estaSilenciado: function () { return silenciado; } };

  // Con ?ejemplo= no hay pantalla de inicio: el audio arranca en el primer gesto del usuario.
  if (new URLSearchParams(location.search).get('ejemplo')) {
    var primerGesto = function () {
      document.removeEventListener('pointerdown', primerGesto, true);
      document.removeEventListener('keydown', primerGesto, true);
      iniciar();
    };
    document.addEventListener('pointerdown', primerGesto, true);
    document.addEventListener('keydown', primerGesto, true);
  }
})();
