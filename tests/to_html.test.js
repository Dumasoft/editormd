const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {join} = require('node:path')
const {test} = require('node:test')
const vm = require('node:vm')

const context = {document: {readyState: 'complete', addEventListener() {}, querySelectorAll: () => []}}
context.window = context
vm.runInNewContext(readFileSync(join(__dirname, '../editormd/static/editormd/js/editormd.js'), 'utf8'), context)
const {to_html} = context.EditorMD

test('convierte los bloques de Markdown', () => {
    assert.equal(to_html('# Título'), '<h1>Título</h1>')
    assert.equal(to_html('Era **una vez** un _cuento_ y *otro*'),
        '<p>Era <strong>una vez</strong> un <em>cuento</em> y <em>otro</em></p>')
    assert.equal(to_html('- uno\n- dos'), '<ul>\n<li>uno</li>\n<li>dos</li>\n</ul>')
    assert.equal(to_html('1. uno\n2. dos'), '<ol>\n<li>uno</li>\n<li>dos</li>\n</ol>')
    assert.equal(to_html('> cita'), '<blockquote>\n<p>cita</p>\n</blockquote>')
    assert.equal(to_html('a  \nb'), '<p>a<br />\nb</p>')
})

test('convierte el código sin interpretar su HTML', () => {
    assert.equal(to_html('    código <b>'), '<pre><code>código &lt;b&gt;\n</code></pre>')
    assert.equal(to_html('`<b>`'), '<p><code>&lt;b&gt;</code></p>')
})

test('convierte las tablas con su alineación', () => {
    assert.equal(to_html('| a | b |\n|:--|--:|\n| 1 | 2 |'), [
        '<table>', '<thead>', '<tr>', '<th style="text-align:left">a</th>', '<th style="text-align:right">b</th>', '</tr>',
        '</thead>', '<tbody>', '<tr>', '<td style="text-align:left">1</td>', '<td style="text-align:right">2</td>', '</tr>',
        '</tbody>', '</table>',
    ].join('\n'))
})

test('convierte enlaces e imágenes seguros', () => {
    assert.equal(to_html('[web](https://example.com)'),
        '<p><a href="https://example.com" rel="noopener noreferrer">web</a></p>')
    assert.equal(to_html('<https://example.com>'),
        '<p><a href="https://example.com" rel="noopener noreferrer">https://example.com</a></p>')
    assert.equal(to_html('![foto](/media/a.png)'), '<p><img alt="foto" src="/media/a.png" /></p>')
})

test('mantiene los colores del editor', () => {
    assert.equal(to_html('<span style="color:#378ADD">azul</span>'), '<p><span style="color:#378ADD">azul</span></p>')
    assert.equal(to_html('<span style="background-color: #EF9F27">ámbar</span>'),
        '<p><span style="background-color:#EF9F27">ámbar</span></p>')
})

test('escapa cualquier otro HTML', () => {
    for (const markdown of [
        '<script>alert(1)</script>',
        '<img src=x onerror=alert(1)>',
        '<span style="color:red;background:url(x)">a</span>',
        '<span style="color:#fff" onclick="x">a</span>',
    ]) {
        const html = to_html(markdown)
        assert.doesNotMatch(html, /<(script|img|span)/, html)
    }
})

test('no crea enlaces ni imágenes con URL peligrosas', () => {
    for (const markdown of ['[clic](javascript:alert(1))', '![x](javascript:alert(1))', '<javascript:alert(1)>']) {
        const html = to_html(markdown)
        assert.doesNotMatch(html, /<(a|img)\b/, html)
    }
    assert.doesNotMatch(to_html('[a](http://x.com/"onmouseover="alert(1))'), /onmouseover="/)
})
