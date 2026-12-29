import unittest
from match import *
from server import audit
class Review(unittest.TestCase):
    def test_identity(self):
        im=np.random.default_rng(21).integers(0,256,(160,90,3),dtype=np.uint8)
        np.testing.assert_array_equal(correct(im,[0,0,0],np.repeat(np.arange(256,dtype=np.uint8)[:,None],3,axis=1)),im)
        np.testing.assert_array_equal(metrics(im,im),[0,0])
    def test_existing_revision(self):
        if not (out/'report.json').exists():self.skipTest('No render yet')
        r=json.loads((out/'report.json').read_text())
        p=np.array(r['crop'])
        self.assertEqual(p.shape,(N,3))
        self.assertTrue((p>=0).all() and (p[:,:2]<=p[:,2:]).all())
        self.assertLessEqual(p[:,2].max(),rules['maxCrop'])
        self.assertLess(np.max(abs(np.diff(p,axis=0))),.004)
        self.assertGreater(r['gain'],rules['minimumGain'])
        self.assertLess(r['mean'][2],r['mean'][0])
        self.assertLess(r['mean'][3],r['mean'][1])
        self.assertLess(r['motion95'][1],1.2*r['motion95'][0])
        self.assertEqual(r['validationFrames'],1020)
    def test_paths(self):
        if not (out/'probes.json').exists():self.skipTest('Run Link-Unreal -Audit')
        stats=audit()
        self.assertEqual(stats['last'],1224)
        self.assertEqual(stats['probes'],83)
        self.assertFalse(any(k in ['Animation time drift','Missing crowd group'] for _,k in stats['events']))
if __name__=='__main__':unittest.main()
