import SwiftUI
import YoibiCore

struct CalendarFooter: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    let plan: MonthPlan
    let planner: CalendarPlanner?
    @Binding var selection: CalendarSelection?
    let open: (Day) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            if !plan.undated.isEmpty { undatedStrip }
            if selection == nil, let sentence {
                Text(sentence).font(.subheadline).lineSpacing(4).foregroundStyle(Color.inkSecondary)
                if plan.total == 0, plan.hasAnyKnownEvent { EmptyMonthActions(limit: limit) }
            }
            switch selection {
            case .day(let day):
                if let planner { DaySection(day: day, planner: planner, open: open) }
            case .undated:
                ForEach(plan.undated) { DayRow(ranked: $0, today: plan.month.first) }
            case nil: EmptyView()
            }
        }
        .padding(.horizontal, 16)
    }

    private var undatedStrip: some View {
        Button {
            selection = selection == .undated ? nil : .undated
        } label: {
            HStack(spacing: 8) {
                YoibiIcon(.monthOnly, size: 20)
                Text(
                    language(
                        "\(plan.month.month)月・日にち未定 \(plan.undated.count)件",
                        "\(plan.undated.count) in \(EventText.months[plan.month.month - 1]), day not set"
                    )
                )
                .multilineTextAlignment(.leading)
                Spacer(minLength: 0)
                YoibiIcon(.chevronRight, size: 18)
            }
            .font(.subheadline.weight(.bold)).foregroundStyle(Color.warningText)
            .padding(.horizontal, 14).padding(.vertical, 8).frame(minHeight: 48)
            .overlay {
                RoundedRectangle(cornerRadius: 10)
                    .strokeBorder(Color.warningLine, style: StrokeStyle(lineWidth: 1.5, dash: [4, 3]))
            }
            .contentShape(.rect)
        }
        .buttonStyle(PressableStyle())
    }

    private var limit: CalendarLimit { CalendarLimit(model) }

    private var sentence: String? { CalendarSentence(language: language, limit: limit).month(plan) }
}

struct DaySection: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    let day: Day
    let planner: CalendarPlanner
    let open: (Day) -> Void
    @State private var showsAll = false
    private static let shown = 5

    private var text: EventText { EventText(language: language, today: day) }

    var body: some View {
        let events = planner.events(on: day)
        let count = planner.count(on: day)
        VStack(spacing: 10) {
            heading(count)
            if events.isEmpty { empty }
            ForEach(showsAll ? events : Array(events.prefix(Self.shown))) { DayRow(ranked: $0, today: day) }
            if !showsAll, events.count > Self.shown {
                Button(
                    language("ほか\(events.count - Self.shown)件を表示", "Show \(events.count - Self.shown) more")
                ) { showsAll = true }
                .buttonStyle(SecondaryButtonStyle())
            }
            if count >= Self.shown { AdSlot(size: .strip).padding(.top, 8) }
        }
        .padding(.top, 10)
        .onChange(of: day) { showsAll = false }
    }

    private func heading(_ count: Int) -> some View {
        HStack(spacing: 8) {
            step(.chevronLeft, language("前の予定がある日", "Previous day with events"), -1)
            VStack(spacing: 0) {
                Text(text.day(day)).font(.zenBlack(20)).accessibilityAddTraits(.isHeader)
                Text(text.count(count)).font(.footnote).foregroundStyle(Color.inkSecondary)
            }
            .multilineTextAlignment(.center).foregroundStyle(Color.ink).frame(maxWidth: .infinity)
            step(.chevronRight, language("次の予定がある日", "Next day with events"), 1)
        }
    }

    private func step(_ icon: YoibiIcon.Name, _ title: String, _ direction: Int) -> some View {
        let target = planner.nextDay(after: day, step: direction)
        return RoundIconButton(icon: icon, title: title) { if let target { open(target) } }
            .disabled(target == nil).opacity(target == nil ? 0.4 : 1)
    }

    @ViewBuilder private var empty: some View {
        let nothing = CalendarSentence(language: language, limit: CalendarLimit(model)).emptyDay()
        if let next = planner.nextDay(after: day, step: 1) {
            let count = planner.count(on: next)
            Text(
                language(
                    "\(nothing)次は\(text.day(next))で、\(count)件あります。",
                    "\(nothing) The next is \(text.day(next)), with \(text.count(count))."
                )
            )
            .font(.subheadline).lineSpacing(4).multilineTextAlignment(.center).foregroundStyle(Color.ink)
            Button(language("\(text.shortDay(next))を開く", "Open \(text.shortDay(next))")) { open(next) }
                .buttonStyle(SecondaryButtonStyle())
        } else {
            Text(nothing).font(.subheadline).multilineTextAlignment(.center).foregroundStyle(Color.ink)
        }
    }
}

struct DayRow: View {
    @Environment(\.language) private var language
    @Environment(\.isLargeText) private var isLargeText
    let ranked: RankedEvent
    let today: Day

    private var event: EventSummary { ranked.event }

    var body: some View {
        NavigationLink(value: Route.event(event.id)) {
            AdaptiveStack(spacing: 12) {
                EventThumb(event: event, size: 72, fillsWidth: isLargeText)
                VStack(alignment: .leading, spacing: 4) {
                    HStack(alignment: .top, spacing: 6) {
                        YoibiIcon(YoibiIcon.Name(event.type), size: 16).foregroundStyle(event.type.color)
                            .padding(.top, 3)
                        Text(EventText(language: language, today: today).name(event)).font(.zenBlack(15))
                            .accessibilityValue(event.rank?.title(language) ?? "")
                    }
                    FlowLayout(spacing: 6) {
                        StatusPill(state: event.state, size: .small)
                        if let nearest = ranked.nearest { DistanceLabel(nearest: nearest, today: today) }
                    }
                    .font(.footnote).foregroundStyle(Color.inkSecondary)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .multilineTextAlignment(.leading).foregroundStyle(Color.ink)
            .padding(10)
            .background(Color.surface, in: .rect(cornerRadius: 16))
            .contentShape(.rect(cornerRadius: 16))
        }
        .buttonStyle(PressableStyle())
    }
}

struct LegendSheet: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language

    var body: some View {
        SheetScaffold(title: language("カレンダーの見かた", "How to read the calendar")) {
            VStack(alignment: .leading, spacing: 8) {
                row(language("消灯：分かっている予定なし", "Unlit: no known events")) { Lantern(level: 0) }
                row(language("1〜2件", "1–2 events")) { Lantern(level: 1) }
                row(language("3〜9件", "3–9 events")) { Lantern(level: 2) }
                row(language("10〜29件", "10–29 events")) { Lantern(level: 3) }
                row(language("30件以上", "30 events or more")) { Lantern(level: 4) }
                row(language("輪郭だけ：その日はすべて日程未確認", "Outline only: every date that day is unconfirmed")) {
                    Lantern(level: 0, isOutline: true)
                }
                row(language("数字の下の点：日程確定が1件以上", "Dot under the number: at least one confirmed date")) {
                    Circle().fill(Color.nightConfirmed).frame(width: 5, height: 5)
                }
                row(language("開いた花：花火あり", "Burst: fireworks")) {
                    YoibiIcon(.fireworks, size: 20).foregroundStyle(Color.nightFireworks)
                }
                row(language("金の額と冠：ゴールドの行事あり", "Gold frame and crown: a gold event")) { ornament(.gold) }
                row(language("銀の輪とひし形2つ：シルバーあり", "Silver ring and two diamonds: a silver event")) { ornament(.silver) }
                row(language("銅の金具とひし形1つ：ブロンズあり", "Bronze caps and one diamond: a bronze event")) { ornament(.bronze) }
                row(language("祝日。日曜は左端の列", "National holiday. Sundays are the first column")) {
                    Text(language("祝", "H")).font(.system(size: 15, weight: .bold)).foregroundStyle(Color.holiday)
                }
            }
            Text(note + ornaments).font(.footnote).lineSpacing(3).foregroundStyle(Color.inkSecondary)
        }
    }

    private var note: String {
        CalendarLimit(model).isNear
            ? language("灯りの高さは、設定した場所の近くの件数です。", "The height of the light is the number of events near your places.")
            : language("灯りの高さは、分かっている予定すべての件数です。", "The height of the light is the number of all known events.")
    }

    private var ornaments: String {
        language(
            "飾りは、その日のいちばん高いランクを示します。ゴールドの行事は、遠くにあっても飾ります。半月より長く続く行事は、飾りに数えません。",
            " The ornament shows the highest rank of the day, with gold events from all of Japan. Events that go on "
                + "for more than half a month do not count for it."
        )
    }

    private func ornament(_ rank: Rank) -> some View {
        Lantern(level: 3, rank: rank, isTall: true).frame(width: 36, height: 44)
    }

    private func row(_ text: String, @ViewBuilder mark: () -> some View) -> some View {
        HStack(spacing: 14) {
            mark().padding(.horizontal, 10).frame(width: 56, height: 48)
                .background(Color.night, in: .rect(cornerRadius: 10)).accessibilityHidden(true)
                .dynamicTypeSize(.large)
            Text(text).font(.subheadline)
        }
    }
}
