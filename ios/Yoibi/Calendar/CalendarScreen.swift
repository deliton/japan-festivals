import SwiftUI
import YoibiCore

struct CalendarRequest: Hashable, Sendable {
    let snapshot: EventSnapshot?
    let filter: EventFilter
    let scope: CalendarScope
    let places: [SavedPlace]
    let today: Day

    func planner() async -> CalendarPlanner {
        CalendarPlanner(
            events: snapshot?.events ?? [], filter: filter, scope: scope, places: places, today: today
        )
    }
}

struct MonthRequest: Hashable, Sendable {
    let calendar: CalendarRequest
    let month: YearMonth

    func plan(_ planner: CalendarPlanner) async -> MonthPlan { planner.plan(for: month) }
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
                VStack(alignment: .leading, spacing: 10) {
                    CalendarHeader(month: shown, years: planner?.years, motif: plan?.motif, show: show) {
                        showsLegend = true
                    }
                    YearBar(month: shown, counts: plan?.yearCounts ?? [], show: show)
                    MonthPanel(plan: plan, month: shown, selection: selection, choose: choose, show: show)
                        .padding(.horizontal, 16)
                    if let plan { CalendarFooter(plan: plan, planner: planner, selection: $selection, open: open) }
                }
                .padding(.top, 8).padding(.bottom, 24)
            }
        }
        .task(id: MonthRequest(calendar: request, month: shown)) { await compute(shown) }
        .onChange(of: model.calendarDay, initial: true) { _, day in
            guard let day else { return }
            open(day)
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
            snapshot: model.snapshot, filter: model.activeFilter, scope: model.scope, places: model.places,
            today: model.today
        )
    }

    private func compute(_ shown: YearMonth) async {
        guard model.snapshot != nil else { return }
        let request = request
        let made = await request.planner()
        let monthPlan = await MonthRequest(calendar: request, month: shown).plan(made)
        guard !Task.isCancelled else { return }
        planner = made
        plan = monthPlan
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

    private func open(_ day: Day) {
        month = day.yearMonth
        selection = .day(day)
    }
}

struct CalendarHeader: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    let month: YearMonth
    let years: ClosedRange<Int>?
    let motif: Motif?
    let show: (YearMonth) -> Void
    let explain: () -> Void

    var body: some View {
        @Bindable var model = model
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .bottom, spacing: 8) {
                title
                Spacer(minLength: 0)
                if let motif {
                    CoverView(art: CoverArt(motif: motif, seed: month.month), mode: .fit)
                        .frame(width: 132, height: 68).clipShape(.rect(cornerRadius: 10)).accessibilityHidden(true)
                }
            }
            HStack {
                Segments(options: CalendarScope.allCases, selection: $model.scope, fillsWidth: false) {
                    $0.title(language)
                }
                Spacer()
                RoundIconButton(icon: .info, title: language("凡例", "Legend"), action: explain)
            }
            StatusLine()
        }
        .padding(.horizontal, 16)
    }

    private var title: some View {
        HStack(alignment: .firstTextBaseline, spacing: 4) {
            if language == .japanese {
                Text("\(month.month)").font(.poster(72))
                Text("月").font(.zenBlack(24))
            } else {
                Text(EventText.months[month.month - 1]).font(.poster(56)).lineLimit(1).minimumScaleFactor(0.6)
            }
            yearChoice.padding(.leading, 4)
        }
        .foregroundStyle(Color.ink)
        .frame(minHeight: 68, alignment: .bottom)
        .accessibilityElement(children: .contain)
        .accessibilityAddTraits(.isHeader)
    }

    @ViewBuilder private var yearChoice: some View {
        let label = Text(String(month.year)).font(.footnote).foregroundStyle(Color.inkSecondary)
        if let years, years.count > 1 {
            Menu {
                ForEach(years, id: \.self) { year in
                    Button(String(year)) { show(YearMonth(year: year, month: month.month)) }
                }
            } label: {
                label.underline().frame(minWidth: 44, minHeight: 32)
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
