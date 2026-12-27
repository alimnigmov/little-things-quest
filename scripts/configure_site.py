"""Save public Supabase connection settings. Never accepts a secret key."""
import json
import sys
from pathlib import Path

from build_site import validate_config


def configure(url,key):
    content = '// Public Supabase settings; security is enforced by database permissions.\nwindow.LITTLE_THINGS_CONFIG = Object.freeze({\n  supabaseUrl: '+json.dumps(url.rstrip('/'))+',\n  publishableKey: '+json.dumps(key)+'\n});\n'
    validate_config(content)
    (Path(__file__).resolve().parents[1]/'public'/'config.js').write_text(content,encoding='utf-8')


if __name__=='__main__':
    try:
        configure(input('Supabase Project URL: ').strip(),input('Publishable key (sb_publishable_...): ').strip())
        print('Публичные настройки сохранены. Секретный ключ не нужен.')
    except ValueError as error:
        print(error)
        sys.exit(1)
