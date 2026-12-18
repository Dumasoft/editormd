# Editormd

**English** · [Español](https://github.com/Dumasoft/editormd/blob/main/README.es.md)

A Markdown editor for Django that is safe by default, has no dependencies, and looks like part of the admin. It
replaces a text field's `textarea` with an editor that has a toolbar, text and highlight colors, and an in-browser
preview. The same converter renders the content on your pages, so what you see in the preview is what gets published.

![The editor with the color palette open](https://raw.githubusercontent.com/Dumasoft/editormd/main/docs/images/editormd.png)

![The preview of the same text](https://raw.githubusercontent.com/Dumasoft/editormd/main/docs/images/editormd-preview.png)

## Why Editormd

- **No dependencies.** No jQuery, no third-party editor, no icon font and no build step: about 300 lines of
  JavaScript and inline SVG icons. `pip install` and it works.
- **Native in the admin.** It takes its colors from the Django admin, dark mode included, and works in inlines added to
  the page later.
- **Safe by default.** The converter only accepts Markdown and the editor's color tags. Any other HTML is shown as text
  and links with dangerous URLs are dropped, so you can render user content without extra sanitizing.
- **What you see is what gets published.** The `markdown` template filter produces exactly the same HTML as the
  preview. The tests check it against the JavaScript converter on thousands of inputs.

![The editor in the Django admin, in dark mode](https://raw.githubusercontent.com/Dumasoft/editormd/main/docs/images/editormd-admin.png)

## Features

- Buttons for headings, bold, italic, quotes, code and lists (bulleted, numbered and task lists).
- Text and highlight colors, with a palette you can change.
- One-click preview, with no request to the server.
- English and Spanish interface, following Django's active language.
- Colors that adapt to your project through CSS variables.

## Requirements

- Python 3.9 or later.
- Django 4.2 or later.

## Installation

```bash
pip install editormd
```

Add the app to `INSTALLED_APPS`:

```python
INSTALLED_APPS = [
    ...
    'editormd',
]
```

## Usage

### In a model

Replace `models.TextField` with `MDField`. The database column stays the same: `makemigrations` creates a migration,
but your data doesn't change.

```python
from django.db import models

from editormd.fields import MDField


class Article(models.Model):
    title = models.CharField(max_length=200)
    text = MDField()
```

Every form for that model, the admin included, shows the editor with nothing else to do.

### In the admin, without changing the model

If you'd rather not touch the model, set the widget on the `ModelAdmin`:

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

### In a form

```python
from django import forms

from editormd.fields import MDFormField
from editormd.widgets import MDWidget


class ContactForm(forms.Form):
    message = MDFormField()
    notes = forms.CharField(widget=MDWidget(), required=False)
```

### In your templates

The widget declares its CSS and JavaScript in `Media`. The admin loads them for you; in your own templates, render
`{{ form.media }}`:

```html
<head>
    {{ form.media }}
</head>
<body>
    <form method="post">
        {% csrf_token %}
        {{ form }}
        <button type="submit">Save</button>
    </form>
</body>
```

You can have several editors on the same page.

The CSS and JavaScript URLs carry the library version (for example, `?v=2.0.2`), so after an upgrade browsers don't
use a stale cached copy.

### Displaying the content

The field stores Markdown. To show it as HTML, use the `markdown` filter:

```html
{% load editormd %}

<article>{{ article.text|markdown }}</article>
```

The filter returns the same HTML as the editor's preview and marks it as safe: it only accepts Markdown and the
editor's color `<span>` tags, and any other HTML is shown as text. The converter is also available in Python and in
JavaScript:

```python
from editormd.converter import to_html

html = to_html(article.text)
```

```js
const html = EditorMD.to_html(text)
```

## Keyboard

- Tab inserts four spaces.
- To leave the editor with the keyboard, press Esc and then Tab.

## Customization

### Editor colors

In the Django admin, the editor uses the admin's colors and follows its light and dark themes. Elsewhere, it takes its
colors from these CSS variables when your project defines them:

| Variable             | Used for                                  | Default   |
|----------------------|-------------------------------------------|-----------|
| `--principal-color`  | Border of the active editor, button hover | `#59C2B5` |
| `--secondary-color`  | Text and icons                            | `#1A2D3C` |
| `--border`           | Borders and separators                    | `#CCCCCC` |
| `--background-input` | Toolbar background                        | `#F4F4F4` |

```css
:root {
    --principal-color: #7F77DD;
}
```

These variables also win inside the admin. For a dark theme outside the admin, set the editor's own variables too:

```css
.editormd {
    --editormd-surface: #121212;
    --editormd-text: #EEEEEE;
    --editormd-quiet: #D0D0D0;
}
```

### Color palette

The palette lives in `EditorMD.colors`, a list of `{hex, label}`. You can change it before it opens:

```js
EditorMD.colors = [
    {hex: '#D4537E', label: 'Pink'},
    {hex: '#1D9E75', label: 'Green'},
]
```

### Custom buttons

Copy `editormd/templates/editormd.html` into the `templates` folder of one of your apps under another name, add
buttons to the toolbar, and use a widget that points to that template:

```python
from editormd.widgets import MDWidget


class MyWidget(MDWidget):
    template_name = 'my_editor.html'
```

Each button says what text it inserts:

- `data-md-before` and `data-md-after`: wrap the selection. Without `data-md-after`, `data-md-before` is repeated.
- `data-md-line`: added at the start of each selected line.
- `data-md-color="color"` or `data-md-color="background-color"`: opens the color palette.

```html
<li><a href="#" title="Author" data-md-before='<span style="color: #B079AB">**' data-md-after="**</span>">Author</a></li>
```

### Editors created from JavaScript

Editors on the page set themselves up when it loads, and so do those in admin formsets added later. If you create one
some other way (inside a modal, for example), copy the HTML from `editormd/templates/editormd.html` and call:

```js
EditorMD.init(element)
```

## Development

The version is set in one place only: `editormd/__init__.py`.

Python tests, with Django installed:

```bash
python -m django test --settings=tests.settings
```

JavaScript converter tests, with Node 20 or later:

```bash
node --test
```

Both converters share the examples in `tests/to_html_cases.json`. When Node is installed, the Python tests also
compare both converters on 2,000 random inputs.

## License

BSD 2-Clause. See [LICENSE](https://github.com/Dumasoft/editormd/blob/main/LICENSE).
