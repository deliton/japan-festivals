import SwiftUI
import YoibiCore

struct RankSheet: View {
    @Environment(\.language) private var language
    let rank: Rank?
    let reasons: [RankReason]

    var body: some View {
        SheetScaffold(title: language("ランクとは", "What the ranks mean")) {
            ForEach(Rank.allCases.reversed(), id: \.self) { rank in
                HStack(spacing: 12) {
                    RankMedal(rank, size: 32)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(rank.title(language)).bold()
                        Text(rank.rule(language)).lineSpacing(4)
                    }
                    .font(.subheadline)
                }
                .accessibilityElement(children: .combine)
            }
            Text(
                language(
                    "人出は、2010年以降でいちばん新しい数字です。14日より長い行事は、14日分にして比べます。",
                    "Crowds are the newest figure since 2010. Events longer than 14 days are counted as 14 days "
                        + "of theirs."
                )
            )
            .font(.footnote).lineSpacing(3).foregroundStyle(Color.inkSecondary)
            if let rank {
                Text(language("この行事は\(rank.title(language))です。", "This event is \(rank.title(language)).")).bold()
                    .accessibilityAddTraits(.isHeader)
            }
            ForEach(Array(RankReason.Kind.allCases.enumerated()), id: \.element) { index, kind in
                CriterionRow(number: index + 1, kind: kind, reasons: reasons.filter { $0.kind == kind })
            }
        }
    }
}

private struct CriterionRow: View {
    @Environment(\.language) private var language
    let number: Int
    let kind: RankReason.Kind
    let reasons: [RankReason]

    private var isMet: Bool { reasons.contains(where: \.counts) }

    var body: some View {
        HStack(alignment: .top, spacing: 10) {
            CheckMark(isOn: isMet)
            VStack(alignment: .leading, spacing: 2) {
                Text("\(number). \(kind.title(language))").bold()
                    .accessibilityValue(isMet ? language("当てはまります", "Met") : language("当てはまりません", "Not met"))
                ForEach(reasons, id: \.self) { reason in
                    Text(language(reason.statement, reason.statementEn))
                    if let url = reason.url {
                        CreditLink(
                            title: language("出典：\(reason.source)", "Source: \(reason.sourceEn)"), url: url
                        )
                    }
                }
            }
            .font(.subheadline).lineSpacing(4)
        }
        .foregroundStyle(isMet ? Color.ink : Color.inkSecondary)
    }
}

extension Rank {
    fileprivate func rule(_ language: Language) -> String {
        switch self {
        case .gold:
            language(
                "1〜3のうち2つ以上で人出が3万人を超える、1つで人出が30万人以上、または4に当てはまり、"
                    + "それだけを見に遠くから出かける価値があると編集者が見たもの",
                "Two or more of points 1 to 3 and more than 30,000 people, one of them and at least 300,000 people, "
                    + "or point 4 and a sight that our editor finds worth a long trip by itself"
            )
        case .silver:
            language(
                "1〜3のうち2つ以上、1つで人出が3万人以上、人出が50万人以上、または4に当てはまる。ゴールドの条件に当てはまっても、"
                    + "それだけを見に遠くから出かけるほどではないと編集者が見たものは、シルバーです",
                "Two or more of points 1 to 3, one of them and at least 30,000 people, at least 500,000 people, or "
                    + "point 4. An event that meets the terms of gold is silver when our editor does not find it "
                    + "worth a long trip by itself"
            )
        case .bronze:
            language(
                "1〜3のうち1つ、人出が10万人以上、または日本語版ウィキペディアに記事がある。"
                    + "記事だけの行事は、人出が1万人未満と分かっていればランクが付きません",
                "One of points 1 to 3, at least 100,000 people, or an article of its own in the Japanese Wikipedia. "
                    + "With only that article, an event known to draw fewer than 10,000 people has no rank"
            )
        }
    }
}

extension RankReason.Kind {
    fileprivate func title(_ language: Language) -> String {
        switch self {
        case .heritage:
            language(
                "国の重要無形民俗文化財、またはユネスコ無形文化遺産",
                "An Important Intangible Folk Cultural Property of Japan, or on UNESCO's list")
        case .list:
            language(
                "「三大祭り」のような、よく知られた一覧に名前がある",
                "Named in a well-known list, such as the three great festivals")
        case .article:
            language(
                "4つ以上の言語のウィキペディアに、この行事の記事がある",
                "Has its own article in four or more languages of Wikipedia")
        case .television: language("全国のテレビで取り上げられている", "Shown on national television")
        case .visitors: language("人出が3万人以上", "At least 30,000 people come")
        }
    }
}
