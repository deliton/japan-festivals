import Foundation

public enum SearchText {
    public static func fold(_ text: String) -> String {
        let compatible = text.precomposedStringWithCompatibilityMapping.lowercased()
        var hiragana = String.UnicodeScalarView()
        for scalar in compatible.unicodeScalars {
            if (0x30A1...0x30F6).contains(scalar.value), let lowered = Unicode.Scalar(scalar.value - 0x60) {
                hiragana.append(lowered)
            } else {
                hiragana.append(scalar)
            }
        }
        var kept = String.UnicodeScalarView()
        for scalar in String(hiragana).decomposedStringWithCanonicalMapping.unicodeScalars
        where scalar.properties.generalCategory != .nonspacingMark || scalar.value == 0x3099 || scalar.value == 0x309A {
            kept.append(scalar)
        }
        return String(kept).precomposedStringWithCanonicalMapping
    }

    public static func tokens(_ text: String?) -> [String] {
        runs(in: fold(text ?? "")).flatMap { run in run.isLatin ? [run.text] : pairs(run.text) }
    }

    public static func indexed(_ texts: [String?]) -> String {
        texts.flatMap { tokens($0) }.joined(separator: " ")
    }

    public static func matchExpression(_ query: String) -> String? {
        let found = runs(in: fold(query))
        guard !found.isEmpty else { return nil }
        return found.prefix(8).map(expression).joined(separator: " AND ")
    }

    private struct Run {
        let text: String
        let isLatin: Bool
    }

    private enum Kind {
        case latin
        case japanese
        case other
    }

    private static func expression(_ run: Run) -> String {
        guard !run.isLatin else { return "\"\(run.text)\"*" }
        let cut = pairs(run.text)
        return cut.count == 1 ? "\"\(cut[0])\"*" : "\"\(cut.dropLast().joined(separator: " "))\""
    }

    private static func pairs(_ run: String) -> [String] {
        let scalars = Array(run.unicodeScalars)
        return scalars.indices.map { index in
            var pair = String.UnicodeScalarView()
            pair.append(contentsOf: scalars[index..<min(index + 2, scalars.count)])
            return String(pair)
        }
    }

    private static func kind(_ scalar: Unicode.Scalar) -> Kind {
        switch scalar.value {
        case 0x30...0x39, 0x61...0x7A: .latin
        case 0x3005, 0x3007, 0x3040...0x309F, 0x30FC, 0x3400...0x4DBF, 0x4E00...0x9FFF, 0xF900...0xFAFF: .japanese
        default: .other
        }
    }

    private static func runs(in text: String) -> [Run] {
        var result: [Run] = []
        var current = String.UnicodeScalarView()
        var currentKind = Kind.other
        func close() {
            if currentKind != .other, !current.isEmpty {
                result.append(Run(text: String(current), isLatin: currentKind == .latin))
            }
            current = String.UnicodeScalarView()
        }
        for scalar in text.unicodeScalars {
            let next = kind(scalar)
            if next != currentKind {
                close()
                currentKind = next
            }
            current.append(scalar)
        }
        close()
        return result
    }
}
