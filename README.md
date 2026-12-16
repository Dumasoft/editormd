# Editormd

Editor de Markdown para proyectos Django, con barra de herramientas, colores de texto y resaltado, y previsualización
en el navegador.

![Editormd](docs/images/editormd.png)

## Uso

Añade `editormd` a `INSTALLED_APPS` y usa el campo en tus modelos:

```python
from editormd.fields import MDField

class Article(models.Model):
    text = MDField()
```

O el widget en un formulario: `forms.CharField(widget=MDWidget())`.

El widget carga `editormd/css/editormd.css` y `editormd/js/editormd.js` con su `Media`: en el admin no hay que hacer
nada; en tus plantillas, pinta `{{ form.media }}`. Puede haber varios editores en la misma página. Las URLs llevan la
versión de la librería (`?v=2.0.0`), así que al actualizarla los navegadores no usan una copia vieja de la caché: la
versión se cambia solo en `editormd/__init__.py`.

En el texto, Tab mete cuatro espacios. Para salir del editor con el teclado, pulsa Esc y luego Tab.

Los iconos de la barra son de [Font Awesome](https://fontawesome.com/) 6 o superior, que debe cargar tu proyecto; basta
con la versión gratuita.

Los textos del editor están en inglés y traducidos al castellano: se muestran en el idioma activo de Django.

Los colores salen de las variables CSS `--principal-color`, `--secondary-color`, `--border` y `--background-input` si tu
proyecto las define; si no, se usan los de BookRiders.

## Editores creados desde JavaScript

Los editores de la página se preparan solos. Si creas uno después (por ejemplo, dentro de un modal), copia el HTML de
`templates/editormd.html` y llama a:

```js
EditorMD.init(elemento)
```

La barra se amplía con botones que indican qué texto ponen:

- `data-md-before` y `data-md-after`: rodean la selección. Si falta `data-md-after`, se repite `data-md-before`.
- `data-md-line`: se pone al principio de cada línea seleccionada.
- `data-md-color="color"` o `data-md-color="background-color"`: abre la paleta de colores.

```html
<a href="#" title="Autor" data-md-before='<span style="color: #B079AB">**' data-md-after="**</span>">Autor</a>
```

La paleta está en `EditorMD.colors` (lista de `{hex, label}`) y se puede cambiar antes de abrirla.

Para convertir Markdown en HTML seguro desde tu propio código: `EditorMD.to_html(texto)`.

## Tests

Los del widget y el campo, con Django instalado:

```bash
python -m django test --settings=tests.settings
```

Los del conversor de JavaScript, con Node 20 o superior:

```bash
node --test
```
