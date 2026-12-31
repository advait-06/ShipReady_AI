import unittest
from scoring import score


class Scores(unittest.TestCase):
    def test_weights(self):
        rows = [
            dict(id=i, category=1, status=s, weight=w, essential=True)
            for i, (s, w) in enumerate([("pass", 9), ("fail", 3), ("blocked", 8)])
        ]
        r = score(rows + rows)
        self.assertEqual((r["coverage"], r["score"], r["blockers"]), (60, 75, [1]))
        self.assertIsNone(score([])["score"])
