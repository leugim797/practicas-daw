// Almacén: localStorage con try/catch (en file:// puede estar bloqueado). Si falla, la partida sigue sin guardar.
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});
  var CLAVE_SILENCIO = 'sello.silencio';
  var CLAVE_MEJORES = 'sello.mejores';

  function leer(clave) {
    try { return globalThis.localStorage.getItem(clave); } catch (error) { return null; }
  }
  function escribir(clave, texto) {
    try { globalThis.localStorage.setItem(clave, texto); } catch (error) { /* sin guardar, sin error */ }
  }

  // Lista guardada (la lógica descarta lo corrupto); JSON ilegible = [].
  function leerMejores() {
    try { return Sello.mejores.limpiar(JSON.parse(leer(CLAVE_MEJORES))); } catch (error) { return []; }
  }

  Sello.almacen = {
    silencioGuardado: function () { return leer(CLAVE_SILENCIO) === '1'; },
    guardarSilencio: function (silenciado) { escribir(CLAVE_SILENCIO, silenciado ? '1' : '0'); },
    leerMejores: leerMejores,
    // Guarda la victoria y devuelve la lista resultante (sin guardar si el almacén falla).
    guardarVictoria: function (victoria) {
      var lista = Sello.mejores.agregar(leerMejores(), victoria);
      escribir(CLAVE_MEJORES, JSON.stringify(lista));
      return lista;
    }
  };
})();
