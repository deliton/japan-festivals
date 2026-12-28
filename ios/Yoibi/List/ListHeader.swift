import SwiftUI
import YoibiCore

struct ListHeader: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @Environment(\.isLargeText) private var isLargeText
    @Binding var sheet: ListSheet?
    @Binding var path: [Route]

    private var text: EventText { EventText(language: language, today: model.today) }

    var body: some View {
        @Bindable var model = model
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .top, spacing: 8) {
                date
                Spacer(minLength: 0)
                RoundIconButton(icon: .filter, title: language("絞り込み", "Filter"), hasDot: model.isFiltering) {
                    sheet = .filter
                }
                RoundIconButton(icon: .settings, title: language("設定", "Settings")) { path.append(.settings) }
            }
            PlaceNames()
            StatusLine()
            ChipBar { path.append($0) }.padding(.vertical, 4)
            RankChoice(rank: $model.rank)
            Segments(options: EventOrder.allCases, selection: $model.sort) { $0.title(language) }
        }
        .padding(.horizontal, 16)
        .padding(.top, 4)
    }

    private var date: some View {
        let (year, month, day) = (model.today.year, model.today.month, model.today.day)
        let layout =
            isLargeText
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: 4))
            : AnyLayout(HStackLayout(alignment: .bottom, spacing: 10))
        return layout {
            Text("\(month).\(day)").font(.poster(64)).lineLimit(1).minimumScaleFactor(isLargeText ? 0.6 : 1)
                .fixedSize(horizontal: !isLargeText, vertical: true)
                .frame(height: isLargeText ? nil : 62)
            VStack(alignment: .leading, spacing: 0) {
                Text(text.longWeekday(model.today)).font(.body.weight(.bold))
                Text(language("\(year)年\(month)月", "\(EventText.months[month - 1]) \(year)"))
                    .lineLimit(1).minimumScaleFactor(0.6)
                    .font(.footnote).foregroundStyle(Color.inkSecondary)
            }
            .padding(.bottom, 4)
        }
        .foregroundStyle(Color.ink)
        .accessibilityElement()
        .accessibilityLabel(text.day(model.today, withYear: true))
        .accessibilityAddTraits(.isHeader)
    }
}

struct PlaceNames: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language

    var body: some View {
        FlowLayout(spacing: 12, lineSpacing: 4) {
            if model.places.isEmpty {
                Text(language("場所は未設定", "No places set"))
            }
            ForEach(model.places) { place in
                HStack(spacing: 3) {
                    YoibiIcon(YoibiIcon.Name(place.slot), size: 15)
                    Text(title(place))
                }
                .accessibilityElement(children: .combine)
            }
        }
        .font(.footnote).foregroundStyle(Color.inkSecondary)
    }

    private func title(_ place: SavedPlace) -> String {
        let title = place.title(language)
        return title == place.name ? title : language("\(title)（\(place.name)）", "\(title) (\(place.name))")
    }
}

struct ChipBar: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    var isWrapping = true
    let open: (Route) -> Void

    var body: some View {
        if isWrapping {
            FlowLayout { chips }
        } else {
            ScrollView(.horizontal) { HStack(spacing: 6) { chips }.padding(.horizontal, 16) }
                .scrollIndicators(.hidden).scrollClipDisabled()
        }
    }

    @ViewBuilder private var chips: some View {
        ForEach(model.chips) { chip in
            ChipButton(title: chip.title(language), isOn: model.filter.active.contains(chip.id)) {
                choose(chip)
            }
        }
        LinkButton(title: language("編集", "Edit"), font: .subheadline.weight(.bold), action: { open(.chips) })
    }

    private func choose(_ chip: FilterChip) {
        let needsPlace = chip.filter.places != nil && chip.filter.resolved(for: model.places).places == nil
        if needsPlace, !model.filter.active.contains(chip.id) {
            open(.places)
        } else {
            model.filter.toggle(chip)
        }
    }
}

extension EventOrder {
    func title(_ language: Language) -> String {
        switch self {
        case .best: language("おすすめ順", "Best match")
        case .date: language("日付順", "By date")
        case .distance: language("近い順", "By distance")
        }
    }
}
