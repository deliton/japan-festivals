import YoibiCore

struct FilterSummary {
    let language: Language
    let places: [SavedPlace]

    func text(_ filter: EventFilter) -> String {
        let shown = filter.resolved(for: places)
        let text = [period(shown), types(shown), place(shown), scale(shown), certainty(shown)].compactMap { $0 }
            .joined(separator: language("・", ", "))
        return text.prefix(1).uppercased() + text.dropFirst()
    }

    private func period(_ filter: EventFilter) -> String? {
        guard case .range(let start, let end) = filter.period else {
            return filter.period == .any ? nil : lowered(filter.period.title(language))
        }
        let first = EventText(language: language, today: start).shortDay(min(start, end))
        let last = EventText(language: language, today: start).shortDay(max(start, end))
        return first == last ? first : language("\(first)〜\(last)", "\(first) – \(last)")
    }

    private func types(_ filter: EventFilter) -> String {
        EventType.allCases.filter { filter.types.contains($0) }.map { lowered($0.name(language)) }
            .joined(separator: language("と", " and "))
    }

    private func place(_ filter: EventFilter) -> String {
        guard let places = filter.places else { return language("全国", "all Japan") }
        return language(
            "\(places.count)か所から\(filter.radius)km",
            "within \(filter.radius) km of \(places.count == 1 ? "1 place" : "\(places.count) places")"
        )
    }

    private func scale(_ filter: EventFilter) -> String? {
        guard filter.scales.count < ScaleTier.allCases.count else { return nil }
        let names = ScaleTier.allCases.filter { filter.scales.contains($0) }.map(name)
            .joined(separator: language("と", " and "))
        return language("\(names)のみ", "\(names) events only")
    }

    private func name(_ tier: ScaleTier) -> String {
        tier == .platinum ? tier.title(language) : lowered(tier.title(language))
    }

    private func certainty(_ filter: EventFilter) -> String? {
        filter.includesUncertain ? nil : language("日程未確認を除く", "no unconfirmed dates")
    }

    private func lowered(_ text: String) -> String {
        language == .english ? text.lowercased() : text
    }
}
