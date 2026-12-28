import SwiftUI
import YoibiCore

struct CalendarRequest: Hashable, Sendable {
    let snapshot: EventSnapshot?
    let filter: EventFilter
    let scope: CalendarScope
    let places: [SavedPlace]
    let today: Day

    func planner() -> CalendarPlanner {
        CalendarPlanner(
            events: snapshot?.events ?? [], filter: filter, scope: scope, places: places, today: today
        )
    }
}

struct MonthRequest: Hashable, Sendable {
    let calendar: CalendarRequest
    let month: YearMonth

    func compute() async -> (planner: CalendarPlanner, plan: MonthPlan) {
        let planner = calendar.planner()
        return (planner, planner.plan(for: month))
    }
}

enum CalendarSelection: Hashable {
    case day(Day)
    case undated
}

struct CalendarScreen: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reducesMotion
    @State private var path: [Route] = []
    @State private var month: YearMonth?
    @State private var selection: CalendarSelection?
    @State private var planner: CalendarPlanner?
    @State private var plan: MonthPlan?
    @State private var showsLegend = false

    var body: some View {
        let shown = month ?? model.today.yearMonth
        RoutedStack(path: $path) {
            ScreenScroll {
                VStack(alignment: .leading, spacing: 8) {
                    CalendarHeader(
                        month: shown, years: planner?.years, motif: plan.map { $0.motif ?? .general }, show: show,
                        perform: perform
                    )
                    YearBar(month: shown, counts: plan?.yearCounts ?? [], show: show)
                    MonthPanel(plan: plan, month: shown, selection: selection, choose: choose, show: show)
                        .padding(.horizontal, 16)
                    if let plan, plan.month == shown {
                        CalendarFooter(plan: plan, planner: planner, selection: $selection, open: open)
                    }
                }
                .padding(.bottom, 24)
            }
        }
        .task(id: MonthRequest(calendar: request, month: shown)) { await compute(shown) }
        .onChange(of: model.calendarDay, initial: true) { _, day in
            guard let day else { return }
            reveal(day)
            model.calendarDay = nil
        }
        .onAppear {
            if model.options.screen == .legend { showsLegend = true }
            if let day = model.options.day, selection == nil { open(day) }
        }
        .sheet(isPresented: $showsLegend) { LegendSheet() }
    }

    private var request: CalendarRequest {
        CalendarRequest(
            snapshot: model.snapshot, filter: model.shownFilter, scope: model.scope, places: model.places,
            today: model.today
        )
    }

    private func compute(_ shown: YearMonth) async {
        guard model.snapshot != nil else { return }
        let made = await MonthRequest(calendar: request, month: shown).compute()
        guard !Task.isCancelled else { return }
        planner = made.planner
        plan = made.plan
    }

    private func show(_ target: YearMonth) {
        guard target != month else { return }
        month = target
        selection = nil
    }

    private func choose(_ day: Day) {
        withAnimation(reducesMotion ? nil : .snappy(duration: 0.2)) {
            selection = selection == .day(day) ? nil : .day(day)
        }
    }

    private func perform(_ action: CalendarHeader.Action) {
        switch action {
        case .explain: showsLegend = true
        case .addPlace: path.append(.places)
        }
    }

    private func reveal(_ day: Day) {
        path = []
        showsLegend = false
        model.scope = model.shownFilter.places == nil ? .all : .near
        open(day)
    }

    private func open(_ day: Day) {
        month = day.yearMonth
        selection = .day(day)
    }
}

struct CalendarHeader: View {
    enum Action {
        case explain
        case addPlace
    }

    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @Environment(\.isLargeText) private var isLargeText
    let month: YearMonth
    let years: ClosedRange<Int>?
    let motif: Motif?
    let show: (YearMonth) -> Void
    let perform: (Action) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .bottom, spacing: 8) {
                title
                Spacer(minLength: 0)
                if let motif, !isLargeText {
                    CoverView(art: CoverArt(motif: motif, seed: month.month), mode: .fit)
                        .frame(width: 132, height: 68).clipShape(.rect(cornerRadius: 10)).accessibilityHidden(true)
                }
            }
            HStack {
                Segments(options: CalendarScope.allCases, selection: scope, fillsWidth: false) {
                    $0.title(language)
                }
                Spacer(minLength: 0)
                RoundIconButton(icon: .info, title: language("凡例", "Legend")) { perform(.explain) }
            }
            StatusLine()
            RankNotice()
        }
        .padding(.horizontal, 16)
        .padding(.top, 10)
    }

    private var scope: Binding<CalendarScope> {
        Binding {
            model.places.isEmpty ? .all : model.scope
        } set: { choice in
            if choice == .near, model.places.isEmpty {
                perform(.addPlace)
            } else {
                model.scope = choice
            }
        }
    }

    private var title: some View {
        HStack(alignment: .firstTextBaseline, spacing: 4) {
            if language == .japanese {
                Text("\(month.month)").font(.poster(72)).lineLimit(1).minimumScaleFactor(isLargeText ? 0.6 : 1)
                    .fixedSize(horizontal: !isLargeText, vertical: true)
                Text("月").font(.zenBlack(24))
            } else {
                Text(EventText.months[month.month - 1]).font(.poster(56)).lineLimit(1).minimumScaleFactor(0.5)
            }
            yearChoice.padding(.leading, 4)
        }
        .foregroundStyle(Color.ink)
        .frame(height: isLargeText ? nil : 68, alignment: .bottom)
        .accessibilityElement(children: .contain)
        .accessibilityAddTraits(.isHeader)
    }

    @ViewBuilder private var yearChoice: some View {
        let label = Text(String(month.year)).font(.footnote).lineLimit(1).fixedSize().foregroundStyle(
            Color.inkSecondary)
        if let years, years.count > 1 {
            Menu {
                ForEach(years, id: \.self) { year in
                    Button(String(year)) { show(YearMonth(year: year, month: month.month)) }
                }
            } label: {
                label.underline().frame(minWidth: 44, minHeight: 44).contentShape(.rect)
            }
            .accessibilityLabel(language("年を選ぶ", "Choose the year"))
            .accessibilityValue(String(month.year))
        } else {
            label
        }
    }
}

extension CalendarScope {
    func title(_ language: Language) -> String {
        self == .near ? language("近く", "Near me") : language("全国", "All Japan")
    }
}
