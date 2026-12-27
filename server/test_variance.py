"""Channel negotiation tests. Optional ONNX fixtures run on CPU only."""
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import numpy as np
import render
import tensor_cache
from ds_variance import DEFAULTS, capabilities, io_names

try:
    import onnx
    from onnx import TensorProto as T, helper as h
    import onnxruntime as ort
except ImportError:
    onnx = None


class VarianceTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.f0 = np.full((1, 12), 220, np.float32)
        self.words = [(['X'], 12, 57)]
        self.bank = dict(pitch=None, variance=True, phone_types={'X': 'vowel'})

    def curves(self, required, **cfg):
        return render.expression(self.bank, self.words, [12], .01, self.f0, cfg,
                                 required=required)[1]

    def test_no_consumer_skips_prediction(self):
        with patch('render.predict_retry') as predict:
            self.assertEqual(self.curves([]), {})
            prediction = self.curves(['energy'], use_variance=False)
            self.assertEqual(set(prediction), {'energy'})
            np.testing.assert_array_equal(prediction['energy'], DEFAULTS['energy'])
            predict.assert_not_called()

    def test_bad_channel_does_not_discard_other_channel(self):
        good = self.f0 * 0 - 30
        with patch('render.predict_retry', return_value={'energy': self.f0 * np.nan, 'breathiness': good}):
            result = self.curves(['energy', 'breathiness'], stabilize_vowels=True)
            np.testing.assert_array_equal(result['energy'], DEFAULTS['energy'])
            np.testing.assert_array_equal(result['breathiness'], good)

    def test_unreadable_metadata(self):
        model = self.root / 'bad.onnx'
        model.write_bytes(b'\x3a\xff')
        self.assertIsNone(io_names(model))
        self.assertIsNone(capabilities(model, (None, model)))
        self.assertEqual(capabilities(model, None), [])

    @unittest.skipUnless(onnx, 'optional ONNX fixture builder not installed')
    def test_runtime_channels(self):
        def value(name, dtype=T.FLOAT, dims=(1, 12)):
            return h.make_tensor_value_info(name, dtype, dims)

        def write(file, inputs, outputs, nodes):
            graph = h.make_graph(nodes, 'channels', inputs, outputs)
            model = h.make_model(graph, opset_imports=[h.make_opsetid('', 13)], ir_version=9)
            onnx.save(model, file)
            return file

        options = ort.SessionOptions()
        options.intra_op_num_threads = 1

        def session(path):
            return ort.InferenceSession(str(path), options, providers=['CPUExecutionProvider'])

        enc = write(self.root / 'enc.onnx',
                    [value(k, T.INT64, [1, 1]) for k in ('tokens', 'word_div', 'word_dur')],
                    [value('encoder_out', T.INT64, [1, 1])],
                    [h.make_node('Identity', ['tokens'], ['encoder_out'])])
        encoder = session(enc)
        for i, (offered, required) in enumerate([
            (['energy'], ['energy']), (['breathiness'], ['breathiness']),
            (['energy'], ['energy', 'breathiness']), (['energy'], ['breathiness']),
            (list(DEFAULTS), ['energy']), (list(DEFAULTS), list(DEFAULTS)),
            (['energy', 'breathiness'], []),
        ]):
            with self.subTest(offered=offered, required=required):
                acoustic = write(self.root / 'acoustic.onnx', [value('f0'), *map(value, required)],
                                 [value('mel')], [h.make_node('Identity', ['f0'], ['mel'])])
                pred = write(self.root / f'pred{i}.onnx',
                             [value('pitch'), value('retake', T.BOOL, (1, 12, len(offered))),
                              *map(value, offered)],
                             [value(k + '_pred') for k in offered],
                             [h.make_node('Neg', [k], [k + '_pred']) for k in offered])
                self.bank['variance'] = (enc, pred, {'X': 1}, .01)
                common = set(required) & set(offered)
                self.assertEqual(set(capabilities(acoustic, self.bank['variance'])), common)
                if not common:
                    self.bank['variance'] = None
                with patch.object(tensor_cache, 'CACHE_DIR', self.root), patch(
                        'render.auxiliary_models', return_value=(encoder, session(pred))) as models:
                    curves = self.curves(required)
                    self.assertEqual(models.call_count, int(bool(common)))
                    self.assertEqual(set(curves), set(required))
                    for name in required:
                        expected = -DEFAULTS[name] if name in common else DEFAULTS[name]
                        np.testing.assert_array_equal(curves[name], expected)
                    session(acoustic).run(None, dict(f0=self.f0, **curves))
