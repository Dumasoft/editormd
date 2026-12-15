from django import forms
from django.db import models

from editormd.widgets import MDWidget


class MDFormField(forms.CharField):
    def __init__(self, *args, **kwargs):
        kwargs['widget'] = MDWidget
        super().__init__(*args, **kwargs)


class MDField(models.TextField):
    def formfield(self, **kwargs):
        return super().formfield(**{'form_class': MDFormField, **kwargs})
