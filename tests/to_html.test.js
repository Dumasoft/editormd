const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {join} = require('node:path')
const {test} = require('node:test')
const vm = require('node:vm')

const context = {document: {readyState: 'complete', addEventListener() {}, querySelectorAll: () => []}}
context.window = context
vm.runInNewContext(readFileSync(join(__dirname, '../editormd/static/editormd/js/editormd.js'), 'utf8'), context)
const {to_html} = context.EditorMD

test('convierte los casos compartidos con Python', () => {
    for (const {markdown, html} of JSON.parse(readFileSync(join(__dirname, 'to_html_cases.json'), 'utf8'))) {
        assert.equal(to_html(markdown), html, markdown)
    }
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
