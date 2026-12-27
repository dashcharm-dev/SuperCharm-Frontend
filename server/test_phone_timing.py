import unittest
from pathlib import Path
import tempfile

from render import apply_phone_edits, phones
from voicebanks import phone_dictionary


class PhoneTimingTests(unittest.TestCase):
    def test_dictionary_symbols_are_not_legacy_ipa(self):
        vocab = dict.fromkeys(['y', 'ao', 'en/h', 'en/el', 'ja/k', 'ja/a'], 1)
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            (folder / 'dsdict.txt').write_text('yao\ty ao\nhello\ten/h en/el\ninvalid\tmissing\n')
            (folder / 'dsdict.yaml').write_text('entries:\n- grapheme: ka\n  phonemes: [ja/k, ja/a]\n')
            entries, _ = phone_dictionary(folder, {'vocab': vocab})
            self.assertEqual(phones('要', vocab, entries), ['y', 'ao'])
            self.assertEqual(phones('HELLO', vocab, entries, 'english'), ['en/h', 'en/el'])
            self.assertEqual(phones('か', vocab, entries, 'japanese', 'ka'), ['ja/k', 'ja/a'])
            for text in ['invalid', '要']:
                with self.assertRaises(ValueError):
                    phones(text, vocab, entries, 'japanese')

    def test_timing_override_and_invalid_or_stale_edits(self):
        words = [(['SP'], 8, 60), (['y', 'ao'], 29, 60), (['SP'], 8, 60)]
        original = [8, 9, 20, 8]
        for seq, frames in [(['y', 'ao'], [14, 15]), (['y', 'ao'], [0, 29]),
                            (['y', 'ao'], [14, 16]), (['x', 'ao'], [8, 21])]:
            cfg = {'_phone_results': {}, '_phone_edits': {'n4': dict(phones=seq, frames=frames)}}
            actual = apply_phone_edits(words, original, {1: 'n4'}, cfg, .011, 'model')
            self.assertEqual(actual, [8, 14, 15, 8] if frames == [14, 15] else original)
            self.assertEqual(cfg['_phone_results']['n4']['predicted'], [9, 20])
            self.assertEqual(list(cfg['_phone_results']), ['n4'])
