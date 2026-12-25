import SwiftUI
import YoibiCore

struct FeedRequest: Hashable, Sendable {
    let snapshot: EventSnapshot?
    let filter: EventFilter
    let places: [SavedPlace]
    let today: Day
    let sort: EventOrder

    func feed() async -> EventFeed {
        EventFeed.make(events: snapshot?.events ?? [], filter: filter, places: places, today: today, sort: sort)
    }

    func widening() async -> Widening? {
        Widening.first(for: filter, events: snapshot?.events ?? [], places: places, today: today)
    }

    func nextNearby() async -> RankedEvent? {
        EventFeed.nextNearby(snapshot?.events ?? [], places: places, today: today)
    }
}

struct EventListScreen: View {
    @Environment(AppModel.self) private var model
    @State private var path: [Route] = []
    @State private var sheet: ListSheet?
    @State private var feed = EventFeed.empty
    @State private var isReady = false
    @State private var widening: Widening?
    @State private var next: RankedEvent?

    var body: some View {
        RoutedStack(path: $path) {
            ScreenScroll {
                LazyVStack(alignment: .leading, spacing: 10) {
                    ListHeader(sheet: $sheet, path: $path)
                    content.padding(.horizontal, 16)
                }
                .padding(.bottom, 24)
            }
        }
        .task(id: request, compute)
        .sheet(item: $sheet) { FilterSheetFlow(first: $0) }
        .onAppear(perform: openRequestedScreen)
    }

    @ViewBuilder private var content: some View {
        switch model.phase {
        case .failed: LoadFailure()
        case .loading: SkeletonCards()
        case .ready where !isReady: SkeletonCards()
        case .ready:
            if model.places.isEmpty { SetPlacesCard() }
            if feed.isQuietWeek { QuietWeek(next: next, today: model.today) }
            if feed.items.isEmpty { NoResults(widening: widening) }
            ForEach(feed.items) { FeedRow(item: $0, today: model.today) }
        }
    }

    private var request: FeedRequest {
        FeedRequest(
            snapshot: model.snapshot, filter: model.activeFilter, places: model.places, today: model.today,
            sort: model.sort
        )
    }

    @Sendable private func compute() async {
        guard model.snapshot != nil else { return }
        let request = request
        let made = await request.feed()
        let wider = made.items.isEmpty ? await request.widening() : nil
        let nearby = made.isQuietWeek ? await request.nextNearby() : nil
        guard !Task.isCancelled else { return }
        feed = made
        widening = wider
        next = nearby
        isReady = true
    }

    private func openRequestedScreen() {
        guard path.isEmpty, let screen = model.options.screen else { return }
        sheet = ListSheet(rawValue: screen.rawValue)
        if screen.showsEvent { path = [.event(model.options.event ?? 1)] }
        if let page = screen.settingsPage { path = page == .settings ? [.settings] : [.settings, page] }
    }
}

struct FeedRow: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    let item: FeedItem
    let today: Day

    var body: some View {
        switch item {
        case .event(let ranked): EventCard(ranked: ranked, today: today)
        case .folded(let day, let count):
            Button {
                model.calendarDay = day
                model.tab = .calendar
            } label: {
                HStack(spacing: 12) {
                    Text(EventText(language: language, today: today).folded(day, count: count))
                        .font(.subheadline.weight(.bold)).multilineTextAlignment(.leading)
                    Spacer(minLength: 0)
                    YoibiIcon(.chevronRight, size: 20)
                }
                .foregroundStyle(Color.ink)
                .padding(.horizontal, 14).padding(.vertical, 10).frame(minHeight: 52)
                .overlay { RoundedRectangle(cornerRadius: 16).strokeBorder(Color.hairline, lineWidth: 1.5) }
                .contentShape(.rect)
            }
            .buttonStyle(PressableStyle())
        case .advert: AdSlot(size: .list)
        }
    }
}
