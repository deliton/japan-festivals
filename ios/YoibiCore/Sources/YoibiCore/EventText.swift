import Foundation

public struct EventText: Sendable {
    public let language: Language
    public let today: Day

    public init(language: Language, today: Day) {
        self.language = language
        self.today = today
    }

    public func name(_ event: EventSummary) -> String {
        if language == .japanese {
            return isNamedAfterPlace(event) ? "\(event.nameJa)の祭り" : event.nameJa
        }
        if let name = event.nameEn { return name }
        let place = event.place.nameEn ?? event.place.nameJa
        if let title = event.titleEn { return "\(place) \(title)" }
        return isNamedAfterPlace(event) ? "Festival at \(place)" : event.nameJa
    }

    private func isNamedAfterPlace(_ event: EventSummary) -> Bool {
        event.titleJa == nil && event.nameJa == event.place.nameJa
    }

    public func secondName(_ event: EventSummary) -> String? {
        let other = EventText(language: language == .japanese ? .english : .japanese, today: today).name(event)
        if language == .japanese, event.nameEn == nil, event.place.nameEn == nil { return nil }
        return other == name(event) ? nil : other
    }

    public func placeName(_ place: EventPlace) -> String {
        language(place.nameJa, place.nameEn ?? place.nameJa)
    }

    public func area(_ place: EventPlace, withPrefecture: Bool = false) -> String {
        if language == .japanese {
            let town = place.townJa ?? address(place).map(Self.withoutNumbers) ?? ""
            return (withPrefecture ? place.prefectureJa : "") + place.cityJa + town
        }
        let parts = [place.townEn, place.cityEn] + (withPrefecture ? [place.prefectureEn] : [])
        return parts.compactMap { $0 }.joined(separator: ", ")
    }

    public func fullPlace(_ place: EventPlace) -> String {
        let name = placeName(place)
        let area =
            language == .japanese
            ? place.prefectureJa + place.cityJa + (address(place) ?? place.townJa ?? "")
            : self.area(place, withPrefecture: true)
        return language("\(name)（\(area)）", "\(name) (\(area))")
    }

    public func address(_ place: EventPlace) -> String? {
        place.addressJa.flatMap { $0 == place.nameJa ? nil : $0 }
    }

    static func withoutNumbers(_ address: String) -> String {
        let cut = address.firstIndex { $0.isNumber && $0.isASCII }
        let town = cut.map { String(address[..<$0]) } ?? address
        return town.hasSuffix("字") ? String(town.dropLast()) : town
    }

    public func when(_ event: some Dated) -> String {
        if let start = event.start, let end = event.end {
            let text = range(start, end)
            guard event.state == .uncertain else { return text }
            return language("\(text)ごろ", "Around \(text)")
        }
        guard let month = event.yearMonth else { return language("日程不明", "Date unknown") }
        return self.month(month)
    }

    public func nextWhen(_ event: some Dated) -> String {
        guard let start = event.start, let end = event.end, start < today, today <= end else { return when(event) }
        guard event.state == .uncertain else { return language("\(day(end))まで", "Until \(day(end))") }
        return language("\(day(end))ごろまで", "Until around \(day(end))")
    }

    public func range(_ start: Day, _ end: Day) -> String {
        if start == end { return day(start) }
        if language == .english { return "\(day(start)) – \(day(end))" }
        let sameMonth = start.yearMonth == end.yearMonth
        return "\(day(start))〜\(sameMonth ? "\(end.day)日(\(weekday(end)))" : day(end))"
    }

    public func day(_ day: Day, withYear: Bool = false) -> String {
        let date = day.parts
        let year = withYear || date.year != today.year ? date.year : nil
        return language(
            "\(year.map { "\($0)年" } ?? "")\(date.month)月\(date.day)日(\(weekday(day)))",
            "\(weekday(day)), \(Self.shortMonths[date.month - 1]) \(date.day)\(year.map { ", \($0)" } ?? "")"
        )
    }

    public func plainDay(_ day: Day) -> String {
        let date = day.parts
        return language(
            "\(date.year)年\(date.month)月\(date.day)日", "\(Self.months[date.month - 1]) \(date.day), \(date.year)"
        )
    }

    public func shortDay(_ day: Day) -> String {
        let date = day.parts
        return language("\(date.month)月\(date.day)日", "\(Self.months[date.month - 1]) \(date.day)")
    }

    public func month(_ month: YearMonth) -> String {
        let showsYear = month.year != today.year
        return language(
            "\(showsYear ? "\(month.year)年" : "")\(month.month)月",
            "\(Self.months[month.month - 1])\(showsYear ? " \(month.year)" : "")"
        )
    }

    public func weekday(_ day: Day) -> String {
        language(Self.weekdaysJa[day.weekday], Self.weekdaysEn[day.weekday])
    }

    public func longWeekday(_ day: Day) -> String {
        language("\(Self.weekdaysJa[day.weekday])曜日", Self.weekdaysEn[day.weekday])
    }

    public static let weekdaysJa = ["日", "月", "火", "水", "木", "金", "土"]
    public static let weekdaysEn = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    public static let shortMonths = months.map { String($0.prefix(3)) }
    public static let months = [
        "January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
        "November", "December",
    ]
}

extension EventText {
    public func when(_ day: FestivalDay, in edition: Edition) -> String {
        let isOneYear = edition.days.allSatisfy { $0.year == day.year }
        guard isOneYear else { return when(day) }
        return EventText(language: language, today: Day(year: day.year, month: 1, day: 1)).when(day)
    }

    public func list(_ edition: Edition) -> String {
        edition.days.map { when($0, in: edition) }.joined(separator: language("、", "; "))
    }

    public func mark(_ day: FestivalDay, in edition: Edition) -> String? {
        if day.isOver(on: today) { return language("終了", "Over") }
        guard edition.next(on: today) == day else { return nil }
        switch day.state {
        case .confirmed where day.covers(today): return language("開催中", "On now")
        case .expected where day.covers(today): return language("例年なら今日", "Usually today")
        default: return language("次回", "Next")
        }
    }
}

extension EventText {
    public func distance(_ kilometres: Double) -> String {
        guard kilometres >= 1 else { return language("1km以内", "under 1 km") }
        let rounded = kilometres < 100 ? Int(kilometres.rounded()) : Int((kilometres / 10).rounded()) * 10
        return language("約\(rounded)km", "\(rounded) km")
    }

    public func distance(_ kilometres: Double, from place: String) -> String {
        guard kilometres >= 1 else { return language("\(place)から1km以内", "Under 1 km from \(place)") }
        return language("\(place)から\(distance(kilometres))", "About \(distance(kilometres)) from \(place)")
    }

    public func placeTitle(_ place: SavedPlace) -> String {
        let title = place.title(language)
        return language == .english && title == "Home" ? "home" : title
    }

    public func reason(_ ranked: RankedEvent) -> String? {
        let event = ranked.event
        let distance = ranked.nearest.map { self.distance($0.kilometres, from: placeTitle($0.place)) }
        if event.rank == .gold || event.scale == .national {
            let fame = language("全国的に有名", "Famous nationwide")
            guard let distance else { return fame }
            return language("\(fame)・\(distance)", "\(fame), \(lowered(distance))")
        }
        let parts = [distance, soon(event)].compactMap { $0 }
        guard !parts.isEmpty else { return nil }
        return parts.count == 1 && distance == nil
            ? capitalised(parts[0]) : parts.joined(separator: language("・", ", "))
    }

    public func coverage(_ events: [EventSummary]) -> String {
        var counts: [String: Set<Int>] = [:]
        for event in events {
            counts[language(event.place.prefectureJa, event.place.prefectureEn), default: []].insert(event.eventID)
        }
        return counts.sorted { ($1.value.count, $0.key) < ($0.value.count, $1.key) }
            .map { language("\($0.key)\($0.value.count)件", "\($0.key) (\($0.value.count))") }
            .joined(separator: language("、", ", "))
    }

    public func soon(_ event: EventSummary) -> String? {
        guard event.state != .uncertain else { return nil }
        guard let start = event.start, let end = event.end else {
            guard let month = event.yearMonth else { return nil }
            return language("\(self.month(month))の開催見込み", "expected in \(self.month(month))")
        }
        return start <= today && end >= today ? language("今日", "today") : countdown(to: start, event)
    }

    private func countdown(to start: Day, _ event: EventSummary) -> String? {
        if let weekend = Period.weekend.days(from: today), event.overlaps(weekend) {
            return language("今週末", "this weekend")
        }
        let days = start - today
        if days == 1 { return language("明日", "tomorrow") }
        return days < 60 ? language("\(days)日後", "in \(days) days") : nil
    }

    public func folded(_ day: Day, count: Int) -> String {
        language("\(self.day(day)) ほか\(count)件", "\(count) more on \(self.day(day))")
    }

    public func count(_ count: Int) -> String {
        language("\(count)件", count == 1 ? "1 event" : "\(count) events")
    }

    private func lowered(_ text: String) -> String {
        text.prefix(1).lowercased() + text.dropFirst()
    }

    private func capitalised(_ text: String) -> String {
        text.prefix(1).uppercased() + text.dropFirst()
    }
}
