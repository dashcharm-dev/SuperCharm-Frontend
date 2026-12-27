"""Local-only voicebank index. Paths originate from trusted configuration, never HTTP."""
from pathlib import Path
import json
import re
import sys
import yaml
from ds_variance import capabilities


def read_yaml(file):
    return (yaml.safe_load(file.read_text('utf-8-sig')) or {}) if file.is_file() else {}


def inside(root, name):
    file = (root / name).resolve()
    if not file.is_relative_to(root.resolve()):
        raise ValueError('File outside bank')
    return file


def decoded(file, encoding, samples=None):
    data = file.read_bytes()
    charset = re.search(rb'(?m)^#Charset:\s*([-\w]+)', data[:1024])
    if charset:
        encoding = charset[1].decode()
    if data.startswith(b'\xef\xbb\xbf'):
        encoding = 'utf-8-sig'
    for raw in data.splitlines():
        line = raw.decode(encoding, errors='replace')
        if samples and '=' in line and line.split('=', 1)[0].strip().casefold() not in samples:
            # Mixed encodings occur even within one oto.ini. Require a real match.
            for codec in ('utf-8-sig', 'gb18030', 'cp932'):
                try:
                    candidate = raw.decode(codec)
                except UnicodeError:
                    continue
                if candidate.split('=', 1)[0].strip().casefold() in samples:
                    line = candidate
                    break
        yield line


def classic(root, cfg, encoding):
    aliases, maps = {}, {}
    invalid = 0
    for file in [root / 'prefix.map', *sorted((root / 'prefix').glob('*.map'))]:
        if file.exists():
            for line in decoded(file, encoding):
                parts = line.split('\t')
                if len(parts) == 3:
                    maps.setdefault(parts[0], []).append(parts[1:])
    for oto in sorted(root.rglob('oto.ini')):
        folder = oto.parent
        samples = {p.name.casefold(): p for p in folder.iterdir()
                   if p.name.lower().endswith('.wav') and p.is_file()}
        known = {}
        for line in decoded(oto, encoding, samples):
            if '=' not in line or line.startswith('#'):
                continue
            name, fields = line.split('=', 1)
            path = samples.get(name.strip().casefold())
            if not path:
                invalid += 1
                continue
            alias, *values = fields.split(',')
            try:
                times = [float(v.strip() or 0) for v in (values + [''] * 5)[:5]]
            except ValueError:
                invalid += 1
                continue
            aliases.setdefault(alias.strip() or path.stem, (path, times))
            known.setdefault(path, times)
        for path in samples.values():
            if path not in known or cfg.get('use_filename_as_alias'):
                aliases.setdefault(path.stem, (path, known.get(path, [0] * 5)))
    if not aliases:
        raise ValueError('No usable oto.ini entries')
    return dict(aliases=aliases, maps=maps, invalid=invalid, subbanks=cfg.get('subbanks') or [])


def predictor_pair(root, kind):
    # Some distributions rename dsdur. Prefer a complete dedicated pair.
    for folder in [root / ('ds' + kind), root, *sorted(root.iterdir())]:
        try:
            cfg = read_yaml(folder / 'dsconfig.yaml')
            if not cfg.get(kind) or not cfg.get('linguistic'):
                continue
            encoder, predictor, table = (inside(folder, cfg[k]) for k in ('linguistic', kind, 'phonemes'))
            if encoder == predictor or not encoder.is_file() or not predictor.is_file():
                continue
            vocab = {p.strip(): i for i, p in enumerate(table.read_text('utf-8-sig').splitlines()) if p.strip()}
            return encoder, predictor, vocab, cfg.get('hop_size', 512) / cfg.get('sample_rate', 44100)
        except (ValueError, KeyError, OSError, yaml.YAMLError, ZeroDivisionError):
            continue
    return None


ONSET_TYPES = frozenset(('fricative', 'stop', 'affricate', 'consonant'))


def phone_dictionary(root, bank):
    folders = [root] + [bank[k][0].parent for k in ('duration', 'pitch', 'variance') if bank.get(k)]
    entries, types = {}, {}
    vocab = bank['vocab']

    def add(key, seq):
        if isinstance(key, str) and key.strip() and isinstance(seq, list) and seq:
            if all(isinstance(symbol, str) and symbol in vocab for symbol in seq):
                entries.setdefault(key.strip(), seq)

    for folder in dict.fromkeys(folders):
        for name in ('dsdict.yaml', 'dsdict.yml', 'dsdict.txt'):
            try:
                file = inside(root, folder / name)
                if not file.is_file():
                    continue
                if file.suffix == '.txt':
                    for line in file.read_text('utf-8-sig').splitlines():
                        fields = line.split()
                        if len(fields) > 1:
                            add(fields[0], fields[1:])
                    continue
                data = read_yaml(file)
                if not isinstance(data, dict):
                    continue
                for item in data.get('entries') or []:
                    if isinstance(item, dict):
                        add(item.get('grapheme'), item.get('phonemes'))
                for item in data.get('symbols') or []:
                    if (isinstance(item, dict) and isinstance(item.get('symbol'), str)
                            and isinstance(item.get('type'), str) and item['symbol'] in vocab):
                        types.setdefault(item['symbol'], item['type'])
            except (ValueError, TypeError, OSError, yaml.YAMLError):
                continue
        if entries and types:
            break
    return entries, types


def diffusion(root, dependencies):
    cfg = read_yaml(root / 'dsconfig.yaml')
    model = inside(root, cfg['acoustic'])
    phones = inside(root, cfg['phonemes']).read_text('utf-8-sig').splitlines()
    vocab = {p.strip(): i for i, p in enumerate(phones) if p.strip()}
    voc = root / 'dsvocoder'
    if not (voc / 'vocoder.yaml').is_file():
        voc = inside(dependencies, cfg.get('vocoder') or 'nsf_hifigan')
    settings = read_yaml(voc / 'vocoder.yaml')
    if not settings:
        raise ValueError('Missing vocoder.yaml')
    vocoder = inside(voc, settings['model'])
    for path in (model, vocoder):
        if not path.is_file():
            raise ValueError('Missing model ' + path.name)
    return dict(duration=predictor_pair(root, 'dur'), pitch=predictor_pair(root, 'pitch'),
                variance=predictor_pair(root, 'variance'), model=model, vocab=vocab,
                vocoder=vocoder, settings=settings, cfg=cfg)


def load(root, dependencies):
    cfg = read_yaml(root / 'character.yaml')
    encoding = (cfg.get('text_file_encoding') or 'shift_jis').lower()
    codec = {'shift_jis': 'cp932', 'gb2312': 'gb18030'}.get(encoding, encoding)
    meta = {}
    if (root / 'character.txt').is_file():
        for line in decoded(root / 'character.txt', codec):
            pair = re.split('[=:：]', line, 1)
            if len(pair) == 2:
                meta[pair[0].strip().lower()] = pair[1].strip()
    if not cfg.get('singer_type') and (root / 'enuconfig.yaml').exists():
        raise ValueError('Unsupported ENUNU bank')
    kind = (cfg.get('singer_type') or ('diffsinger' if (root / 'dsconfig.yaml').exists()
                                       else 'classic')).lower()
    summary = dict(name=cfg.get('name') or meta.get('name') or meta.get('名前') or root.name,
                   folder=root.name, author=cfg.get('author') or meta.get('author', ''),
                   kind=kind, encoding=encoding)
    portrait = None
    for candidate in (cfg.get('portrait'), meta.get('image')):
        if not candidate:
            continue
        try:
            file = inside(root, str(candidate))
        except ValueError:
            continue
        if file.is_file():
            portrait = file.name
            break
    summary['portrait'] = portrait
    summary['portrait_opacity'] = cfg.get('portrait_opacity')
    if kind == 'classic':
        data = classic(root, cfg, codec)
        summary.update(count=len(data['aliases']), invalid=data['invalid'])
    elif kind == 'diffsinger':
        data = diffusion(root, dependencies)
        data['dictionary'], data['phone_types'] = phone_dictionary(root, data)
        types = data['phone_types']
        summary['has_vowels'] = 'vowel' in types.values()
        summary['has_onsets'] = summary['has_vowels'] and any(
            kind in ONSET_TYPES for kind in types.values())
        channels = capabilities(data['model'], data['variance'])
        summary['variance_channels'] = channels
        if channels == []:
            data['variance'] = None
        summary.update({key: data[key][1].name if data[key] else None
                        for key in ('duration', 'pitch', 'variance')})
        summary.update(count=len(data['vocab']), acoustic=data['model'].name,
                       vocoder=data['vocoder'].name)
    else:
        raise ValueError('Unsupported singer type')
    return summary, data


def scan(config):
    cfg = read_yaml(config)
    roots = cfg.get('singers') or []
    seen = set()
    for entry in ([roots] if isinstance(roots, str) else roots):
        base = (config.parent / entry).resolve()
        if not base.is_dir():
            print('Missing singer directory', base, file=sys.stderr)
            continue
        deps = (config.parent / cfg['vocoder_root']).resolve() if cfg.get('vocoder_root') else base.parent / 'Dependencies'
        for root in sorted({p.parent for pattern in ('character.txt', 'character.yaml')
                            for p in base.rglob(pattern)}):
            if root in seen:
                continue
            seen.add(root)
            try:
                summary, _ = load(root, deps)
                yield dict(summary=summary, root=str(root), deps=str(deps))
            except Exception as exc:
                print(root.name, exc, file=sys.stderr)


if __name__ == '__main__':
    print(json.dumps(list(scan(Path(sys.argv[1])))))
