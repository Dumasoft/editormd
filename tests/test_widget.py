from django import forms
from django.test import SimpleTestCase
from django.utils import translation

from editormd import __version__
from editormd.fields import MDField, MDFormField
from editormd.widgets import MDWidget


class MDWidgetTests(SimpleTestCase):
    def render(self, value=''):
        return MDWidget().render('text', value, {'id': 'id_text'})

    def test_renders_textarea_with_name_id_and_value(self):
        self.assertInHTML('<textarea name="text" cols="40" rows="10" id="id_text">Hola</textarea>', self.render('Hola'))

    def test_escapes_value(self):
        html = self.render('</textarea><script>alert(1)</script>')
        self.assertNotIn('<script>', html)
        self.assertIn('&lt;/textarea&gt;&lt;script&gt;', html)

    def test_translates_texts(self):
        self.assertIn('Preview', self.render())
        with translation.override('es'):
            self.assertIn('Previsualización', self.render())

    def test_icons_are_inline_svg(self):
        html = self.render()
        self.assertIn('<svg class="editormd--icon"', html)
        self.assertNotIn('fa-', html)

    def test_toolbar_buttons_have_accessible_names(self):
        self.assertIn('aria-label="Bold"', self.render())
        with translation.override('es'):
            self.assertIn('aria-label="Negrita"', self.render())

    def test_media_loads_css_and_js_with_version(self):
        media = str(MDWidget().media)
        self.assertIn(f'/static/editormd/css/editormd.css?v={__version__}', media)
        self.assertIn(f'/static/editormd/js/editormd.js?v={__version__}', media)


class MDFieldTests(SimpleTestCase):
    def test_form_field_uses_widget(self):
        field = MDField().formfield()
        self.assertIsInstance(field, MDFormField)
        self.assertIsInstance(field.widget, MDWidget)

    def test_keeps_widget_when_other_is_given(self):
        field = MDField().formfield(widget=forms.Textarea)
        self.assertIsInstance(field.widget, MDWidget)
