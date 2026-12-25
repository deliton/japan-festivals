const LANGUAGES = ["ja", "en"];
const PLURALS = new Set(["zero", "one", "two", "few", "many"]);
const WRAPPERS = new Set(["TSAsExpression", "TSSatisfiesExpression", "ParenthesizedExpression"]);
const SPOKEN = new Set(["aria-label", "alt", "placeholder", "title"]);
const SAME_IN_BOTH = /\b(?:Yoibi|km|m)\b|よいび/g;

const bare = (node) => (WRAPPERS.has(node?.type) ? bare(node.expression) : node);

const keyOf = (property) => {
  if (property.type !== "Property" || property.computed) return null;
  return property.key.type === "Identifier" ? property.key.name : String(property.key.value);
};

const entries = (object) => new Map(object.properties.map((property) => [keyOf(property), property]));

const isOpen = (object) => object.properties.some((property) => keyOf(property) === null);

const isNumber = (property) => typeof bare(property.value).value === "number";

const hasWords = (text) => /\p{L}/u.test(text.replace(SAME_IN_BOTH, ""));

const literalText = (node) => {
  const value = bare(node);
  if (value?.type === "Literal" && typeof value.value === "string") return value.value;
  if (value?.type === "TemplateLiteral") return value.quasis.map((part) => part.value.cooked ?? "").join(" ");
  return "";
};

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
    .filter(([key]) => !second.has(key) && !(PLURALS.has(key) && first.has("other") && second.has("other")))
    .map(([key, node]) => ({ node, message: `"${[...path, key].join(".")}" exists in one language only.` }));

const objectDifferences = (left, right, path) => {
  if (isOpen(left) || isOpen(right)) return [];
  const [first, second] = [entries(left), entries(right)];
  const deeper = [...first]
    .filter(([key]) => second.has(key))
    .flatMap(([key, property]) => differences(property.value, second.get(key).value, [...path, key]));
  return [...only(first, second, path), ...only(second, first, path), ...deeper];
};

const arrayDifferences = (left, right, path) => {
  if ([...left.elements, ...right.elements].some((item) => item?.type === "SpreadElement")) return [];
  if (left.elements.length !== right.elements.length) {
    return [{ node: right, message: `"${path.join(".") || "list"}" has more items in one language.` }];
  }
  return left.elements.flatMap((item, index) => differences(item, right.elements[index], [...path, index]));
};

const isEmpty = (node) => node.type === "Literal" && node.value === "";

const COMPARE = { ObjectExpression: objectDifferences, ArrayExpression: arrayDifferences };

const differences = (leftNode, rightNode, path) => {
  const [left, right] = [bare(leftNode), bare(rightNode)];
  if (!left || !right) return [];
  if (isEmpty(left) !== isEmpty(right)) {
    return [{ node: isEmpty(left) ? left : right, message: `"${path.join(".") || "text"}" is empty in one language.` }];
  }
  return left.type === right.type ? (COMPARE[left.type]?.(left, right, path) ?? []) : [];
};

const sameLanguages = {
  meta: { type: "problem", schema: [] },
  create: (context) => ({
    ObjectExpression(node) {
      const found = entries(node);
      const present = isOpen(node) ? [] : LANGUAGES.filter((language) => found.has(language));
      if (present.length === 1 && !isNumber(found.get(present[0]))) {
        context.report({ node, message: `Only "${present[0]}" is here. Every text exists in ja and en.` });
      }
      if (present.length < 2) return;
      for (const problem of differences(found.get("ja").value, found.get("en").value, [])) context.report(problem);
    },
  }),
};

const ONE_LANGUAGE = "Text on a page comes from an object with ja and en, not from the markup.";

const textInBothLanguages = {
  meta: { type: "problem", schema: [] },
  create: (context) => {
    const check = (node, text) => {
      if (hasWords(text)) context.report({ node, message: ONE_LANGUAGE });
    };
    return {
      JSXText: (node) => check(node, node.value),
      JSXExpressionContainer(node) {
        if (node.parent.type !== "JSXAttribute") check(node, literalText(node.expression));
      },
      JSXAttribute(node) {
        if (!SPOKEN.has(node.name.name)) return;
        check(node, literalText(node.value?.type === "JSXExpressionContainer" ? node.value.expression : node.value));
      },
    };
  },
};

const FIELDS = new Set(["input", "select", "textarea"]);
const NO_LABEL_NEEDED = new Set(["hidden", "submit", "button", "reset", "image"]);
const NAMES = new Set(["aria-label", "aria-labelledby", "title", "id"]);

const insideLabel = (node) => {
  if (!node) return false;
  return (node.type === "JSXElement" && node.openingElement.name.name === "label") || insideLabel(node.parent);
};

const isLabelled = (node) =>
  node.attributes.some((attribute) => {
    if (attribute.type === "JSXSpreadAttribute" || NAMES.has(attribute.name.name)) return true;
    return attribute.name.name === "type" && NO_LABEL_NEEDED.has(attribute.value?.value);
  });

const labelledFields = {
  meta: { type: "problem", schema: [] },
  create: (context) => ({
    JSXOpeningElement(node) {
      if (!FIELDS.has(node.name.name) || isLabelled(node) || insideLabel(node.parent)) return;
      context.report({
        node,
        message: "This field has no name for a screen reader. Put it in a label or give it an id.",
      });
    },
  }),
};

export default {
  meta: { name: "yoibi" },
  rules: {
    "no-comments": noComments,
    "same-languages": sameLanguages,
    "text-in-both-languages": textInBothLanguages,
    "labelled-fields": labelledFields,
  },
};
