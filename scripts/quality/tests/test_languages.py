import unittest

from languages import catalogue_errors, pair_errors


def unit(value="x", state="translated"):
    return {"stringUnit": {"state": state, "value": value}}


def catalogue(**entry):
    return {"sourceLanguage": "en", "strings": {"Near you": entry}}


class LanguageTests(unittest.TestCase):
    def errors(self, **entry):
        return len(catalogue_errors("a.xcstrings", catalogue(**entry)))

    def test_the_key_itself_is_the_source_text(self):
        self.assertEqual(self.errors(localizations={"ja": unit()}), 0)
        self.assertEqual(self.errors(localizations={"ja": unit(), "en": unit()}), 0)
        self.assertEqual(self.errors(shouldTranslate=False), 0)

    def test_a_missing_or_unfinished_text_fails(self):
        self.assertEqual(self.errors(), 1)
        self.assertEqual(self.errors(localizations={"ja": unit(state="needs_review")}), 1)
        self.assertEqual(self.errors(localizations={"ja": unit(value=" ")}), 1)

    def test_what_has_no_words_needs_no_text(self):
        for key in ("", "%lld", "%1$@ / %2$lld", "%@ - %.1f"):
            self.assertEqual(catalogue_errors("a", {"sourceLanguage": "en", "strings": {key: {}}}), [], key)
        self.assertEqual(len(catalogue_errors("a", {"sourceLanguage": "en", "strings": {"%lld days": {}}})), 1)

    def test_xcode_leaves_the_source_text_as_new(self):
        self.assertEqual(self.errors(localizations={"ja": unit(), "en": unit(state="new")}), 0)

    def test_a_key_written_by_hand_needs_its_source_text(self):
        self.assertEqual(self.errors(extractionState="manual", localizations={"ja": unit()}), 1)

    def test_a_text_no_longer_used_is_removed(self):
        self.assertEqual(self.errors(extractionState="stale", localizations={"ja": unit()}), 1)

    def test_substitutions_and_phrase_lists(self):
        inner = {"variations": {"plural": {"other": unit(state="needs_review")}}}
        broken = unit("%#@a@") | {"substitutions": {"a": inner}}
        self.assertEqual(self.errors(localizations={"ja": broken}), 1)
        phrases = {"stringSet": {"state": "translated", "values": ["a", "b"]}}
        self.assertEqual(self.errors(localizations={"ja": phrases}), 0)

    def test_plurals_count_one_by_one(self):
        good = {"variations": {"plural": {"other": unit()}}}
        broken = {"variations": {"plural": {"one": unit(), "other": unit(state="needs_review")}}}
        self.assertEqual(self.errors(localizations={"ja": good}), 0)
        self.assertEqual(self.errors(localizations={"ja": good, "en": broken}), 1)

    def test_website_files(self):
        self.assertEqual(pair_errors("m", {"ja": {"a": {"b": "x"}}, "en": {"a": {"b": "y"}}}), [])
        self.assertEqual(
            pair_errors("m", {"ja": {"a": {"b": "x"}}, "en": {"a": {"c": "y"}}}),
            ["m/en.json: no 'a.b'", "m/ja.json: no 'a.c'"],
        )
        self.assertEqual(pair_errors("m", {"ja": {"a": "x"}}), ["m/en.json: no 'a'"])


if __name__ == "__main__":
    unittest.main()
