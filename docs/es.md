# HVV Hamburg

Las próximas salidas de autobuses, trenes y ferris de la red HVV de Hamburgo, en Gladys. Los datos provienen del servicio web HVV Geofox GTI (nube): la integración necesita conexión a internet y cubre las paradas de la zona HVV, en Alemania.

## Instalación

1. En Gladys, abre **Integraciones** y luego la tienda de integraciones externas.
2. Busca **HVV Hamburg** y haz clic en **Instalar**.
3. Espera a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Necesitas una **cuenta de API** (usuario y contraseña) del servicio web HVV GTI, que el HVV concede bajo petición (ver [HVV Geofox GTI](https://www.hvv.de/en/geofox-gti)). Después abre la pestaña **Configuración**:

- **Usuario de la API** y **Contraseña de la API**: tu cuenta GTI. La contraseña se guarda como secreto y nunca se registra.
- **Parada**: el nombre de tu parada, p. ej. `Hamburg Hbf`. Se usa la mejor coincidencia del HVV.
- **Salidas a mostrar** (1 a 10), **Tiempo a pie** (se omiten las salidas anteriores), **Alerta de retraso** (minutos de retraso que activan el disparador) e **Intervalo de actualización** (mínimo 60 s).
- Haz clic en **Probar la conexión**: el mensaje confirma la cuenta, la parada y las salidas leídas.

## Dispositivos

Tras guardar, lanza una búsqueda: la integración propone un dispositivo, **HVV <parada>**, con tres funciones de solo lectura: **Next departure** (minutos), **Delay** (minutos) y **Next line** (texto, p. ej. `U1 → Norderstedt Mitte`). Añádelo a tus estancias y paneles como cualquier dispositivo.

## Escenas y paneles

**Disparadores**

- **Salida retrasada**: una salida tiene al menos el retraso configurado. Filtros: línea, transporte (autobús, tren, ferry). Variables: línea, dirección, transporte, minutos, retraso, andén.
- **Salida cancelada**: se cancela una salida. Mismos filtros y variables.

**Acciones**

- **Obtener la próxima salida**: la próxima salida en servicio, opcionalmente de una línea. Salidas: encontrada, línea, dirección, minutos, retraso.
- **Actualizar las salidas**: lee las salidas ahora. Salida: cantidad.

**Widget**

**Próximas salidas**: las salidas de tu parada en lista, con minutos, retrasos y cancelaciones, y un botón de actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abre una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-hvv-hamburg/issues).
