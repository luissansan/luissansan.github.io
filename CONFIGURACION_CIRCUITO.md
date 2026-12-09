# Circuito · Diagramas de flujo

Juego de práctica para TIC I de 1.º de Bachillerato. Los 10 niveles recorren secuencias, simbología, trazas, decisiones encadenadas, bucles, acumuladores y centinelas. Los bloques y las conexiones se pueden manejar con ratón, pantalla táctil o teclado.

Cada reto desbloquea el siguiente y concede entre 1 y 3 estrellas. Las pistas y las comprobaciones fallidas reducen las estrellas del intento. Se conserva la mejor marca y cada estrella vale 100 XP. Los 10 retos conceden cinco insignias y permiten conseguir hasta 3.000 XP.

La web de Circuito se publica desde la raíz de la rama `main` en [luissansan.github.io](https://luissansan.github.io/). Hasta configurar Firebase, el modo demo guarda el avance en el navegador.

## Activar las cuentas del alumnado

Usa un proyecto Firebase separado para el aula. La web sigue alojada en GitHub Pages y Firebase se encarga del acceso y del progreso.

1. Registra una aplicación web en Firebase. En **Authentication → Métodos de acceso**, activa **Google** y configura el correo de asistencia del proyecto.
2. En **Authentication → Settings → Authorized domains**, añade `luissansan.github.io`. Para probar el inicio de sesión desde tu equipo, añade también `localhost`.
3. Crea la base de datos predeterminada de **Cloud Firestore**. Pega el contenido de `firestore.rules` en la pestaña **Reglas** y publícalo.
4. En **Firestore → Datos** crea la colección `classMembers`. Por cada cuenta autorizada, crea un documento cuyo ID sea el correo completo de esa cuenta tal como aparece en Google. Añade el campo booleano `enabled` con valor `true`. Conserva la lista en Firebase.
5. Sustituye el valor `null` de `firebase-config.js` por el objeto de configuración pública que muestra Firebase para la aplicación web. Conserva la línea `export const firebaseConfig = …`. Sube ese cambio y espera al despliegue.

[Acceso con Google](https://firebase.google.com/docs/auth/web/google-signin) · [Reglas de Firestore](https://firebase.google.com/docs/firestore/security/rules-conditions)

La página publicada abre la pantalla de acceso cuando tiene una configuración Firebase. El alumnado entra con su cuenta autorizada de Google y ve solo su progreso. Firestore guarda las estrellas por nivel con el identificador de Firebase. El juego calcula las estrellas en el navegador y están pensadas para práctica formativa.

### Prueba antes de compartir el enlace

1. Entra con una cuenta autorizada, completa un reto y cierra sesión. Abre otra sesión en un dispositivo o navegador diferente y comprueba que aparece el siguiente nivel.
2. Entra con una cuenta de prueba fuera de `classMembers` y verifica que se muestra «Cuenta sin acceso al aula».
3. En los ordenadores compartidos, usa **Mi sesión → Cerrar sesión** al terminar.
