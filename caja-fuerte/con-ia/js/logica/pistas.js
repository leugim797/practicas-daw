// Pistas de los objetos de la habitación, calculadas a partir de la combinación secreta.
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});

  // Pistas verdaderas de cada objeto; ninguna da la solución completa por sí sola.
  function calcular(combinacion) {
    var c = combinacion;
    return {
      pocimas: c[2], // nivel del frasco = anillo 3
      cuadro: c[1], // estrellas = anillo 2
      reloj: c[0] % 2 === 0 ? 'par' : 'impar', // paridad del anillo 1
      libroA: c[0] + c[4], // suma sin módulo de anillos 1 y 5
      libroB: c[4] > c[1] ? 'mayor' : c[4] < c[1] ? 'menor' : 'iguales', // anillo 5 respecto al 2
    };
  }

  // Combinaciones (anillo 1, anillo 5) que cumplen todas las pistas combinadas.
  function candidatos(pistas) {
    var lista = [];
    for (var a = 0; a < 10; a++) {
      for (var e = 0; e < 10; e++) {
        var paridad = a % 2 === 0 ? 'par' : 'impar';
        var relacion = e > pistas.cuadro ? 'mayor' : e < pistas.cuadro ? 'menor' : 'iguales';
        if (paridad === pistas.reloj && a + e === pistas.libroA && relacion === pistas.libroB) lista.push([a, e]);
      }
    }
    return lista;
  }

  // Texto en español de la pista de un objeto (manual y ventana no llevan dato).
  function texto(id, pistas) {
    switch (id) {
      case 'pocimas': return 'El frasco marca el nivel ' + pistas.pocimas + '.';
      case 'cuadro': return 'El cuadro muestra ' + pistas.cuadro + (pistas.cuadro === 1 ? ' estrella.' : ' estrellas.');
      case 'reloj': return 'La arena marca un número ' + pistas.reloj + ' para el primer anillo.';
      case 'libroA': return 'El primero y el quinto suman ' + pistas.libroA + '.';
      case 'libroB':
        return pistas.libroB === 'iguales'
          ? 'El quinto y el segundo son iguales.'
          : 'El quinto es ' + pistas.libroB + ' que el segundo.';
      default: return '';
    }
  }

  Sello.pistas = { calcular: calcular, candidatos: candidatos, texto: texto };
  if (typeof module !== 'undefined' && module.exports) module.exports = Sello.pistas;
})();
