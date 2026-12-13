# Circuito

Web de minijuegos para TIC I de 1.º de Bachillerato. La raíz (`/`) es el panel del alumnado. El juego Diagramas de flujo está en `/diagramas-de-flujo/`. Sus 15 niveles abarcan secuencias, simbología, trazas, decisiones, bucles, acumuladores y centinelas. En los niveles 11 a 15 se construyen diagramas desde un menú de bloques. En los tres últimos hay que identificar qué bloques sobran. Los bloques y las conexiones se pueden manejar con ratón, pantalla táctil o teclado.

Cada reto desbloquea el siguiente y concede entre 1 y 3 estrellas. Las pistas y las comprobaciones fallidas reducen las estrellas del intento. Se conserva la mejor marca y cada estrella vale 100 XP. Los 15 retos conceden seis insignias y permiten conseguir hasta 4.500 XP.

Circuito se publica desde la raíz de la rama `main` en [luissansan.github.io](https://luissansan.github.io/). El proyecto **Juegos Aula TIC** presta el servicio de acceso y progreso con Firebase Authentication y Cloud Firestore. Usa el plan Spark y la base de datos de Madrid (`europe-southwest1`).

## Panel del alumnado

El panel solo aparece con una sesión autorizada. Antes de entrar se mantiene la pantalla de acceso: correo `@g.educaand.es` y contraseña (con el alta inicial en `passwordActivations/{uid}`) o **Entrar con Google**, comprobando `classMembers/{email}.enabled`. La interfaz no muestra el nombre ni el correo: el botón de la cabecera es **Mi sesión**.

Arriba se ven las estrellas totales, la experiencia total y el nivel. Debajo, una tarjeta por tema. Hoy solo está Diagramas de flujo, con el progreso `x/15 retos · ★ n/45` y el enlace a `/diagramas-de-flujo/`. Quien abra esa ruta sin sesión ve otra vez la pantalla de acceso. La cabecera del juego tiene **Volver al panel**.

Los totales se calculan en el navegador a partir de `players/{uid}/gameProgress/*`. No hace falta una colección nueva. El registro de temas está en `TOPICS`, dentro de `progress.js`.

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
4. Cada juego usa su documento `players/{uid}/gameProgress/{juego}`. Añade en `firestore.rules` una regla específica y valida los campos que necesita. La de `circuito` sirve de ejemplo para estrellas y mejor marca. No hace falta otra colección: el panel lee los documentos que ya puede leer esa cuenta.
5. La autorización de `classMembers` vale para toda la web. El alta del alumnado no cambia.

### Comprobar el nivel y la vista local

`npm test` comprueba la fórmula del nivel del perfil, la conservación de las marcas anteriores y el máximo de 45 estrellas y 4.500 XP.

En `localhost` o `127.0.0.1`, `/?vista=panel` muestra el panel con un progreso de ejemplo y `/diagramas-de-flujo/?vista=juego` abre el juego sin pedir sesión. Esas vistas no se activan en GitHub Pages, no contienen alumnado real y no desactivan Firebase en el acceso normal.

### Prueba antes de compartir el enlace

1. Entra con una cuenta autorizada desde el panel, abre Diagramas de flujo sin volver a identificarte, completa un reto y cierra sesión. Abre otra sesión en un dispositivo o navegador diferente y comprueba que aparece el siguiente nivel y que el panel refleja las estrellas.
2. Entra con una cuenta de prueba fuera de `classMembers` y verifica que se muestra «Cuenta sin acceso al aula».
3. En los ordenadores compartidos, usa **Mi sesión → Cerrar sesión** al terminar.
