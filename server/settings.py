"""Read and update local DiffSinger options stored in config.yaml."""
import json
import os
import sys
from pathlib import Path

import yaml

TYPES = {
    'provider': str,
    'device_id': int,
    'threads': int,
    'use_duration': bool,
    'use_pitch': bool,
    'use_variance': bool,
    'stabilize_vowels': bool,
    'limit_onsets': bool,
    'pitch_strength': float,
    'steps': int,
    'pitch_steps': int,
    'variance_steps': int,
    'depth': float,
    'group_span_seconds': float,
    'group_gap_seconds': float,
}
ROLES = ('acoustic', 'pitch', 'variance', 'duration', 'vocoder')
ROLE_CHOICES = ('auto', 'gpu', 'cpu', 'cuda', 'directml')


def coerce(key, value):
    kind = TYPES[key]
    if kind is bool:
        return bool(value)
    if kind is int:
        return int(value)
    if kind is float:
        return float(value)
    return str(value)


def clamp(onnx):
    if 'steps' in onnx:
        onnx['steps'] = max(1, min(100, int(onnx['steps'])))
    for key in ('pitch_steps', 'variance_steps'):
        if key in onnx:
            onnx[key] = max(0, min(100, int(onnx[key])))
    for key in ('depth', 'pitch_strength'):
        if key in onnx:
            onnx[key] = max(0.0, min(1.0, float(onnx[key])))
    if 'device_id' in onnx:
        onnx['device_id'] = max(0, int(onnx['device_id']))
    if 'threads' in onnx:
        onnx['threads'] = max(1, min(os.cpu_count() or 1, int(onnx['threads'])))
    if 'group_span_seconds' in onnx:
        onnx['group_span_seconds'] = max(1.0, min(60.0, float(onnx['group_span_seconds'])))
    if 'group_gap_seconds' in onnx:
        onnx['group_gap_seconds'] = max(0.05, min(30.0, float(onnx['group_gap_seconds'])))
    if isinstance(onnx.get('roles'), dict):
        onnx['roles'] = {
            role: str(choice).strip().lower()
            for role, choice in onnx['roles'].items()
            if role in ROLES and str(choice).strip().lower() in ROLE_CHOICES
        }
    return onnx


def main():
    path = Path(sys.argv[1])
    command = sys.argv[2] if len(sys.argv) > 2 else 'get'
    cfg = yaml.safe_load(path.read_text('utf-8-sig')) or {} if path.is_file() else {}
    if not isinstance(cfg, dict):
        cfg = {}
    onnx = cfg.get('onnx')
    if not isinstance(onnx, dict):
        onnx = {}
    if command == 'set':
        updates = json.load(sys.stdin)
        if not isinstance(updates, dict):
            raise ValueError('updates must be an object')
        for key, value in updates.items():
            if key in TYPES:
                onnx[key] = coerce(key, value)
            elif key == 'roles' and isinstance(value, dict):
                roles = onnx.get('roles') if isinstance(onnx.get('roles'), dict) else {}
                roles = dict(roles)
                for role, choice in value.items():
                    token = str(choice or 'auto').strip().lower()
                    if role in ROLES and token in ROLE_CHOICES:
                        roles[role] = token
                onnx['roles'] = roles
        onnx = clamp(onnx)
        cfg['onnx'] = onnx
        path.write_text(yaml.safe_dump(cfg, allow_unicode=True, sort_keys=False), encoding='utf-8')
    print(json.dumps(onnx))


if __name__ == '__main__':
    main()
