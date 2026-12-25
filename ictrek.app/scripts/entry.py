"""Bundle the offline Markdown lexer into the isolated VOS module."""
from pathlib import Path

app = Path(__file__).resolve().parents[1]
entry = 'spaces/com.ictrek.vai.workspace/index.js'

def bundle():
    vendor = app / 'vendor/marked'
    code = (app / 'src' / entry).read_bytes()
    return (b'/*\n' + (vendor / 'LICENSE').read_bytes() +
            b'\n*/\nconst markdown = (()=>{const exports={},module={exports};\n' +
            (vendor / 'marked.umd.js').read_bytes() +
            b'\nreturn module.exports})()\n' + code)

if __name__ == '__main__':
    import sys
    sys.stdout.buffer.write(bundle())
