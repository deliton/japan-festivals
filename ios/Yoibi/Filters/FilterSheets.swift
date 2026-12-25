import SwiftUI
import YoibiCore

enum ListSheet: String, Identifiable {
    case filter
    case save

    var id: String { rawValue }
}

extension AppModel {
    var shownFilter: EventFilter { activeFilter.resolved(for: places) }
}

struct FilterSheetFlow: View {
    @Environment(AppModel.self) private var model
    let first: ListSheet
    @State private var draft: EventFilter?
    @State private var isSaving = false

    var body: some View {
        let edited = Binding {
            (draft ?? model.activeFilter).resolved(for: model.places)
        } set: {
            draft = $0
        }
        Group {
            if isSaving || first == .save {
                SaveChipSheet(filter: edited.wrappedValue)
            } else {
                FilterSheet(filter: edited) { isSaving = true }
            }
        }
    }
}

struct FilterSheet: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @Environment(\.dismiss) private var dismiss
    @Binding var filter: EventFilter
    let save: () -> Void
    @State private var count: Int?

    var body: some View {
        SheetScaffold(title: language("絞り込み", "Filters"), fitsContent: false) {
            FilterSection(title: language("種類", "Type")) { TypeButtons(types: $filter.types) }
            FilterSection(title: language("いつ", "When")) {
                PeriodChoice(period: $filter.period, today: model.today)
            }
            FilterSection(title: language("どこ", "Where")) { WhereChoice(filter: $filter) }
            FilterSection(title: language("規模", "Scale")) { ScaleChoice(scales: $filter.scales) }
            FilterSection(title: language("日程の状態", "Date status")) {
                Toggle(language("日程が未確認のものも表示", "Include unconfirmed dates"), isOn: $filter.includesUncertain)
                    .font(.subheadline).tint(Color.ink).frame(minHeight: 44)
            }
            Button(showTitle) {
                if filter != model.shownFilter { model.apply(filter) }
                dismiss()
            }
            .buttonStyle(PrimaryButtonStyle())
            Button(language("この条件を保存", "Save this filter"), action: save)
                .buttonStyle(SecondaryButtonStyle())
                .disabled(model.chips.count >= FilterChip.limit)
        }
        .task(id: request) {
            let found = await request.count()
            guard !Task.isCancelled else { return }
            count = found
        }
    }

    private var showTitle: String {
        guard let count else { return language("表示", "Show events") }
        return language("\(count)件を表示", "Show \(count == 1 ? "1 event" : "\(count) events")")
    }

    private var request: FeedRequest {
        FeedRequest(
            snapshot: model.snapshot, filter: filter, places: model.places, today: model.today, sort: model.sort
        )
    }
}

extension FeedRequest {
    func count() async -> Int {
        EventFeed.count(events: snapshot?.events ?? [], filter: filter, places: places, today: today)
    }
}

struct FilterSection<Content: View>: View {
    let title: String
    @ViewBuilder let content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(.zenBlack(15)).accessibilityAddTraits(.isHeader)
            content
        }
    }
}

struct TypeButtons: View {
    @Environment(\.language) private var language
    @Binding var types: Set<EventType>

    var body: some View {
        AdaptiveStack(spacing: 8) {
            ForEach(EventType.allCases, id: \.self) { type in
                let isOn = types.contains(type)
                Button {
                    toggle(type)
                } label: {
                    HStack(spacing: 8) {
                        YoibiIcon(YoibiIcon.Name(type), size: 20).foregroundStyle(type.color)
                        Text(type.name(language)).font(.subheadline.weight(.bold))
                        if isOn { YoibiIcon(.check, size: 16) }
                    }
                    .foregroundStyle(Color.ink)
                    .padding(.horizontal, 12).padding(.vertical, 6)
                    .frame(maxWidth: .infinity, minHeight: 44)
                    .overlay {
                        Capsule().strokeBorder(isOn ? Color.ink : Color.hairline, lineWidth: isOn ? 2 : 1.5)
                    }
                    .contentShape(.capsule)
                }
                .buttonStyle(PressableStyle())
                .accessibilityAddTraits(isOn ? .isSelected : [])
            }
        }
    }

    private func toggle(_ type: EventType) {
        types.formSymmetricDifference([type])
        if types.isEmpty { types = Set(EventType.allCases).subtracting([type]) }
    }
}

struct PeriodChoice: View {
    @Environment(\.language) private var language
    @Binding var period: Period
    let today: Day

    var body: some View {
        FlowLayout(spacing: 8) {
            ForEach([Period.today, .weekend, .month], id: \.self) { option in
                ChipButton(title: option.title(language), isOn: period == option, offFill: .sunk) {
                    period = period == option ? .any : option
                }
            }
            ChipButton(title: language("日付を選ぶ", "Choose dates"), isOn: range != nil, offFill: .sunk) {
                period = range == nil ? .range(today, today + 6) : .any
            }
        }
        if let range {
            VStack(spacing: 4) {
                picker(language("開始", "From"), range.lowerBound) { .range($0, max($0, range.upperBound)) }
                picker(language("終了", "To"), range.upperBound) { .range(min($0, range.lowerBound), $0) }
            }
            .font(.subheadline)
        }
    }

    private var range: ClosedRange<Day>? {
        guard case .range(let start, let end) = period else { return nil }
        return min(start, end)...max(start, end)
    }

    private func picker(_ title: String, _ day: Day, _ make: @escaping (Day) -> Period) -> some View {
        let date = Binding {
            day.noonInJapan
        } set: {
            period = make(Day($0))
        }
        return DatePicker(title, selection: date, in: today.noonInJapan..., displayedComponents: .date)
            .tint(Color.matsuri).frame(minHeight: 44)
            .environment(\.timeZone, TimeZone(secondsFromGMT: 9 * 3600) ?? .current)
    }
}

extension Period {
    func title(_ language: Language) -> String {
        switch self {
        case .any: language("すべて", "Any date")
        case .today: language("今日", "Today")
        case .weekend: language("今週末", "This weekend")
        case .month: language("今月", "This month")
        case .range: language("選んだ日付", "Chosen dates")
        }
    }
}

struct WhereChoice: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @Binding var filter: EventFilter

    var body: some View {
        FlowLayout(spacing: 8) {
            ForEach(model.places) { place in
                let isOn = filter.places?.contains(place.slot) ?? false
                ChipButton(title: place.title(language), isOn: isOn, offFill: .sunk) { toggle(place.slot) }
            }
            ChipButton(title: language("全国", "All Japan"), isOn: filter.places == nil, offFill: .sunk) {
                filter.places = nil
            }
        }
        if filter.places != nil {
            VStack(alignment: .leading, spacing: 4) {
                Text(distance).font(.footnote)
                Slider(value: step, in: 0...Double(EventFilter.radii.count - 1), step: 1) { Text(distance) }
                    .tint(Color.ink).frame(minHeight: 44)
                    .accessibilityValue("\(filter.radius) km")
            }
        }
    }

    private var distance: String {
        language("各場所からの距離：\(filter.radius)km以内", "Within \(filter.radius) km of each place")
    }

    private var step: Binding<Double> {
        Binding {
            Double(EventFilter.radii.firstIndex { $0 >= filter.radius } ?? 0)
        } set: {
            filter.radius = EventFilter.radii[Int($0.rounded())]
        }
    }

    private func toggle(_ slot: PlaceSlot) {
        let changed = (filter.places ?? []).symmetricDifference([slot])
        filter.places = changed.isEmpty ? nil : changed
    }
}

struct ScaleChoice: View {
    @Environment(\.language) private var language
    @Binding var scales: Set<ScaleTier>

    var body: some View {
        FlowLayout(spacing: 8) {
            ForEach(ScaleTier.allCases, id: \.self) { tier in
                ChipButton(title: tier.title(language), isOn: scales.contains(tier), offFill: .sunk) {
                    let changed = scales.symmetricDifference([tier])
                    if !changed.isEmpty { scales = changed }
                }
            }
        }
    }
}

extension ScaleTier {
    func title(_ language: Language) -> String {
        switch self {
        case .neighbourhood: language("地域の小さな祭り", "Neighbourhood")
        case .regional: language("地域の行事", "Regional")
        case .platinum: language("プラチナ", "Platinum")
        }
    }
}
