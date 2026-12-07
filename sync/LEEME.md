# Conectar «Juegos» con una Hoja de Google

Así el menú guarda el progreso de cada jugador en tu Hoja y lo puedes ver desde cualquier móvil.

1. (Ya hecho por Claude: proyecto «Juegos - servidor» en la cuenta de Carlos, que crea la Hoja «Juegos – progreso».) Para montarlo de nuevo: crea un proyecto en script.google.com.
2. Menú **Extensiones › Apps Script**. Borra lo que haya y pega el contenido de `apps-script.gs`.
3. En la línea `const CODIGO = 'CAMBIA-ESTE-CODIGO';` pon tu código familiar entre las comillas. Guarda con el disquete.
4. Botón **Implementar › Nueva implementación**. En el engranaje elige **Aplicación web**.
   - Ejecutar como: **Yo**.
   - Quién tiene acceso: **Cualquier usuario** (sin esto los móviles no pueden enviar datos; el código familiar es lo que protege la lectura).
5. Pulsa **Implementar**, autoriza el acceso con tu cuenta (Google avisará de que la app no está verificada: «Configuración avanzada › Ir a…», es tu propio script) y copia la **URL de la aplicación web** (acaba en `/exec`).
6. En cada móvil, abre el menú «Juegos», despliega **Conectar con la Hoja de Google**, pega la URL y el código, y pulsa **Guardar y sincronizar**.

La pestaña «Progreso» de la Hoja se crea sola. Cada fila es un jugador en un juego y en un móvil.
Si cambias el script, publica con **Implementar › Gestionar implementaciones › Editar › Versión nueva** para que la URL siga siendo la misma.
