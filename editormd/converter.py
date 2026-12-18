import re

_SPACE = '\t\n\v\f\r   ' + ''.join(map(chr, range(0x2000, 0x200b))) + '    　﻿'
_S = f'[{_SPACE}]'
_NS = f'[^{_SPACE}]'
_W = '[A-Za-z0-9_]'
_NW = '[^A-Za-z0-9_]'
_DOT = '[^\n\r  ]'

_LIST_ITEM = re.compile(r' {0,3}([-*+]|[0-9]+\.)' + _S + '+(' + _DOT + r'*)\Z')
_HR = re.compile(r' {0,3}([-*_])( *\1){2,} *\Z')
_TABLE_SEPARATOR = re.compile(r' *\|? *:?-+:? *(\| *:?-+:? *)*\|? *\Z')
_BLOCK_START = re.compile(r'(#{1,6}| {0,3}>)')
_HEADING = re.compile(r'(#{1,6})([\s\S]*?)#*\Z')
_INDENT = re.compile(r'^( {4}|\t)')
_SPAN_COLOR = re.compile(r'&lt;span style=&quot;(color|background-color): *(#[0-9a-fA-F]{3,8}|[a-zA-Z]+) *;?&quot;&gt;')
_SAFE_URL = re.compile(r'(https?://|mailto:|/|#)', re.IGNORECASE | re.ASCII)

_CODE = re.compile(r'(`+)([\s\S]*?[^`])\1(?!`)')
_IMAGE = re.compile(r'!\[([^\]]*)\]\(' + _S + f'*([^{_SPACE})]+)' + r'[^)]*\)')
_LINK = re.compile(r'\[([^\]]+)\]\(' + _S + f'*([^{_SPACE})]+)' + r'[^)]*\)')
_AUTOLINK = re.compile(r'&lt;((?:https?://|mailto:)' + _NS + r'+?)&gt;')
_STRONG = re.compile(r'(\*\*|__)(?=' + _NS + r')([\s\S]*?' + _NS + r')\1')
_EM_STAR = re.compile(r'\*(?=' + _NS + r')([\s\S]*?' + _NS + r')\*')
_EM_UNDERSCORE = re.compile('(^|' + _NW + ')_(?=' + _NS + r')([\s\S]*?' + _NS + ')_(?!' + _W + ')')
_KEPT = re.compile('\x00([0-9]+)\x00')


def _trim(text):
    return text.strip(_SPACE)


def _at(lines, n):
    return lines[n] if n < len(lines) else ''


def _indented(line):
    return _INDENT.match(line) is not None


def _unindent(line):
    return _INDENT.sub('', line, count=1)


def _escape_html(text):
    return text.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


def _table_cells(line):
    text = _trim(line)
    if text.startswith('|'):
        text = text[1:]
    if text.endswith('|'):
        text = text[:-1]
    return [_trim(cell) for cell in text.split('|')]


def to_html(markdown):
    text = re.sub(r'\r\n?', '\n', markdown).replace('\x00', '')
    return _blocks(text.split('\n'))


def _blocks(lines):
    html = []

    def blank(n):
        return n >= len(lines) or not _trim(lines[n])

    i = 0
    while i < len(lines):
        line = lines[i]
        following = _at(lines, i + 1)

        if not _trim(line):
            i += 1
        elif _indented(line):
            code = []
            while i < len(lines) and (_indented(lines[i]) or (not _trim(lines[i]) and _indented(_at(lines, i + 1)))):
                code.append(_unindent(lines[i]))
                i += 1
            html.append('<pre><code>' + _escape_html('\n'.join(code)) + '\n</code></pre>')
        elif _HR.match(line):
            html.append('<hr />')
            i += 1
        elif re.match('#{1,6}', line):
            hashes, text = _HEADING.match(line.rstrip(_SPACE)).groups()
            html.append(f'<h{len(hashes)}>{_inline(_trim(text))}</h{len(hashes)}>')
            i += 1
        elif re.match(' {0,3}>', line):
            quote = []
            while not blank(i):
                quote.append(re.sub('^ {0,3}> ?', '', lines[i], count=1))
                i += 1
            html.append(f'<blockquote>\n{_blocks(quote)}\n</blockquote>')
        elif _LIST_ITEM.match(line):
            i = _list(lines, i, html)
        elif '|' in line and '|' in following and _TABLE_SEPARATOR.match(following):
            align = [
                'center' if re.match(r':-+:\Z', cell) else
                'left' if cell.startswith(':') else
                'right' if cell.endswith(':') else ''
                for cell in _table_cells(following)
            ]

            def row(text, tag):
                cells = _table_cells(text)
                return '<tr>\n' + '\n'.join(
                    _cell(tag, side, cells[n] if n < len(cells) else '') for n, side in enumerate(align)
                ) + '\n</tr>'

            header = row(line, 'th')
            body = []
            i += 2
            while not blank(i):
                body.append(row(lines[i], 'td'))
                i += 1
            html.append('<table>\n<thead>\n' + header + '\n</thead>\n<tbody>\n' + '\n'.join(body) + '\n</tbody>\n</table>')
        elif re.match(r'(=+|-+) *\Z', following):
            level = 1 if following.startswith('=') else 2
            html.append(f'<h{level}>{_inline(_trim(line))}</h{level}>')
            i += 2
        else:
            paragraph = [line]
            i += 1
            while not blank(i) and not _HR.match(lines[i]) and not _BLOCK_START.match(lines[i]):
                paragraph.append(lines[i])
                i += 1
            html.append('<p>' + _inline(_trim('\n'.join(paragraph))) + '</p>')

    return '\n'.join(html)


def _cell(tag, side, text):
    style = f' style="text-align:{side}"' if side else ''
    return f'<{tag}{style}>{_inline(text)}</{tag}>'


def _list(lines, start, html):
    tag = 'ol' if re.match(' *[0-9]', lines[start]) else 'ul'
    items = []
    i = start

    while i < len(lines):
        line = lines[i]
        item = _LIST_ITEM.match(line)
        if item:
            items.append([item.group(2)])
        elif _trim(line):
            items[-1].append(_unindent(line))
        elif _LIST_ITEM.match(_at(lines, i + 1)) or _indented(_at(lines, i + 1)):
            items[-1].append('')
        else:
            break
        i += 1

    def render(item):
        cut = next((n for n, line in enumerate(item) if n > 0 and (_LIST_ITEM.match(line) or not _trim(line))), -1)
        text = item if cut < 0 else item[:cut]
        rest = '' if cut < 0 else _blocks(item[cut:])
        return _inline(_trim('\n'.join(text))) + (f'\n{rest}\n' if rest else '')

    html.append(f'<{tag}>\n' + '\n'.join(f'<li>{render(item)}</li>' for item in items) + f'\n</{tag}>')
    return i


def _emphasis(html):
    html = _STRONG.sub(r'<strong>\2</strong>', html)
    html = _EM_STAR.sub(r'<em>\1</em>', html)
    return _EM_UNDERSCORE.sub(r'\1<em>\2</em>', html)


def _inline(text):
    kept = []

    def keep(html):
        kept.append(html)
        return f'\x00{len(kept) - 1}\x00'

    def restore(html):
        return _KEPT.sub(lambda match: restore(kept[int(match.group(1))]), html)

    def image(match):
        alt, url = match.groups()
        return keep(f'<img alt="{alt}" src="{url}" />' if _SAFE_URL.match(url) else alt)

    def link(match):
        label, url = match.groups()
        return keep(f'<a href="{url}" rel="noopener noreferrer">{_emphasis(label)}</a>' if _SAFE_URL.match(url) else _emphasis(label))

    html = _escape_html(text)
    html = _CODE.sub(lambda match: keep(f'<code>{_trim(match.group(2))}</code>'), html)
    html = _IMAGE.sub(image, html)
    html = _LINK.sub(link, html)
    html = _AUTOLINK.sub(lambda match: keep(f'<a href="{match.group(1)}" rel="noopener noreferrer">{match.group(1)}</a>'), html)
    html = _SPAN_COLOR.sub(lambda match: keep(f'<span style="{match.group(1)}:{match.group(2)}">'), html)
    html = re.sub('&lt;/span&gt;', lambda match: keep('</span>'), html)

    return restore(re.sub(' {2,}\n', '<br />\n', _emphasis(html)))
