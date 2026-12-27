"""Build a Pages artifact from an explicit allowlist; never copy the workspace."""
import argparse
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FILES = ('index.html','admin.html','app.js','admin.js','styles.css','favicon.svg','backend.js','config.js','questions.json')


def validate_config(text):
    match = re.search(r'supabaseUrl:\s*[\'"]([^\'"]*)[\'"]', text)
    key_match = re.search(r'publishableKey:\s*[\'"]([^\'"]*)[\'"]', text)
    if not match or not re.fullmatch(r'https://[a-z0-9-]+\.supabase\.co', match.group(1)) or not key_match:
        raise ValueError('Укажи публичные настройки Supabase через configure.bat.')
    key = key_match.group(1)
    if key.startswith('sb_publishable_') and len(key)>25:
        return
    try:
        part = key.split('.')[1]
        payload = json.loads(base64.urlsafe_b64decode(part + '=' * (-len(part) % 4)))
        if payload.get('role')=='anon':
            return
    except (ValueError, IndexError, UnicodeError):
        pass
    raise ValueError('Разрешён только publishable или legacy anon ключ. Секретные ключи публиковать нельзя.')


def build(output, allow_unconfigured=False):
    output = Path(output).resolve()
    source = ROOT / 'public'
    if output==source.resolve() or output==ROOT or ROOT in output.parents and output.parts[-1] in ('private','results','test_results'):
        raise ValueError('Небезопасная папка сборки.')
    if output.exists() and any(output.iterdir()):
        unexpected = {p.name for p in output.iterdir()} - set(FILES) - {'.nojekyll'}
        if unexpected:
            raise ValueError('Папка сборки содержит посторонние файлы. Выбери новую пустую папку.')
    config = (source / 'config.js').read_text('utf-8')
    if not allow_unconfigured:
        validate_config(config)
    output.mkdir(parents=True,exist_ok=True)
    for name in FILES:
        content=(source/name).read_bytes()
        # A sensitive key is forbidden even in a development artifact.
        if re.search(rb'sb_secret_[A-Za-z0-9_-]+', content):
            raise ValueError('В публичном файле обнаружен секретный ключ.')
        (output/name).write_bytes(content)
    (output/'.nojekyll').write_text('',encoding='utf-8')
    return output


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path,default=ROOT/'dist')
    parser.add_argument('--allow-unconfigured',action='store_true')
    args=parser.parse_args()
    print(build(args.output,args.allow_unconfigured))
