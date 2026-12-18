from django import template
from django.utils.safestring import mark_safe

from editormd.converter import to_html

register = template.Library()


@register.filter
def markdown(value):
    if value is None:
        return ''
    return mark_safe(to_html(str(value)))
