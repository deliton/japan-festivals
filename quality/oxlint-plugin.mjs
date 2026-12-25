const LANGUAGES = ["ja", "en"];

const keyOf = (property) => {
  if (property.type !== "Property" || property.computed) return null;
  return property.key.type === "Identifier" ? property.key.name : String(property.key.value);
};

const entries = (object) => new Map(object.properties.map((property) => [keyOf(property), property]));

const isOpen = (object) => object.properties.some((property) => keyOf(property) === null);

const noComments = {
  meta: { type: "problem", schema: [] },
  create: (context) => ({
    Program() {
      for (const comment of context.sourceCode.getAllComments()) {
        context.report({
          loc: comment.loc,
          message: "No code comments. Explain the change in the pull request or in docs/.",
        });
      }
    },
  }),
};

const only = (first, second, path) =>
  [...first]
    .filter(([key]) => !second.has(key))
    .map(([key, node]) => ({ node, message: `"${[...path, key].join(".")}" exists in one language only.` }));

const differences = (left, right, path) => {
  if (![left, right].every((side) => side.type === "ObjectExpression" && !isOpen(side))) return [];
  const [first, second] = [entries(left), entries(right)];
  const deeper = [...first]
    .filter(([key]) => second.has(key))
    .flatMap(([key, property]) => differences(property.value, second.get(key).value, [...path, key]));
  return [...only(first, second, path), ...only(second, first, path), ...deeper];
};

const sameLanguages = {
  meta: { type: "problem", schema: [] },
  create: (context) => ({
    ObjectExpression(node) {
      const found = entries(node);
      const present = isOpen(node) ? [] : LANGUAGES.filter((language) => found.has(language));
      if (present.length === 1) {
        context.report({ node, message: `Only "${present[0]}" is here. Every text exists in ja and en.` });
      }
      if (present.length < 2) return;
      for (const problem of differences(found.get("ja").value, found.get("en").value, [])) context.report(problem);
    },
  }),
};

const textInBothLanguages = {
  meta: { type: "problem", schema: [] },
  create: (context) => ({
    JSXText(node) {
      if (/\p{L}/u.test(node.value)) {
        context.report({ node, message: "Text on a page comes from an object with ja and en, not from the markup." });
      }
    },
  }),
};

export default {
  meta: { name: "yoibi" },
  rules: {
    "no-comments": noComments,
    "same-languages": sameLanguages,
    "text-in-both-languages": textInBothLanguages,
  },
};
