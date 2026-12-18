import json
import random
import shutil
import subprocess
from pathlib import Path
from unittest import skipUnless

from django.template import Context, Template
from django.test import SimpleTestCase

from editormd.converter import to_html

TESTS = Path(__file__).parent
SCRIPT = TESTS.parent / 'editormd' / 'static' / 'editormd' / 'js' / 'editormd.js'
CASES = json.loads((TESTS / 'to_html_cases.json').read_text(encoding='utf-8'))

FRAGMENTS = [
    '#', '## ', '####### ', ' ', '  ', '    ', '\t', '\n', '\n\n', '\r\n', '\r', '\x00', '*', '**', '_', '__', '`', '```',
    '-', '+', '1.', '12. ', '- ', '* ', '> ', '|', ':--', '--:', ':-:', '---', '***', '===', '[', ']', '(', ')', '![',
    '](', 'https://example.com/a', 'mailto:a@b.c', 'javascript:x', '/path', '#frag', '<', '>', '&', '"', '&lt;',
    '<span style="color:#378ADD">', '<span style="background-color: red;">', '</span>', '<https://x.y>', '<script>',
    'á', 'ß', 'ſ', 'K', ' ', ' ', '　', '﻿', '\x1c', '\x85', '\U0001f600', 'texto', 'a', '1',
    '_x_', 'snake_case_name', '\v', '\f',
]

JAVASCRIPT = """
const vm = require('node:vm')
const fs = require('node:fs')
const context = {document: {readyState: 'complete', addEventListener() {}, querySelectorAll: () => []}}
context.window = context
vm.runInNewContext(fs.readFileSync(process.argv[1], 'utf8'), context)
const inputs = JSON.parse(fs.readFileSync(0, 'utf8'))
process.stdout.write(JSON.stringify(inputs.map((markdown) => context.EditorMD.to_html(markdown))))
"""


class ToHtmlTests(SimpleTestCase):
    def test_converts_shared_cases(self):
        for case in CASES:
            with self.subTest(case['markdown']):
                self.assertEqual(to_html(case['markdown']), case['html'])

    def test_escapes_any_other_html(self):
        for markdown in [
            '<script>alert(1)</script>',
            '<img src=x onerror=alert(1)>',
            '<span style="color:red;background:url(x)">a</span>',
            '<span style="color:#fff" onclick="x">a</span>',
        ]:
            with self.subTest(markdown):
                self.assertNotRegex(to_html(markdown), r'<(script|img|span)')

    def test_rejects_dangerous_urls(self):
        for markdown in ['[clic](javascript:alert(1))', '![x](javascript:alert(1))', '<javascript:alert(1)>']:
            with self.subTest(markdown):
                self.assertNotRegex(to_html(markdown), r'<(a|img)\b')
        self.assertNotIn('onmouseover="', to_html('[a](http://x.com/"onmouseover="alert(1))'))

    @skipUnless(shutil.which('node'), 'Node.js is not installed')
    def test_matches_javascript(self):
        rng = random.Random(0)
        inputs = [case['markdown'] for case in CASES] + [
            ''.join(rng.choice(FRAGMENTS) for _ in range(rng.randint(0, 40))) for _ in range(2000)
        ]
        result = subprocess.run(
            ['node', '-e', JAVASCRIPT, str(SCRIPT)],
            input=json.dumps(inputs), capture_output=True, text=True, encoding='utf-8', check=True,
        )
        for markdown, html in zip(inputs, json.loads(result.stdout)):
            self.assertEqual(to_html(markdown), html, repr(markdown))


class MarkdownFilterTests(SimpleTestCase):
    def render(self, value):
        return Template('{% load editormd %}{{ value|markdown }}').render(Context({'value': value}))

    def test_renders_html(self):
        self.assertEqual(self.render('Era **una vez**'), '<p>Era <strong>una vez</strong></p>')

    def test_escapes_html(self):
        self.assertEqual(self.render('<script>alert(1)</script>'), '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>')

    def test_empty_value(self):
        self.assertEqual(self.render(None), '')
