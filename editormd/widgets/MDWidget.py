from django.forms import Textarea


class MDWidget(Textarea):
    template_name = 'editormd.html'

    class Media:
        css = {
            'all': [
                'editormd/css/editormd.css',
            ]
        }
        js = [
            'editormd/js/editormd.js',
        ]
