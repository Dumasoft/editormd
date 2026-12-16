from django.forms import Media, Textarea
from django.templatetags.static import static

from editormd import __version__


def versioned_static(path):
    return f'{static(path)}?v={__version__}'


class MDWidget(Textarea):
    template_name = 'editormd.html'

    @property
    def media(self):
        return Media(
            css={'all': [versioned_static('editormd/css/editormd.css')]},
            js=[versioned_static('editormd/js/editormd.js')],
        )
