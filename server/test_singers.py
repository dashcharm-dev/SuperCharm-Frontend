"""Offline tests using generated fixtures, with optional user-installed model checks."""
import io
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import numpy as np
import soundfile as sf
import tensor_cache
from render import (allocate, expression, fixed_stride, legacy_stride, limit_onset, phones, render,
                    select_sample, stabilize_vowels, tune_pitch)
from voicebanks import scan, load


class SingerTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)
        self.config = self.base / 'config.yaml'
        self.config.write_text('singers: [Singers, Singers]\n')
        self.bank = self.base / 'Singers' / 'one'
        self.bank.mkdir(parents=True)

    def test_legacy_diffusion_steps(self):
        for depth, steps, stride in [(300, 12, 25), (300, 8, 37), (0, 12, 1), (5, 20, 1)]:
            self.assertEqual(legacy_stride(depth, steps), stride)
        for steps in range(1, 101):
            stride = fixed_stride(steps)
            self.assertEqual(1000 % stride, 0)
            self.assertLessEqual(1000 // stride, steps)

    def test_auxiliary_step_override(self):
        f0 = np.full((1, 30), 220, np.float32)
        with patch('render.predict', side_effect=[(f0 * 0 + 57,), {'energy': f0 * 0 - 20, 'breathiness': f0 * 0 - 35}]) as predict:
            expression({'pitch': True, 'variance': True}, [(['ai'], 30, 57)],
                       [30], .01, f0, {'steps': 17, 'pitch_steps': 8, 'variance_steps': 0})
        self.assertEqual([call.args[-1] for call in predict.call_args_list], [8, 17])

    def test_classic(self):
        root = self.bank
        (root / 'character.txt').write_bytes('名前：テスト'.encode('cp932'))
        (root / 'prefix.map').write_text('C4\t\t_C4\n')
        (root / 'oto.ini').write_text('a.wav=a_C4,5,20,-300,20,5\nmissing.wav=a,,,,,\n')
        sf.write(root / 'a.wav', np.sin(np.arange(16000) * 220 * np.pi / 8000), 16000)
        banks = list(scan(self.config))
        self.assertEqual(len(banks), 1)
        meta, data = load(root, self.base)
        self.assertEqual(meta['name'], 'テスト')
        self.assertEqual(meta['invalid'], 1)
        self.assertEqual(select_sample(data, '啊', 60)[1], [5, 20, -300, 20, 5])
        result = render(root, self.base, dict(total_seconds=.5, notes=[
            dict(lyric='啊', start_seconds=.1, end_seconds=.45, midi=60)]))
        wave, rate = sf.read(io.BytesIO(result))
        self.assertEqual((len(wave), rate), (8000, 16000))
        self.assertGreater(np.std(wave), .01)
        self.assertFalse(wave[7300:].any())

    def test_mixed_encoding(self):
        (self.bank / 'character.yaml').write_text('text_file_encoding: utf-8')
        (self.bank / 'oto.ini').write_bytes('的.wav=de,0,12,0,5,1'.encode('gbk'))
        (self.bank / '的.wav').touch()
        summary, data = load(self.bank, self.base)
        self.assertEqual(summary['invalid'], 0)
        self.assertEqual(data['aliases']['de'][1][1], 12)

    def test_pitch_drift_and_rests(self):
        words = [(['n', 'i'], 8, 60), (['SP'], 2, 64)]
        score = np.array([[60] * 4 + [64] * 6], np.float32)
        curve = score + np.array([[4, 4, 4, 4, -8, -9, -7, -8, 0, 0]], np.float32)
        corrected = tune_pitch(score, curve, words, .65)
        np.testing.assert_allclose(corrected[0, :4], 60)
        self.assertLess(np.max(np.abs(corrected - score)), 1)
        self.assertGreater(np.std(corrected[0, 4:8]), 0)
        f0 = np.array([[261.] * 8 + [0., 0.]], np.float32)
        unchanged, curves = expression({'pitch': True, 'variance': True}, words,
            [3, 5, 2], .01, f0, {'pitch_strength': 0, 'use_variance': False})
        np.testing.assert_array_equal(unchanged, f0)
        self.assertTrue((curves['energy'] == -12).all() and (curves['breathiness'] == -35).all())

    def test_predicted_initial_preserves_syllable(self):
        types = {'X': 'fricative', '7': 'vowel'}
        self.assertEqual(limit_onset(['X', '7'], [42, 17], 512 / 44100, types), [14, 45])
        self.assertEqual(limit_onset(['X', '7'], [5, 15], .01, types), [5, 15])
        self.assertEqual(limit_onset(['g', 'ong'], [42, 17], .01, types), [42, 17])
        self.assertEqual(limit_onset(['X', '7'], [42, 17], .01, None), [42, 17])

    def test_weak_final_only(self):
        words = [(['SP'], 3, 60), (['g', 'ong'], 16, 60), (['ai'], 9, 60)]
        energy = np.full((1, 28), -65., np.float32)
        energy[:, 19:] = -18
        voice = np.ones_like(energy, dtype=bool)
        voice[:, 12] = False
        breath = np.full_like(energy, -28)
        e, b = stabilize_vowels(words, [3, 4, 12, 9], .01, voice, energy, breath, {'ong': 'vowel', 'ai': 'vowel'})
        unchanged = np.r_[0:7, 12, 19:28]
        np.testing.assert_array_equal(e[:, unchanged], energy[:, unchanged])
        np.testing.assert_array_equal(b[:, unchanged], breath[:, unchanged])
        self.assertEqual((e[0, 13], b[0, 13]), (-24, -48))
        self.assertTrue(-65 < e[0, 7] < -24)

    def test_duration_boundaries(self):
        words = [(['SP'], 8, 60), (['sh', 'ir'], 36, 60), (['g', 'ong'], 36, 60)]
        frames = allocate(words, None, 512 / 44100)
        self.assertEqual(sum(frames), 80)
        self.assertGreater(frames[1], frames[3])

    def test_phrase_cache_skips_model_loading_and_invalidates(self):
        from render import diffuse
        model = self.bank / 'model.onnx'
        model.touch()
        bank = dict(model=model, vocoder=model, cfg={}, vocab={'SP': 0, 'a': 1},
                    settings={'sample_rate': 16000, 'hop_size': 160})
        notes = [(0., .099, 60., 'a')]
        pitches = [(0., .099, 60.)]
        words = [(['SP'], 8, 60.), (['a'], 10, 60.), (['SP'], 8, 60.)]
        f0 = np.zeros((1, 26), np.float32)
        f0[:, 8:18] = 440 * 2 ** (-9 / 12)
        clip = np.linspace(-.5, .5, 1584, dtype=np.float32)
        with patch.object(tensor_cache, 'CACHE_DIR', self.base), patch('render.models') as models:
            key = tensor_cache.phrase_key(bank, {}, words, f0, None, len(clip))
            tensor_cache.save_phrase(key, clip)
            audio = diffuse(bank, notes, pitches, 1584, config={})
            np.testing.assert_array_equal(audio, clip)
            models.assert_not_called()
            for cfg in ({'pitch_steps': 8}, {'steps': 4}, {'limit_onsets': True}):
                self.assertNotEqual(key, tensor_cache.phrase_key(bank, cfg, words, f0, None, len(clip)))
            self.assertNotEqual(key, tensor_cache.phrase_key(bank, {}, words, f0, f0 + 1, len(clip)))
            model.write_bytes(b'changed')
            self.assertNotEqual(key, tensor_cache.phrase_key(bank, {}, words, f0, None, len(clip)))
            (self.base / (key + '.npz')).write_bytes(b'invalid')
            self.assertIsNone(tensor_cache.load_phrase(key, len(clip)))

    def test_native_vocoder_rate(self):
        for rate in (44100, 48000):
            bank = dict(model='acoustic', vocoder='vocoder', pitch=None, variance=None, cfg={}, vocab={'SP': 0, 'a': 1},
                        settings={'sample_rate': rate, 'hop_size': rate // 100})
            tone = np.sin(2 * np.pi * 12000 * np.arange(rate) / rate)
            with self.subTest(rate=rate), patch('render.cached_bank', return_value=({'kind': 'diffsinger'}, bank)), \
                    patch('render.models') as models, patch('render.phrase_key', return_value=None), \
                    patch('render.run_cached', side_effect=[[None], [tone]]):
                models.return_value = (models, models)
                models.get_inputs.return_value = []
                result = render(self.bank, self.base, dict(total_seconds=.5, notes=[
                    dict(lyric='a', start_seconds=.1, end_seconds=.4, midi=60)]))
                wave, actual = sf.read(io.BytesIO(result))
                self.assertEqual((len(wave), actual), (rate // 2, rate))
                self.assertFalse(wave[:rate // 10].any())
                self.assertFalse(wave[4 * rate // 10:].any())
                self.assertEqual(np.argmax(abs(np.fft.rfft(wave))) * 2, 12000)

    def test_diffusion_metadata(self):
        root = self.bank
        (root / 'character.yaml').write_text('name: Test\n')
        (root / 'dsconfig.yaml').write_text('phonemes: phones.txt\nacoustic: acoustic.onnx\n')
        (root / 'phones.txt').write_text('\n\nSP\nn\ni\n')
        (root / 'acoustic.onnx').touch()
        voc = root / 'dsvocoder'
        voc.mkdir()
        (voc / 'vocoder.yaml').write_text('model: vocoder.onnx\n')
        (voc / 'vocoder.onnx').touch()
        (root / 'dspitch').mkdir()
        (root / 'dspitch' / 'dsconfig.yaml').touch()
        self.assertEqual(len(list(scan(self.config))), 1)
        meta, data = load(root, self.base)
        self.assertEqual(meta['kind'], 'diffsinger')
        self.assertEqual(data['vocab']['SP'], 2)
        self.assertEqual(phones('你', data['vocab']), ['n', 'i'])
        with self.assertRaises(ValueError):
            phones('好', data['vocab'])

    @unittest.skipUnless(os.getenv('SINGER_TEST_CONFIG'), 'requires local banks')
    def test_installed(self):
        banks = list(scan(Path(os.environ['SINGER_TEST_CONFIG'])))
        self.assertTrue(banks)
        for bank in banks:
            with self.subTest(name=bank['summary']['name']):
                root, deps = Path(bank['root']), Path(bank['deps'])
                _, data = load(root, deps)
                aliases = data.get('aliases', {})
                lyric = next((k for k in ('a', 'あ', 'ai') if k in aliases),
                             next(iter(aliases), 'a'))
                result = render(root, deps, dict(total_seconds=.6, notes=[
                    dict(lyric=lyric, start_seconds=.05, end_seconds=.54, midi=60)]))
                wave, rate = sf.read(io.BytesIO(result))
                self.assertEqual(len(wave), int(np.ceil(.6 * rate)))
                if 'settings' in data:
                    self.assertEqual(rate, int(data['settings']['sample_rate']))
                self.assertGreater(np.std(wave), .001)


if __name__ == '__main__':
    unittest.main()
