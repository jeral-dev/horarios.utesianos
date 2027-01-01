# 🌿 Horarios Utesianos

Generador y organizador de horarios académicos con una estética limpia y acogedora de papelería. Diseñado para estudiantes de UTESA (y adaptable a cualquier universidad) que buscan armar, editar y exportar su horario sin tener que empezar desde cero cada vez.

---

## ✨ Características

- **Guardado automático (`localStorage`):** Tus materias, textos editables, modo oscuro y colores personalizados se guardan en el navegador.
- **Edición en vivo:** Agrega, **edita** o elimina asignaturas en cualquier momento sin perder el resto del horario.
- **Ordenamiento cronológico automático:** Las clases se agrupan por día y se ordenan según su hora de inicio (AM/PM), incluyendo soporte para materias *Virtual / Sin horario fijo*.
- **Personalización de estilo:**
  - Cabecera editable (título, subtítulo y pie de página con clic directo).
  - Selector de color sólido y gradiente con dirección configurable.
  - Modo oscuro / claro.
  - Botón **Reiniciar estilo** para volver al diseño de fábrica sin borrar tus materias.
- **Exportación a imagen (PNG):** Descarga tu horario limpio en alta resolución (oculta automáticamente la columna de acciones al exportar).

---

## 🛠️ Tecnologías

- **HTML5**
- **CSS3** (Variables CSS, diseño responsivo)
- **JavaScript (Vanilla)**
- **Google Fonts** (`Fredoka` y `Plus Jakarta Sans`)
- **html2canvas** (exportación a PNG)

---

## 🚀 Uso rápido

No requiere instalación ni servidor backend.

1. Clona este repositorio:
   ```bash
   git clone https://github.com/jeral-dev/horarios.utesianos.git
   ```
2. Abre `index.html` directamente en tu navegador.
3. Agrega tus asignaturas desde el panel lateral, personaliza el estilo si lo deseas y haz clic en **Descargar PNG** para guardar tu horario como imagen.

---

## 📁 Estructura del proyecto

```text
horarios.utesianos/
├── index.html   # Estructura principal y formulario de gestión
├── styles.css   # Tema papelería / verde salvia y modo oscuro
├── app.js       # Lógica de edición, ordenamiento, exportación y localStorage
├── LICENSE      # Licencia MIT
└── README.md    # Documentación del proyecto
```

---

## 📝 Notas

- Los datos se almacenan únicamente de forma local en tu navegador (`horarios_utesianos_v2`). Si limpias los datos del sitio o abres el proyecto desde otro dispositivo, iniciarás con un horario vacío.

---

## 📄 Licencia

Distribuido bajo la licencia **MIT**. Consulta el archivo [`LICENSE`](./LICENSE) para más información.
