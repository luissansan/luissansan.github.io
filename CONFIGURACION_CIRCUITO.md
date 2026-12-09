# Circuito · Diagramas de flujo

Juego de práctica para TIC I de 1.º de Bachillerato. Los 10 niveles recorren secuencias, simbología, trazas, decisiones encadenadas, bucles, acumuladores y centinelas. Los bloques y las conexiones se pueden manejar con ratón, pantalla táctil o teclado.

Cada reto desbloquea el siguiente y concede entre 1 y 3 estrellas. Las pistas y las comprobaciones fallidas reducen las estrellas del intento. Se conserva la mejor marca y cada estrella vale 100 XP. Los 10 retos conceden cinco insignias y permiten conseguir hasta 3.000 XP.

Circuito se publica desde la raíz de la rama `main` en [luissansan.github.io](https://luissansan.github.io/). El proyecto **Juegos Aula TIC** presta el servicio de acceso y progreso con Firebase Authentication y Cloud Firestore. Usa el plan Spark y la base de datos de Madrid (`europe-southwest1`).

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

- El alumnado inicia sesión con la cuenta de Google autorizada. En el mismo navegador y pestaña, la sesión se conserva al navegar entre juegos o recargar la página. En otro dispositivo, debe entrar con la misma cuenta.
- Al superar un nivel de Circuito se guarda su mejor puntuación de estrellas en `players/{uid}/gameProgress/circuito`. Desde esa puntuación se reconstruyen los niveles desbloqueados, la experiencia y las insignias. Los intentos incompletos y el progreso de la demo se mantienen fuera de la cuenta.
- Cada alumno tiene acceso a su propio progreso. Los correos de `classMembers` se conservan en Firestore y cada cuenta solo puede consultar su propia autorización. No incluyas la lista ni credenciales privadas en el repositorio.
- Las puntuaciones se calculan en el navegador y están pensadas para práctica formativa.

### Incorporar otro juego

Publica el nuevo juego en una ruta del mismo dominio y reutiliza `cloud.js` y `firebase-config.js`. Cada juego tiene un identificador fijo y su propio documento en `players/{uid}/gameProgress/{juego}`. Añade una regla específica para su documento y valida los campos que necesita. Usa Circuito como ejemplo de un juego que guarda estrellas y conserva la mejor marca. La autorización del alumnado en `classMembers` es común a toda la web.

### Prueba antes de compartir el enlace

1. Entra con una cuenta autorizada, completa un reto y cierra sesión. Abre otra sesión en un dispositivo o navegador diferente y comprueba que aparece el siguiente nivel.
2. Entra con una cuenta de prueba fuera de `classMembers` y verifica que se muestra «Cuenta sin acceso al aula».
3. En los ordenadores compartidos, usa **Mi sesión → Cerrar sesión** al terminar.
