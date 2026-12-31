"""Run from the app root with python3 -m unittest discover -s tests -p test_ev_day2.py"""
import unittest
from datetime import date
from excelev.ev_rules import expiry, sale_error, service_error

class Rules(unittest.TestCase):
    def setUp(self):
        self.start = date(2026,1,1)
        self.end = date(2026,12,31)

    def test_sale(self):
        self.assertFalse(sale_error(self.start,self.start,self.end))

    def test_too_early(self):
        self.assertTrue(sale_error(self.end,self.start,self.end))

    def test_future(self):
        self.assertTrue(sale_error(self.start,date(2027,1,1),self.end))

    def test_expiry(self):
        self.assertEqual(expiry(self.start,36),date(2029,1,1))

    def test_leap_year(self):
        self.assertEqual(expiry(date(2024,2,29),12),date(2025,2,28))

    def test_zero_term(self):
        with self.assertRaises(ValueError):
            expiry(self.start,0)

    def check(self, old="A", new="B", kind="Warranty", limit=None):
        return service_error("A",old,new,self.start,self.end,self.end,limit or self.end,kind)

    def test_covered(self):
        self.assertIsNone(self.check())

    def test_stale(self):
        self.assertTrue(self.check(old="C"))

    def test_same_part(self):
        self.assertTrue(self.check(new="A"))

    def test_expired(self):
        self.assertTrue(self.check(limit=self.start))

    def test_paid(self):
        self.assertIsNone(self.check(kind="Chargeable",limit=self.start))
