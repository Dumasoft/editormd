(function () {
    'use strict'

    if (window.EditorMD) return

    const COLORS = [
        {hex: '#D4537E', label: 'Rosa'},
        {hex: '#1D9E75', label: 'Verde'},
        {hex: '#378ADD', label: 'Azul'},
        {hex: '#EF9F27', label: 'Ámbar'},
        {hex: '#7F77DD', label: 'Morado'},
        {hex: '#D85A30', label: 'Coral'},
        {hex: '#639922', label: 'Verde lima'},
        {hex: '#E24B4A', label: 'Rojo'},
        {hex: '#888780', label: 'Gris'},
        {hex: '#1A2D3C', label: 'Oscuro'},
    ]

    const LIST_ITEM = /^ {0,3}([-*+]|\d+\.)\s+(.*)$/
    const HR = /^ {0,3}([-*_])( *\1){2,} *$/
    const TABLE_SEPARATOR = /^ *\|? *:?-+:? *(\| *:?-+:? *)*\|? *$/
    const BLOCK_START = /^(#{1,6}| {0,3}>)/
    const SPAN_COLOR = /&lt;span style=&quot;(color|background-color): *(#[0-9a-fA-F]{3,8}|[a-zA-Z]+) *;?&quot;&gt;/g
    const SAFE_URL = /^(https?:\/\/|mailto:|\/|#)/i

    const escape_html = (text) =>
        text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

    const indented = (line) => /^( {4}|\t)/.test(line)

    const table_cells = (line) =>
        line.trim()
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((cell) => cell.trim())

    function to_html(markdown) {
        return blocks(markdown.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').split('\n'))
    }

    function blocks(lines) {
        const html = []
        const blank = (n) => n >= lines.length || !lines[n].trim()
        let i = 0

        while (i < lines.length) {
            const line = lines[i]
            const next = lines[i + 1] ?? ''

            if (!line.trim()) {
                i++
            } else if (indented(line)) {
                const code = []
                while (i < lines.length && (indented(lines[i]) || (!lines[i].trim() && indented(lines[i + 1] ?? '')))) {
                    code.push(lines[i++].replace(/^( {4}|\t)/, ''))
                }
                html.push(`<pre><code>${escape_html(code.join('\n'))}\n</code></pre>`)
            } else if (HR.test(line)) {
                html.push('<hr />')
                i++
            } else if (/^#{1,6}/.test(line)) {
                const [, hashes, text] = /^(#{1,6})([\s\S]*?)#*$/.exec(line.trimEnd())
                html.push(`<h${hashes.length}>${inline(text.trim())}</h${hashes.length}>`)
                i++
            } else if (/^ {0,3}>/.test(line)) {
                const quote = []
                while (!blank(i)) quote.push(lines[i++].replace(/^ {0,3}> ?/, ''))
                html.push(`<blockquote>\n${blocks(quote)}\n</blockquote>`)
            } else if (LIST_ITEM.test(line)) {
                i = list(lines, i, html)
            } else if (line.includes('|') && next.includes('|') && TABLE_SEPARATOR.test(next)) {
                const align = table_cells(next).map((cell) =>
                    /^:-+:$/.test(cell) ? 'center' : cell.startsWith(':') ? 'left' : cell.endsWith(':') ? 'right' : '')
                const row = (text, tag) => {
                    const cells = table_cells(text)
                    return `<tr>\n${align.map((side, n) =>
                        `<${tag}${side ? ` style="text-align:${side}"` : ''}>${inline(cells[n] ?? '')}</${tag}>`
                    ).join('\n')}\n</tr>`
                }
                const header = row(line, 'th')
                const body = []
                i += 2
                while (!blank(i)) body.push(row(lines[i++], 'td'))
                html.push(`<table>\n<thead>\n${header}\n</thead>\n<tbody>\n${body.join('\n')}\n</tbody>\n</table>`)
            } else if (/^(=+|-+) *$/.test(next)) {
                const level = next.startsWith('=') ? 1 : 2
                html.push(`<h${level}>${inline(line.trim())}</h${level}>`)
                i += 2
            } else {
                const paragraph = [line]
                i++
                while (!blank(i) && !HR.test(lines[i]) && !BLOCK_START.test(lines[i])) paragraph.push(lines[i++])
                html.push(`<p>${inline(paragraph.join('\n').trim())}</p>`)
            }
        }

        return html.join('\n')
    }

    function list(lines, start, html) {
        const tag = /^ *\d/.test(lines[start]) ? 'ol' : 'ul'
        const items = []
        let i = start

        while (i < lines.length) {
            const line = lines[i]
            const item = LIST_ITEM.exec(line)
            if (item) {
                items.push([item[2]])
            } else if (line.trim()) {
                items[items.length - 1].push(line.replace(/^( {4}|\t)/, ''))
            } else if (LIST_ITEM.test(lines[i + 1] ?? '') || indented(lines[i + 1] ?? '')) {
                items[items.length - 1].push('')
            } else {
                break
            }
            i++
        }

        const render = (item) => {
            const cut = item.findIndex((line, n) => n > 0 && (LIST_ITEM.test(line) || !line.trim()))
            const text = cut < 0 ? item : item.slice(0, cut)
            const rest = cut < 0 ? '' : blocks(item.slice(cut))
            return inline(text.join('\n').trim()) + (rest ? `\n${rest}\n` : '')
        }

        html.push(`<${tag}>\n${items.map((item) => `<li>${render(item)}</li>`).join('\n')}\n</${tag}>`)
        return i
    }

    function inline(text) {
        const kept = []
        const keep = (html) => `\u0000${kept.push(html) - 1}\u0000`
        const restore = (html) => html.replace(/\u0000(\d+)\u0000/g, (_match, n) => restore(kept[Number(n)]))
        const emphasis = (html) => html
            .replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, '<strong>$2</strong>')
            .replace(/\*(?=\S)([\s\S]*?\S)\*/g, '<em>$1</em>')
            .replace(/(^|\W)_(?=\S)([\s\S]*?\S)_(?!\w)/g, '$1<em>$2</em>')

        const html = escape_html(text)
            .replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_match, _ticks, code) => keep(`<code>${code.trim()}</code>`))
            .replace(/!\[([^\]]*)\]\(\s*([^\s)]+)[^)]*\)/g, (_match, alt, url) =>
                keep(SAFE_URL.test(url) ? `<img alt="${alt}" src="${url}" />` : alt))
            .replace(/\[([^\]]+)\]\(\s*([^\s)]+)[^)]*\)/g, (_match, label, url) =>
                keep(SAFE_URL.test(url) ? `<a href="${url}" rel="noopener noreferrer">${emphasis(label)}</a>` : emphasis(label)))
            .replace(/&lt;((?:https?:\/\/|mailto:)\S+?)&gt;/g, (_match, url) =>
                keep(`<a href="${url}" rel="noopener noreferrer">${url}</a>`))
            .replace(SPAN_COLOR, (_match, property, value) => keep(`<span style="${property}:${value}">`))
            .replace(/&lt;\/span&gt;/g, () => keep('</span>'))

        return restore(emphasis(html).replace(/ {2,}\n/g, '<br />\n'))
    }

    function replace_selection(textarea, text, select_start, select_end) {
        const start = textarea.selectionStart
        textarea.setRangeText(text, start, textarea.selectionEnd, 'end')
        textarea.setSelectionRange(start + select_start, start + select_end)
        textarea.focus()
    }

    function wrap(textarea, before, after) {
        const selected = textarea.value.substring(textarea.selectionStart, textarea.selectionEnd)
        replace_selection(textarea, before + selected + after, before.length, before.length + selected.length)
    }

    function prefix_lines(textarea, prefix) {
        const value = textarea.value
        const start = value.substring(0, textarea.selectionStart).lastIndexOf('\n') + 1
        let end = textarea.selectionEnd
        if (end > start && value[end - 1] === '\n') end--

        const text = value.substring(start, end).split('\n').map((line) => prefix + line).join('\n')
        textarea.setSelectionRange(start, end)
        replace_selection(textarea, text, text.length, text.length)
    }

    function apply_color(textarea, property, hex) {
        const value = textarea.value
        let start = textarea.selectionStart
        let end = textarea.selectionEnd
        if (start === end) return textarea.focus()

        const opening = value.substring(0, start).match(new RegExp(`<span style="${property}:[^"]*">$`))
        if (opening && value.substring(end).startsWith('</span>')) {
            start -= opening[0].length
            end += '</span>'.length
        }

        const inner = value.substring(start, end)
            .replace(new RegExp(`^<span style="${property}:[^"]*">([\\s\\S]*)</span>$`), '$1')
        const text = hex ? `<span style="${property}:${hex}">${inner}</span>` : inner
        textarea.setSelectionRange(start, end)
        replace_selection(textarea, text, 0, text.length)
    }

    function prepare_colors(root, textarea) {
        root.querySelectorAll('[data-md-color]').forEach((button) => {
            const container = button.parentElement
            const dropdown = container.querySelector('.editormd--color-dropdown')
            const bar = container.querySelector('.editormd--color-bar')

            const choose = (hex) => {
                bar.style.background = hex || 'transparent'
                dropdown.classList.remove('open')
                apply_color(textarea, button.dataset.mdColor, hex)
            }

            const swatches = () => EditorMD.colors.map((color) => {
                const swatch = document.createElement('button')
                swatch.type = 'button'
                swatch.className = 'editormd--color-swatch'
                swatch.style.background = color.hex
                swatch.title = color.label
                swatch.addEventListener('click', () => choose(color.hex))
                return swatch
            })

            button.addEventListener('click', (event) => {
                event.preventDefault()
                container.querySelector('.editormd--color-grid').replaceChildren(...swatches())
                dropdown.classList.toggle('open')
            })
            container.querySelector('.editormd--color-remove').addEventListener('click', (event) => {
                event.preventDefault()
                choose(null)
            })
        })
    }

    function prepare(root) {
        const textarea = root.querySelector('textarea')
        const preview = root.querySelector('.editormd--preview')

        if (!textarea || root.dataset.mdReady || root.closest('.empty-form')) return
        root.dataset.mdReady = 'true'

        root.querySelectorAll('[data-md-before], [data-md-line]').forEach((button) => {
            button.addEventListener('click', (event) => {
                event.preventDefault()
                if (button.dataset.mdLine !== undefined) {
                    prefix_lines(textarea, button.dataset.mdLine)
                } else {
                    wrap(textarea, button.dataset.mdBefore, button.dataset.mdAfter ?? button.dataset.mdBefore)
                }
            })
        })

        let tab_leaves = false
        textarea.addEventListener('blur', () => tab_leaves = false)
        textarea.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                tab_leaves = true
            } else if (event.key === 'Tab' && !event.shiftKey && !tab_leaves) {
                event.preventDefault()
                replace_selection(textarea, '    ', 4, 4)
            } else {
                tab_leaves = false
            }
        })

        textarea.addEventListener('invalid', () => root.classList.remove('editormd--previewing'))

        root.querySelectorAll('[data-md-mode]').forEach((button) => {
            button.addEventListener('click', (event) => {
                event.preventDefault()
                const previewing = button.dataset.mdMode === 'preview'
                if (previewing) preview.innerHTML = to_html(textarea.value)
                root.classList.toggle('editormd--previewing', previewing)
            })
        })

        prepare_colors(root, textarea)
    }

    function init(element = document) {
        if (element.matches?.('.editormd')) prepare(element)
        element.querySelectorAll?.('.editormd').forEach(prepare)
    }

    const EditorMD = {colors: COLORS, init, to_html}
    window.EditorMD = EditorMD

    document.addEventListener('click', (event) => {
        document.querySelectorAll('.editormd--color-dropdown.open').forEach((dropdown) => {
            if (!dropdown.parentElement.contains(event.target)) dropdown.classList.remove('open')
        })
    })

    document.addEventListener('formset:added', (event) => init(event.target))

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => init())
    } else {
        init()
    }
})()
