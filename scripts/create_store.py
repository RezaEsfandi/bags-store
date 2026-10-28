"""Create an independent store from committed source, without copying private data."""
import argparse
import io
import json
from pathlib import Path, PurePosixPath
import re
import secrets
import stat
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PRESETS = ('generic', 'bags', 'kids')


def git(source, *args):
    return subprocess.check_output(['git', '-C', str(source), *args], stderr=subprocess.DEVNULL)


def is_private(path):
    parts = PurePosixPath(path).parts
    if any(part in {'.git', '.local', '.next', 'node_modules', 'media', 'staticfiles', '__pycache__',
                    'venv', 'dist', 'build', 'test-results', 'playwright-report', 'logs'} or part.startswith('.venv') for part in parts):
        return True
    name = parts[-1]
    return ((name.startswith('.env') and not name.endswith('.example')) or
            name.endswith(('.sqlite3', '.sqlite3-journal', '.db', '.dump', '.log', '.pyc', '.pem', '.key')))


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def fresh_env(example, destination, replacements):
    lines = []
    remaining = dict(replacements)
    for line in example.read_text(encoding='utf-8').splitlines():
        key = line.partition('=')[0]
        lines.append(key + '=' + remaining.pop(key) if key in remaining else line)
    lines.extend(key + '=' + value for key, value in remaining.items())
    destination.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    destination.chmod(0o600)


def create_project(source, target, preset='generic', name=None, port_offset=None):
    source, target = Path(source).resolve(), Path(target).resolve()
    if target.exists():
        raise FileExistsError('Destination already exists; choose a new directory.')
    if preset not in PRESETS:
        raise ValueError('Unknown preset; use generic, bags or kids.')
    if not re.fullmatch(r'[a-z][a-z0-9-]{1,59}', target.name):
        raise ValueError('Project directory name must use lowercase letters, numbers and hyphens.')
    if source == target or source in target.parents:
        raise ValueError('Choose a project directory outside the source repository.')
    if name is not None and (not name.strip() or len(name) > 100 or any(ord(c) < 32 for c in name)):
        raise ValueError('Store name must be plain text, up to 100 characters.')
    offset = (200 if preset == 'bags' else 100) if port_offset is None else port_offset
    if not isinstance(offset, int) or offset < 0 or max(8000 + offset, 3002 + offset) > 65535:
        raise ValueError('Choose a nonnegative port offset that keeps ports below 65536.')
    ports = {'backend': 8000 + offset, 'storefront': 3000 + offset, 'admin': 3002 + offset}
    if git(source, 'status', '--porcelain', '--untracked-files=normal').strip():
        raise ValueError('Source has changes; commit reviewed source before creating a store.')
    revision = git(source, 'rev-parse', 'HEAD').decode().strip()
    filenames = git(source, 'ls-files', '-z').decode('utf-8').split('\x00')
    if any(is_private(path) for path in filenames if path):
        raise ValueError('Source contains a tracked private/generated file; remove it from Git before exporting.')
    preset_data = json.loads(git(source, 'show', f'HEAD:store-presets/{preset}.json').decode('utf-8'))
    content = preset_data['content']
    store_name = name.strip() if name else preset_data['name']
    content['brand']['name'] = store_name
    content['seo']['title'] = store_name
    # Resolve identity and validate the archive before creating anything.
    author_name = git(source, 'config', 'user.name').decode().strip()
    author_email = git(source, 'config', 'user.email').decode().strip()
    archive = zipfile.ZipFile(io.BytesIO(git(source, 'archive', '--format=zip', revision)))
    for item in archive.infolist():
        path = PurePosixPath(item.filename)
        if path.is_absolute() or '..' in path.parts or '\\' in item.filename or stat.S_ISLNK(item.external_attr >> 16):
            raise ValueError('Source archive contains an unsafe path or symlink.')
    target.mkdir(parents=True, exist_ok=False)
    archive.extractall(target)
    archive.close()
    profile = {'id': target.name, 'preset': preset, 'name': store_name, 'ports': ports}
    write_json(target / 'store-preset.json', profile)
    write_json(target / 'starter-origin.json', {'source_project': source.name, 'source_revision': revision, 'preset': preset})
    for relative in ('backend/accounts/storefront_defaults.json', 'frontend/src/content/storefront-defaults.json'):
        write_json(target / relative, content)
    fresh_env(target/'backend/.env.example', target/'backend/.env', {
        'SECRET_KEY': secrets.token_urlsafe(64), 'DEBUG': 'True', 'DB_ENGINE': 'sqlite',
        'DB_PASSWORD': secrets.token_urlsafe(32), 'SMS_PROVIDER': 'console', 'PAYMENT_PROVIDER': 'demo',
        'KAVENEGAR_API_KEY': '', 'GHASEDAK_API_KEY': '', 'SMS_API_KEY': '', 'ZARINPAL_MERCHANT_ID': '',
        'CORS_ALLOWED_ORIGINS': f'http://127.0.0.1:{ports["storefront"]},http://127.0.0.1:{ports["admin"]}',
    })
    fresh_env(target/'frontend/.env.local.example', target/'frontend/.env.local', {
        'NEXT_PUBLIC_API_URL': f'http://127.0.0.1:{ports["backend"]}/api/v1',
        'NEXT_PUBLIC_SITE_URL': f'http://127.0.0.1:{ports["storefront"]}',
    })
    fresh_env(target/'admin-dashboard/.env.example', target/'admin-dashboard/.env', {
        'VITE_API_URL': f'http://127.0.0.1:{ports["backend"]}/api/v1',
        'VITE_STOREFRONT_URL': f'http://127.0.0.1:{ports["storefront"]}',
    })
    for args in (['init', '-q', '-b', 'main'], ['add', '.'],
                 ['-c', 'commit.gpgsign=false', '-c', f'user.name={author_name}', '-c', f'user.email={author_email}',
                  'commit', '-qm', f'Initialize {preset} store from commerce foundation']):
        subprocess.run(['git', '-C', str(target), *args], check=True, stdout=subprocess.DEVNULL)
    print(f'Created independent {preset} project: {target}')
    print('Private local configuration generated; no source environments, data or Git remotes copied.')
    return profile


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--target', type=Path, required=True)
    parser.add_argument('--preset', choices=PRESETS, default='generic')
    parser.add_argument('--name')
    parser.add_argument('--port-offset', type=int)
    args = parser.parse_args()
    try:
        create_project(ROOT, args.target, args.preset, args.name, args.port_offset)
    except (ValueError, OSError, KeyError, subprocess.CalledProcessError, zipfile.BadZipFile) as exc:
        print(f'Project creation stopped: {exc if not isinstance(exc, subprocess.CalledProcessError) else "Git operation failed; check source and Git identity."}')
        raise SystemExit(1)


if __name__ == '__main__':
    main()
