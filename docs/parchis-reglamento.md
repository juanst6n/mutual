# Reglamento del parchís de Mutual, versión 2.0 (dos dados)

Estado: motor puro (packages/core/parchis.ts, parchisbot.ts, dice.ts, parchisnet.ts, con sus tests), partida local contra máquinas y partidas en red entre mutuals desde la versión 0.61. La versión 1.0 era de un dado; se cambió a dos dados el 19 de diciembre de 2026.

## 1. Tablero y participantes

De 2 a 4 jugadores, humanos o máquinas. Cuatro fichas por jugador. Dos dados de seis caras. Circuito exterior de 68 casillas y cuatro pasillos finales de siete casillas. Gana quien introduce primero sus cuatro fichas en la meta.

Colores: dos jugadores, rojo y amarillo; tres, rojo, azul y amarillo; cuatro, rojo, azul, amarillo y verde. El turno sigue el orden de los asientos.

Salidas: 5, 22, 39 y 56. Entradas al pasillo: 68, 17, 34 y 51. Seguros: 5, 12, 17, 22, 29, 34, 39, 46, 51, 56, 63 y 68.

Cada ficha recorre 72 posiciones: 0 es la salida, de 0 a 63 el circuito, de 64 a 70 el pasillo y 71 la meta.

## 2. Tirada y movimiento

Se tiran los dos dados. Cada dado mueve una ficha: la misma con los dos o una distinta con cada uno, en el orden que elija el jugador. El 6 vale 6.

Salida: un 5 en un dado saca una ficha; si ningún dado es un 5 pero suman 5, se saca una ficha usando los dos. Si se puede sacar ficha, es obligatorio. Un doble 5 saca dos fichas.

Inicio: con las cuatro fichas en casa hay hasta tres tiradas por turno para conseguir el 5.

## 3. Dobles

Un doble repite tirada después de jugar los dos dados. Con un doble, si el jugador tiene una barrera propia que puede abrir, el primer movimiento debe abrirla. Tres dobles seguidos: el tercero no se juega, la última ficha movida vuelve a casa salvo que esté en el pasillo o en la meta, y el turno termina.

## 4. Barreras

Dos fichas en una casilla forman barrera, sean del mismo color o de colores distintos (las mixtas solo pueden darse en seguros y salidas). Ninguna ficha atraviesa una barrera ni puede entrar en una casilla con dos fichas.

## 5. Capturas

Una ficha come a una rival cuando termina un movimiento en su casilla fuera de seguros. La comida vuelve a casa y quien come cuenta 20 con una ficha, completas; si no puede, las pierde. Al salir con la salida llena y con alguna rival en ella, se come a la rival que entró más tarde.

## 6. Meta

Se entra en la meta con tirada exacta. Las fichas del pasillo no se comen. Llegar a la meta da 10 para otra ficha. La partida acaba al entrar la cuarta ficha.

## 7. Orden

Se juega un dado, se resuelve la captura o la meta y su bonificación, después el otro dado y, si fue doble, se vuelve a tirar. Las bonificaciones no generan otras.

## 8. Reglas propias de Mutual

1. Tres tiradas para sacar el 5 con las cuatro fichas en casa.
2. Las bonificaciones no encadenan otras.
3. Un dado que no se puede usar se pierde, sin obligación de jugar el mayor.
4. Si solo hay una jugada posible, se hace sola.
5. La salida obligatoria tiene prioridad sobre abrir barrera con dobles.
6. Si una barrera rival ocupa tu salida, salir con un 5 la rompe comiendo una ficha.

## 9. Máquinas

Pipo es agresivo, Mika defensiva y Lola equilibrada. Entre las máquinas siempre hay al menos tantas mujeres como hombres. Juegan con las mismas reglas y dados; nunca se trucan los dados.

## 10. Red

El servidor tira los dados con un generador criptográfico, valida cada jugada y hace jugar a las máquinas. Cada tirada se registra como un número de dos cifras (primer dado y segundo) y cada jugada como un código de ficha y dado. Cada jugada humana tiene 24 horas; si vence, se juegan automáticamente los dados que queden.

## 11. Interfaz

Los dos dados se muestran juntos. Cuando los dos sirven, se toca un dado para elegir con cuál mover (tecla D) y después la ficha, en el tablero, con los botones numerados o con las teclas 1 a 4. La lupa (tecla Z) acerca el tablero a las fichas que se pueden mover y se puede arrastrar.

## 12. Nombre

«Parchís», nombre genérico que se usa igual en todos los idiomas. «Parcheesi» no debe usarse.

## 13. Personajes

Rojo, corazón. Azul, gato. Amarillo, sol. Verde, bola con cascos. La persona juega con el rojo en las partidas locales.

## 14. Pendiente

Modo por parejas: cuando un jugador mete sus cuatro fichas, mueve las de su compañero. No implementado.


## Contraste con fuentes (19 de diciembre de 2026)

No existe un reglamento único del parchís; se han contrastado las reglas de Mutual con la Wikipedia en español (artículo «Parchís»), una ficha didáctica de la Junta de Andalucía (banco de recursos eDEA) y las bases de un campeonato de parchís infantil.

Coinciden: tablero de 68 casillas con 12 seguros y salidas en 5, 22, 39 y 56; salir con un 5 o con dados que sumen 5, de forma obligatoria si se puede; dos fichas como máximo por casilla; en seguros y salidas no se come y pueden convivir colores distintos; comer cuenta 20 y meter ficha cuenta 10, y si no se puede contar el premio se pierde; entrada en meta con número exacto; al salir con la salida ocupada por dos fichas ajenas se come la última en llegar; los dobles sustituyen al 6 del juego con un dado: repiten tirada y obligan a abrir barrera; tres dobles seguidos mandan a casa la última ficha movida, salvo que esté en el pasillo.

Puntos en que las fuentes discrepan y Mutual mantiene su opción: si dos fichas de distinto color en un seguro cortan el paso (Mutual: sí, como pidió un jugador; otras fuentes lo dejan pasar); si comer o meter ficha da otra tirada (Mutual: no, salvo dobles); si comer en la salida cuenta 20 (Mutual: sí).

Cambio del 19 de diciembre de 2026: con dobles es obligatorio deshacer cualquier pareja en la que esté una ficha propia, sea de dos fichas propias o mixta (por ejemplo, en un seguro con una ficha de otro color). El tablero se gira para que el color de quien juega quede abajo a la izquierda; en las partidas contra las máquinas, el rojo.
