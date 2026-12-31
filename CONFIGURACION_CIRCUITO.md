# Circuito

Web de minijuegos para TIC I de 1.º de Bachillerato. La raíz (`/`) es el panel del alumnado. El juego Diagramas de flujo está en `/diagramas-de-flujo/`. Sus 15 niveles abarcan secuencias, simbología, trazas, decisiones, bucles, acumuladores y centinelas. En los niveles 11 a 15 se construyen diagramas desde un menú de bloques. En los tres últimos hay que identificar qué bloques sobran. Los bloques y las conexiones se pueden manejar con ratón, pantalla táctil o teclado.

Cada reto desbloquea el siguiente y concede entre 1 y 3 estrellas. Las pistas y las comprobaciones fallidas reducen las estrellas del intento. Se conserva la mejor marca y cada estrella vale 100 puntos. El reto 1 concede 100, 200 o 300 puntos. Los quince retos usan la misma tasa y conceden seis insignias, hasta 45 estrellas y 4.500 XP. Esos puntos son la XP: canjearlos no baja las estrellas ni el nivel.

Circuito se publica desde la raíz de la rama `main` en [luissansan.github.io](https://luissansan.github.io/). El proyecto **Juegos Aula TIC** presta el servicio de acceso y progreso con Firebase Authentication y Cloud Firestore. Usa el plan Spark y la base de datos de Madrid (`europe-southwest1`).

## Panel del alumnado

El panel solo aparece con una sesión autorizada. Antes de entrar se mantiene la pantalla de acceso: correo `@g.educaand.es` y contraseña (con el alta inicial en `passwordActivations/{uid}`) o **Entrar con Google**, comprobando `classMembers/{email}.enabled`. La cabecera muestra **Tienda**, **Mi perfil** y **Cerrar sesión** al entrar, sin exponer el nombre ni el correo.

Arriba se ven las estrellas totales, la experiencia total y el nivel. Debajo, una tarjeta por tema. Hoy solo está Diagramas de flujo, con el progreso `x/15 retos · ★ n/45` y el enlace a `/diagramas-de-flujo/`. Quien abra esa ruta sin sesión ve otra vez la pantalla de acceso. La cabecera del juego tiene **Volver al panel**.

La XP y las estrellas del juego salen de `players/{uid}/gameProgress/*`. Las tareas reclamadas suman XP y estrellas encima, sin volver a escribir ese documento. El registro de temas está en `TOPICS`, dentro de `progress.js`. La escala de los quince retos está en `CHALLENGE_SCALE`: el reto 1 es `FIRST_CHALLENGE` y cada estrella vale `POINTS_PER_STAR` (100). El máximo del tema es 4.500 XP.

El nivel 1 corresponde a 0 XP y 0 estrellas. Para el nivel N hacen falta, a la vez, `(N − 1) × 500` XP y `(N − 1) × 5` estrellas. La barra indica el avance hacia el siguiente nivel y el texto dice cuánta XP y cuántas estrellas faltan. Las dos constantes están al principio de `progress.js` (`LEVEL_XP_STEP` y `LEVEL_STAR_STEP`). Con el tema actual, el máximo del perfil es el nivel 10 (4.500 XP y 45 estrellas).

## Dar acceso al alumnado

1. Abre la [consola de Firebase](https://console.firebase.google.com/) con la cuenta personal que administra **Juegos Aula TIC**.
2. En **Firestore → Datos**, entra en la colección `classMembers` y pulsa **Agregar documento**.
3. Escribe como ID el correo de Google que usará el alumno. Añade el campo `enabled`, elige el tipo **boolean** y selecciona **verdadero**. Guarda el documento.
4. Repite el alta para las demás cuentas autorizadas. El alumnado entra desde [Circuito](https://luissansan.github.io/) con **Entrar con Google**.
5. Para retirar el acceso de una cuenta, cambia su campo `enabled` a **falso**. Puedes reactivarla con **verdadero** y recuperará su progreso.

La lista de altas se mantiene en Firestore. El repositorio solo contiene la configuración pública de la aplicación y las reglas de acceso.

## Configuración del proyecto

El proveedor de Google está activo en **Authentication → Método de acceso** y `luissansan.github.io` figura en **Authentication → Configuración → Dominios autorizados**. Las reglas operativas están en `firestore.rules` y la configuración web en `firebase-config.js`.

[Acceso con Google](https://firebase.google.com/docs/auth/web/google-signin) · [Reglas de Firestore](https://firebase.google.com/docs/firestore/security/rules-conditions)

### Cuenta común y guardado

- El alumnado inicia sesión con la cuenta autorizada, por contraseña del centro o con Google. `cloud.js` usa `browserSessionPersistence`: en la misma pestaña, la sesión sigue abierta al pasar del panel a un juego o al recargar. Al cerrar la pestaña hay que volver a entrar. En otro dispositivo, hay que usar la misma cuenta.
- Al superar un nivel de Circuito se guarda su mejor puntuación de estrellas en `players/{uid}/gameProgress/circuito`. Desde esa puntuación se reconstruyen los niveles desbloqueados, la experiencia y las insignias. Los intentos incompletos y el progreso de la demo se mantienen fuera de la cuenta.
- Cada alumno tiene acceso a su propio progreso. Los correos de `classMembers` se conservan en Firestore y cada cuenta solo puede consultar su propia autorización. No incluyas la lista ni credenciales privadas en el repositorio.
- Las puntuaciones se calculan en el navegador y están pensadas para práctica formativa.

### Revisión docente de los niveles 11 a 15

- En Firestore, `circuitoPreviewUsers/{uid}` con `enabled: true` otorga acceso directo a los quince retos a esa cuenta autorizada de Google. Los intentos de revisión se pueden comprobar sin escribir puntuaciones en el perfil.
- El alumnado juega del 1 al 10 mientras `gameSettings/circuito.constructionOpen` sea falso o falte el documento. Para abrir del 11 al 15, configura el campo booleano `constructionOpen` en verdadero. Los cinco retos se desbloquean siguiendo el orden normal. Las puntuaciones anteriores se conservan.

### Incorporar otro tema

1. Publica el juego en una carpeta del mismo dominio, por ejemplo `/nuevo-tema/`, y reutiliza `cloud.js`, `gate.js` y `firebase-config.js`. Las rutas de la página son absolutas desde la raíz del dominio (`/styles.css`, `/nuevo-tema/app.js`) para que funcionen igual en GitHub Pages y en un servidor estático local.
2. Añade una entrada a `TOPICS` en `progress.js`: identificador del documento, título, descripción, ruta, número de retos, estrellas máximas y de dónde sale la XP.
3. Si cada estrella vale una cantidad fija de XP, usa `xpFrom: 'stars'` y `xpPerStar`. Si el juego guarda la experiencia aparte, usa `xpFrom: 'field'` y un número `xp` en el documento. Diagramas de flujo sigue el primer caso: el documento solo tiene `levels` y 1 estrella = 100 XP.
4. Cada juego usa su documento `players/{uid}/gameProgress/{juego}`. Añade en `firestore.rules` una regla específica y valida los campos que necesita. La de `circuito` sirve de ejemplo para estrellas y mejor marca. El panel suma esos documentos. Las recompensas, las tareas, el perfil y el ranking usan los documentos descritos más abajo.
5. La autorización de `classMembers` vale para toda la web. El alta del alumnado no cambia.

Los juegos con `extra: true` comparten el máximo de 10 ★ y 200 XP. Cada reto extra superado aporta 50 puntos de pista, incluso al alcanzar ese máximo. Para un nuevo juego extra, incluye también su documento en el cálculo de saldo de `rewardUpdateOk` en `firestore.rules`.

### Comprobar el nivel y la vista local

`npm test` comprueba la fórmula del nivel, la conservación de las marcas anteriores, el máximo de 45 estrellas y 4.500 XP, y la lógica de recompensas: saldo disponible, canje sin duplicar, título equipado, comodín y escudo, el +0,5 con su tope, tareas que no se reclaman dos veces, estrellas del perfil, el orden del ranking y el cierre y recuperación de sesiones. También comprueba que la XP, las estrellas totales y el nivel no bajan al gastar.

En `localhost` o `127.0.0.1` estas vistas no piden sesión. No se activan en GitHub Pages, no contienen alumnado real y no desactivan Firebase en el acceso normal.

- `/?vista=panel`
- `/diagramas-de-flujo/?vista=juego` abre los quince retos con el progreso de ejemplo.
- `/diagramas-de-flujo/?vista=docente` abre la revisión docente: los quince retos están disponibles y las pruebas no se guardan.
- `/recompensas/?vista=tienda`
- `/retos/?vista=retos`
- `/perfil/?vista=perfil`
- `/ranking/?vista=ranking`

El panel de ejemplo y el juego de ejemplo no usan el mismo progreso guardado. El saldo de la tienda sigue los puntos del panel.

### Prueba antes de compartir el enlace

1. Entra con una cuenta autorizada desde el panel, abre Diagramas de flujo sin volver a identificarte, completa un reto y cierra sesión. Abre otra sesión en un dispositivo o navegador diferente y comprueba que aparece el siguiente nivel y que el panel refleja las estrellas.
2. Entra con una cuenta de prueba fuera de `classMembers` y verifica que se muestra «Cuenta sin acceso al aula».
3. En los ordenadores compartidos, pulsa **Cerrar sesión** en la barra superior antes de cerrar el navegador. El ranking lo recuerda en la propia página.

## Saldos

- **Puntos.** `puntos disponibles = XP total − puntos gastados`. Sirven para títulos, insignias, escudo, Guía PRO y el +0,5.
- **Puntos de pista.** `50 × retos extra superados − spentHintPoints`. Cada comodín cuesta 100 puntos de pista y la mochila admite hasta cinco.
- **Estrellas del perfil.** `estrellas disponibles = estrellas ganadas − estrellas gastadas`. Sirven para el avatar, el marco y el color de fondo. Las estrellas totales del panel no bajan.

El panel muestra el progreso y los saldos. Desde ahí se entra en la tienda, las tareas y el ranking. El perfil se abre con **Mi perfil** en la barra superior.

## Tienda (`/recompensas/`)

El catálogo está en `REWARDS`, dentro de `rewards.js`. Cada ficha tiene `id`, `kind`, `title`, `detail`, `cost` y, si hace falta, `minLevel`, `minChallenges` o `minStars`. Una recompensa `unique: true` solo se canjea una vez. Un consumible suma hasta `maxStack`.

Para añadir otra, copia una ficha del mismo `kind` y añade su `id` a la lista permitida de `firestore.rules` (`validRewardState` o la lista que corresponda). Sin ese paso, la cuenta no podrá guardarla cuando las reglas estén publicadas.

Los títulos se equipan en la tienda o en el perfil. Las insignias se coleccionan. No hay animación al canjear.

### Ventajas en Diagramas de flujo

- **Pista.** Cada reto ofrece una pista gratis, sin restar estrellas.
- **Comodín de pista.** Revela una pista avanzada. Si la mochila está vacía, se puede canjear por 100 puntos de pista desde el reto. Ambas opciones conservan las estrellas.
- **Escudo antifallo.** El primer fallo de **Comprobar** en ese intento no suma a los fallos. El siguiente fallo ya cuenta.
- **Guía PRO.** Abre un esquema de cuatro patrones de TIC I: contador, acumulador, validación de entrada y bucle con centinela. Se abre desde la tienda, el panel y el juego.

### +0,5 en nota por esfuerzo

El canje cuesta 20.000 puntos disponibles, pide nivel 4 o más y 6 retos completados, y solo cabe **uno por evaluación**. El periodo activo es `EVALUATION_PERIOD` en `rewards.js` (`id: '2026-1'`, etiqueta «1.ª evaluación»). Para la siguiente evaluación cambia ese `id` por otro de la forma `2026-2` o `2027-1`. El anterior se conserva.

El documento queda en `players/{uid}/gradeClaims/{evaluación}` con `evaluation`, `cost` (20.000 para los canjes nuevos), `redeemedAt` y `status: 'pendiente'`. El alumnado no puede modificarlo. La revisión es manual en la consola de Firebase: el documento no lleva correo ni nombre, y Circuito no toca ningún cuaderno de notas. La tienda muestra el comprobante.

## Tareas y retos (`/retos/`)

La lista está en `TASKS`, dentro de `tasks.js`.

- `kind: 'linked'` se reclama cuando el progreso de Diagramas de flujo ya cumple `ready`. No se marca a mano.
- `kind: 'manual'` la marca el alumno una vez, cuando de verdad la ha hecho.

Cada id entra en `claimed` de `players/{uid}/tasks/state` y no se puede repetir. La XP y las estrellas se recalculan desde esa lista. Un id nuevo también hay que permitirlo en `validTaskState` de `firestore.rules`.

## Perfil (`/perfil/`)

`cosmetics.js` define ocho retratos circulares en SVG (cuatro femeninos y cuatro masculinos), marcos y colores de fondo de la paleta oscura (`#090a10`, `#111827`, `#0c1323`, `#36182b`). Cinta y Bigote cuestan 0 estrellas y ya vienen incluidos, uno de cada presentación, para poder elegir desde el primer día. Los otros seis cuestan 4, 6 u 8 estrellas, y Barba cuesta 10. Comprar dos veces no vuelve a cobrar, y volver a un aspecto ya comprado no devuelve estrellas. El estado vive en `players/{uid}/profile/state` (`spentStars`, `owned`, `avatar`, `frame`, `background`).

Si un perfil o una fila del ranking todavía guarda un avatar anterior (`nodo`, `terminal`, `rombo` o `bucle`), la web lo muestra como Cinta o Bigote y no deja el círculo vacío. Esos cuatro identificadores siguen admitidos en `firestore.rules` para no rechazar documentos ya guardados. Los identificadores nuevos también están en la lista. Hay que volver a publicar las reglas para que el alumnado pueda guardar los retratos nuevos.

El perfil agrupa el aspecto, los títulos y las insignias. Con **Editar nombre**, cada alumno elige su nombre visible en el ranking o deja el campo vacío para usar el alias del aula.

## Ranking (`/ranking/`)

La clase se ordena por nivel y estrellas totales descendentes, tiempo de sesión ascendente y alias alfabético en español. Cada fila muestra el nombre visible elegido por el alumno, el alias `ALU-XXXX`, el avatar, el nivel, las estrellas y el título equipado. El nombre se guarda en `leaderboardNames/{uid}` para que las actualizaciones de puntuación de `leaderboard/{uid}` lo conserven.

Las cuentas autorizadas del aula pueden consultar el ranking e identificar cada fila por su alias. Cada cuenta puede cambiar únicamente su propio nombre y su propia fila. Arriba se recuerda cerrar la sesión antes de cerrar el navegador.

Firestore comprueba que el tiempo de cada fila coincida con el de la cuenta en `players/{uid}/presence/state`. Si todavía falta el documento o el campo, el valor es cero. El cierre puede guardar presencia y ranking en una misma transacción.

Para comprobar estas reglas en el emulador local, ejecuta `npm ci` y luego `npx firebase-tools emulators:exec --project demo-circuito --only firestore --config firestore.emulator.json 'npm run test:rules'`.

## Tiempo de uso

El desempate usa `sessionSeconds` en `players/{uid}/presence/state`. Empieza en cero y conserva `accumulatedSeconds` como dato histórico. La autorización inicia el reloj; navegar en la misma pestaña conserva el inicio y los segundos ya sumados. Al cerrar sesión o salir de la página se registra el tramo pendiente, con un máximo de cinco horas por sesión. Una marca por minuto y una copia local permiten recuperar la última actividad conocida si la pestaña desaparece sin completar el guardado. Solo el total viaja en `leaderboard/{uid}` y queda fuera de las filas visibles.

## Publicar las reglas

1. Abre la consola de Firebase del proyecto **Juegos Aula TIC**.
2. Entra en **Firestore → Reglas**.
3. Sustituye el contenido por el de `firestore.rules` y pulsa **Publicar**.

Hasta ese momento la web sigue abriendo. El progreso de Diagramas de flujo usa las reglas que ya estaban. La web puede guardar recompensas, tareas y perfil en el navegador si Firestore los deniega. El nuevo desempate usa las marcas confirmadas por Firestore una vez publicadas sus reglas.

Las reglas de `gameProgress/circuito` no cambian: el documento sigue teniendo solo `levels` y la mejor marca no baja.


## Bloques en escena

El tema de Scratch tiene diez retos. Cada estrella suma 100 XP, hasta 30 estrellas y 3.000 XP. El documento `players/{uid}/gameProgress/bloques-escena` guarda la mejor marca de cada reto en orden. Los retos ligados de la lista de aula siguen leyendo únicamente Diagramas de flujo.

La bandera y los encabezados de recepción no cuentan para el límite de bloques. Un objetivo cumplido en el límite óptimo y sin intentos fallidos en esa visita da 3★. Hasta dos bloques por encima del límite (o dentro del límite tras un fallo) da 2★. Completarlo con más bloques da 1★. Se puede volver a intentar un reto desde la ruta y la mejor marca se conserva.

La pista gratis y la avanzada no afectan a la nota. La avanzada usa un comodín o 100 puntos de pista. Esos puntos se siguen ganando exclusivamente en los juegos extra, que mantienen su tope compartido de 10★ y 200 XP.


## Plano del proyecto

Juego voluntario de diseño previo a la programación en Scratch. Relaciona objetos, eventos y comportamientos (TICO.1.E.1.2 y E.1.3), descompone los proyectos de arriba abajo (E.2.1 y E.2.2) y reutiliza patrones de inicialización, mensajes y clones (E.2.3).

El documento `players/{uid}/gameProgress/plano-proyecto` guarda una estrella por reto, en orden. Cada reto aporta 50 puntos de pista y contribuye al mismo tope agregado de 10★ y 200 XP que los otros juegos extra. La vista previa se abre en localhost con `/plano-del-proyecto/?vista=plano-proyecto`.
