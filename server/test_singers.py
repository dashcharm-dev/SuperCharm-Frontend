"""Offline tests using generated fixtures, with optional user-installed model checks."""
import io
import os
from pathlib import Path
import tempfile
import unittest

import numpy as np
import soundfile as sf
from render import allocate, expression, phones, tune_pitch, render, select_sample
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
        unchanged, energy, breath = expression({'pitch': True, 'variance': True}, words,
            [3, 5, 2], .01, f0, {'pitch_strength': 0, 'use_variance': False})
        np.testing.assert_array_equal(unchanged, f0)
        self.assertTrue((energy == -12).all() and (breath == -35).all())

    def test_duration_boundaries(self):
        words = [(['SP'], 8, 60), (['sh', 'ir'], 36, 60), (['g', 'ong'], 36, 60)]
        frames = allocate(words, None, 512 / 44100)
        self.assertEqual(sum(frames), 80)
        self.assertGreater(frames[1], frames[3])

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
                self.assertEqual((len(wave), rate), (9600, 16000))
                self.assertGreater(np.std(wave), .001)


if __name__ == '__main__':
    unittest.main()
