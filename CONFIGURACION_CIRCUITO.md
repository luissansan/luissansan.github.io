# Circuito

Web de minijuegos para TIC I de 1.º de Bachillerato. La raíz (`/`) es el panel del alumnado. El juego Diagramas de flujo está en `/diagramas-de-flujo/`. Sus 10 niveles recorren secuencias, simbología, trazas, decisiones encadenadas, bucles, acumuladores y centinelas. Los bloques y las conexiones se pueden manejar con ratón, pantalla táctil o teclado.

Cada reto desbloquea el siguiente y concede entre 1 y 3 estrellas. Las pistas y las comprobaciones fallidas reducen las estrellas del intento. Se conserva la mejor marca y cada estrella vale 100 XP. Los 10 retos conceden cinco insignias y permiten conseguir hasta 3.000 XP.

Circuito se publica desde la raíz de la rama `main` en [luissansan.github.io](https://luissansan.github.io/). El proyecto **Juegos Aula TIC** presta el servicio de acceso y progreso con Firebase Authentication y Cloud Firestore. Usa el plan Spark y la base de datos de Madrid (`europe-southwest1`).

## Panel del alumnado

El panel solo aparece con una sesión autorizada. Antes de entrar se mantiene la pantalla de acceso: correo `@g.educaand.es` y contraseña (con el alta inicial en `passwordActivations/{uid}`) o **Entrar con Google**, comprobando `classMembers/{email}.enabled`. La interfaz no muestra el nombre ni el correo: el botón de la cabecera es **Mi sesión**.

Arriba se ven las estrellas totales, la experiencia total y el nivel. Debajo, una tarjeta por tema. Hoy solo está Diagramas de flujo, con el progreso `x/10 retos · ★ n/30` y el enlace a `/diagramas-de-flujo/`. Quien abra esa ruta sin sesión ve otra vez la pantalla de acceso. La cabecera del juego tiene **Volver al panel**.

Los totales se calculan en el navegador a partir de `players/{uid}/gameProgress/*`. No hace falta una colección nueva. El registro de temas está en `TOPICS`, dentro de `progress.js`.

El nivel 1 corresponde a 0 XP y 0 estrellas. Para el nivel N hacen falta, a la vez, `(N − 1) × 500` XP y `(N − 1) × 5` estrellas. Si falta experiencia o faltan estrellas, el nivel no sube. La barra indica el avance hacia el siguiente nivel y el texto dice cuánta XP y cuántas estrellas faltan. Las dos constantes están al principio de `progress.js` (`LEVEL_XP_STEP` y `LEVEL_STAR_STEP`). Con los temas actuales el máximo jugable es el nivel 7 (3.000 XP y 30 estrellas); la misma fórmula sigue cuando un juego nuevo otorgue XP que no salga de las estrellas.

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

### Incorporar otro tema

1. Publica el juego en una carpeta del mismo dominio, por ejemplo `/nuevo-tema/`, y reutiliza `cloud.js`, `gate.js` y `firebase-config.js`. Las rutas de la página son absolutas desde la raíz del dominio (`/styles.css`, `/nuevo-tema/app.js`) para que funcionen igual en GitHub Pages y en un servidor estático local.
2. Añade una entrada a `TOPICS` en `progress.js`: identificador del documento, título, descripción, ruta, número de retos, estrellas máximas y de dónde sale la XP.
3. Si cada estrella vale una cantidad fija de XP, usa `xpFrom: 'stars'` y `xpPerStar`. Si el juego guarda la experiencia aparte, usa `xpFrom: 'field'` y un número `xp` en el documento. Diagramas de flujo sigue el primer caso: el documento solo tiene `levels` y 1 estrella = 100 XP.
4. Cada juego usa su documento `players/{uid}/gameProgress/{juego}`. Añade en `firestore.rules` una regla específica y valida los campos que necesita. La de `circuito` sirve de ejemplo para estrellas y mejor marca. No hace falta otra colección: el panel lee los documentos que ya puede leer esa cuenta.
5. La autorización de `classMembers` vale para toda la web. El alta del alumnado no cambia.

### Comprobar el nivel y la vista local

`npm test` ejecuta la fórmula de nivel: cero, el paso exacto de 5 estrellas y 500 XP, XP alta con estrellas insuficientes, estrellas altas con XP insuficiente, y el máximo de 30 estrellas y 3.000 XP.

En `localhost` o `127.0.0.1`, `/?vista=panel` muestra el panel con un progreso de ejemplo y `/diagramas-de-flujo/?vista=juego` abre el juego sin pedir sesión. Esas vistas no se activan en GitHub Pages, no contienen alumnado real y no desactivan Firebase en el acceso normal.

### Prueba antes de compartir el enlace

1. Entra con una cuenta autorizada desde el panel, abre Diagramas de flujo sin volver a identificarte, completa un reto y cierra sesión. Abre otra sesión en un dispositivo o navegador diferente y comprueba que aparece el siguiente nivel y que el panel refleja las estrellas.
2. Entra con una cuenta de prueba fuera de `classMembers` y verifica que se muestra «Cuenta sin acceso al aula».
3. En los ordenadores compartidos, usa **Mi sesión → Cerrar sesión** al terminar.
