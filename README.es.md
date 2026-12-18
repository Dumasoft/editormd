# Editormd

[English](https://github.com/Dumasoft/editormd/blob/main/README.md) · **Español**

Editor de Markdown para Django, listo para formularios y para el admin. Sustituye el `textarea` de un campo de texto
por un editor con barra de herramientas, colores de texto y de resaltado, y previsualización en el navegador. No
necesita dependencias de JavaScript ni pasos de compilación.

![Editor con la paleta de colores abierta](https://raw.githubusercontent.com/Dumasoft/editormd/main/docs/images/editormd.es.png)

![Previsualización del mismo texto](https://raw.githubusercontent.com/Dumasoft/editormd/main/docs/images/editormd-preview.es.png)

## Qué incluye

- Botones para títulos, negrita, cursiva, citas, código y listas (con viñetas, numeradas y de tareas).
- Colores de texto y de resaltado, con una paleta que puedes cambiar.
- Previsualización con un solo clic, sin pedir nada al servidor.
- Funciona en el admin, en tus formularios y en los inlines y formsets que se añaden en la página.
- Textos en inglés y castellano, según el idioma activo de Django.
- Colores adaptables a tu proyecto con variables CSS.

## Requisitos

- Python 3.9 o superior.
- Django 4.2 o superior.
- [Font Awesome](https://fontawesome.com/) 6 o superior, que pone los iconos de la barra. Basta con la versión
  gratuita y debe cargarla tu proyecto.

## Instalación

```bash
pip install editormd
```

Añade la aplicación a `INSTALLED_APPS`:

```python
INSTALLED_APPS = [
    ...
    'editormd',
]
```

## Uso

### En un modelo

Cambia `models.TextField` por `MDField`. La columna de la base de datos es la misma: `makemigrations` crea una
migración, pero no cambia los datos:

```python
from django.db import models

from editormd.fields import MDField


class Article(models.Model):
    title = models.CharField(max_length=200)
    text = MDField()
```

Los formularios de ese modelo, incluido el admin, muestran el editor sin hacer nada más.

### En el admin, sin cambiar el modelo

Si prefieres no tocar el modelo, usa el widget en el `ModelAdmin`:

```python
from django.contrib import admin
from django.db import models

from editormd.widgets import MDWidget

from .models import Article


@admin.register(Article)
class ArticleAdmin(admin.ModelAdmin):
    formfield_overrides = {
        models.TextField: {'widget': MDWidget},
    }
```

### En un formulario

```python
from django import forms

from editormd.fields import MDFormField
from editormd.widgets import MDWidget


class ContactForm(forms.Form):
    message = MDFormField()
    notes = forms.CharField(widget=MDWidget(), required=False)
```

### En tus plantillas

El widget declara su CSS y su JavaScript en `Media`. En el admin se cargan solos; en tus plantillas, pinta
`{{ form.media }}` y carga Font Awesome:

```html
<head>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css">
    {{ form.media }}
</head>
<body>
    <form method="post">
        {% csrf_token %}
        {{ form }}
        <button type="submit">Guardar</button>
    </form>
</body>
```

Puede haber varios editores en la misma página.

Las URLs del CSS y del JavaScript llevan la versión de la librería (por ejemplo, `?v=2.0.2`), así que al actualizarla
los navegadores no usan una copia vieja de la caché.

### Mostrar el contenido

El campo guarda Markdown. Para enseñarlo como HTML en tus páginas, usa el mismo conversor que la previsualización,
`EditorMD.to_html`. Solo admite Markdown y los `<span>` de color del editor: el resto de HTML se muestra como texto,
así que es seguro con contenido de los usuarios.

```html
{% load static %}
<script src="{% static 'editormd/js/editormd.js' %}"></script>

<article id="article"></article>
{{ article.text|json_script:"article-text" }}
<script>
    const text = JSON.parse(document.getElementById('article-text').textContent)
    document.getElementById('article').innerHTML = EditorMD.to_html(text)
</script>
```

Si lo conviertes en el servidor con otra librería de Markdown, permite los `<span style="color:…">` y
`<span style="background-color:…">` para que se vean los colores, y limpia el HTML resultante.

## Teclado

- Tab mete cuatro espacios en el texto.
- Para salir del editor con el teclado, pulsa Esc y luego Tab.

## Personalización

### Colores del editor

El editor toma sus colores de estas variables CSS si tu proyecto las define:

| Variable             | Para qué                                     | Valor por defecto |
|----------------------|----------------------------------------------|-------------------|
| `--principal-color`  | Borde del editor activo y botones al pasar   | `#59C2B5`         |
| `--secondary-color`  | Texto e iconos                               | `#1A2D3C`         |
| `--border`           | Bordes y separadores                         | `#CCCCCC`         |
| `--background-input` | Fondo de la barra                            | `#F4F4F4`         |

```css
:root {
    --principal-color: #7F77DD;
}
```

### Paleta de colores

La paleta está en `EditorMD.colors`, una lista de `{hex, label}`. Puedes cambiarla antes de que se abra:

```js
EditorMD.colors = [
    {hex: '#D4537E', label: 'Rosa'},
    {hex: '#1D9E75', label: 'Verde'},
]
```

### Botones propios

Copia `editormd/templates/editormd.html` en la carpeta `templates` de una de tus apps con otro nombre, añade botones a
la barra y usa un widget que apunte a esa plantilla:

```python
from editormd.widgets import MDWidget


class MyWidget(MDWidget):
    template_name = 'my_editor.html'
```

Cada botón indica qué texto pone:

- `data-md-before` y `data-md-after`: rodean la selección. Si falta `data-md-after`, se repite `data-md-before`.
- `data-md-line`: se pone al principio de cada línea seleccionada.
- `data-md-color="color"` o `data-md-color="background-color"`: abre la paleta de colores.

```html
<li><a href="#" title="Autor" data-md-before='<span style="color: #B079AB">**' data-md-after="**</span>">Autor</a></li>
```

### Editores creados desde JavaScript

Los editores de la página se preparan solos al cargarla, y también los de los formsets del admin que se añaden después.
Si creas uno de otra forma (por ejemplo, dentro de un modal), copia el HTML de `editormd/templates/editormd.html` y llama a:

```js
EditorMD.init(elemento)
```

## Desarrollo

La versión se cambia solo en `editormd/__init__.py`.

Tests de Python, con Django instalado:

```bash
python -m django test --settings=tests.settings
```

Tests del conversor de JavaScript, con Node 20 o superior:

```bash
node --test
```

## Licencia

BSD 2-Clause. Consulta [LICENSE](https://github.com/Dumasoft/editormd/blob/main/LICENSE).
