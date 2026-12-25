"""Bundle the offline Markdown lexer into the isolated VOS module."""
from pathlib import Path
import ast
import re
import json

app = Path(__file__).resolve().parents[1]
entry = 'spaces/com.ictrek.vai.workspace/index.js'

def bundle():
    vendor = app / 'vendor/marked'
    messages = json.loads((app / 'messages.json').read_text())
    source = (app / 'src' / entry).read_text()
    for literal in re.findall(r"""\btr\(('[^'\\]*(?:\\.[^'\\]*)*'|"[^"\\]*(?:\\.[^"\\]*)*")""", source):
        label = ast.literal_eval(literal)
        if label not in messages:
            raise ValueError(f'Missing translation for {label}')
    for label, row in messages.items():
        if set(row) != {'ja', 'ko', 'fr', 'ru', 'zh-TW'} or not all(row.values()):
            raise ValueError(f'Incomplete translations for {label}')
    data = json.dumps(messages, ensure_ascii=False, separators=(',', ':')).encode()
    code = b'const translations = ' + data + b';\n' + (app / 'src' / entry).read_bytes()
    return (b'/*\n' + (vendor / 'LICENSE').read_bytes() +
            b'\n*/\nconst markdown = (()=>{const exports={},module={exports};\n' +
            (vendor / 'marked.umd.js').read_bytes() +
            b'\nreturn module.exports})()\n' + code)

if __name__ == '__main__':
    import sys
    sys.stdout.buffer.write(bundle())
