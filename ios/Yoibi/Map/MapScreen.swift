import SwiftUI
import YoibiCore

struct MapScreen: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @Environment(\.scenePhase) private var scene
    @State private var path: [Route] = []
    @State private var period = MapPeriod.all
    @State private var grouping: MapGrouping?
    @State private var revision: Int?
    @State private var picked: [EventSummary] = []
    @State private var isEmptyHere = false
    @State private var move: MapMove?
    @State private var locating: Task<Void, Never>?
    @State private var showsUser = false
    @State private var isLocationMissing = false
    @State private var edges = MapEdges()

    private var isLocating: Bool { locating != nil }

    var body: some View {
        RoutedStack(path: $path) {
            EventMap(
                grouping: grouping, revision: revision, places: model.places, today: model.today, move: move,
                showsUser: showsUser, edges: edges, picked: $picked, isEmptyHere: $isEmptyHere
            )
            .ignoresSafeArea()
            .overlay(alignment: .top) { top }
            .overlay(alignment: .bottom) { bottom }
            .overlay { if isEmptyHere, picked.isEmpty, grouping != nil { emptyCard } }
            .toolbar(.hidden, for: .navigationBar)
        }
        .task(id: request, compute)
        .sheet(isPresented: showsList) {
            SameSpotSheet(events: picked, today: model.today) { path.append(.event($0)) }
        }
        .onDisappear {
            isLocationMissing = false
            hideUser()
        }
        .onChange(of: scene) { if scene == .background { hideUser() } }
        .onAppear {
            if let requested = model.options.mapPeriod { period = requested }
            if model.options.showsJapan { move = MapMove(target: .japan) }
        }
    }

    private var top: some View {
        @Bindable var model = model
        return VStack(alignment: .leading, spacing: 8) {
            ChipBar(isWrapping: false) { path.append($0) }
            RankChoice(rank: $model.rank, fill: .surface).padding(.horizontal, 16)
            MapBanner(isLocationMissing: isLocationMissing).padding(.horizontal, 16)
        }
        .padding(.top, 6)
        .onGeometryChange(for: CGFloat.self) {
            $0.size.height
        } action: {
            edges.top = $0
        }
        .modifier(MapShadow())
    }

    private var bottom: some View {
        VStack(alignment: .trailing, spacing: 12) {
            if picked.count != 1 {
                VStack(spacing: 8) {
                    if !model.places.isEmpty {
                        RoundIconButton(icon: .pin, title: language("登録した場所へ移動", "Go to my places")) {
                            move = MapMove(target: .places)
                        }
                    }
                    RoundIconButton(icon: .locate, title: language("現在地", "Current location"), action: locate)
                        .disabled(isLocating).opacity(isLocating ? 0.5 : 1)
                }
            }
            if picked.count == 1, let event = picked.first { PinCard(event: event).padding(.bottom, 16) }
            PeriodBar(period: $period)
                .onGeometryChange(for: CGFloat.self) {
                    $0.size.height
                } action: {
                    edges.bottom = $0
                }
        }
        .padding(.horizontal, 16).padding(.bottom, 12)
        .modifier(MapShadow())
    }

    private var emptyCard: some View {
        VStack(spacing: 14) {
            if grouping?.isEmpty == true {
                Text(language("この条件で分かっている予定はありません", "No known events for this choice")).font(.zenBlack(20))
                if period != .all || model.isFiltering {
                    Button(language("すべて表示", "Show all"), action: showAll).buttonStyle(PrimaryButtonStyle())
                }
            } else {
                Text(language("この範囲に分かっている予定はありません", "No known events in this area")).font(.zenBlack(20))
                Button {
                    move = MapMove(target: .wider)
                } label: {
                    IconLabel(icon: .minus, text: language("地図を広げる", "Zoom out"))
                }
                .buttonStyle(PrimaryButtonStyle())
            }
        }
        .multilineTextAlignment(.center)
        .foregroundStyle(Color.ink)
        .padding(.horizontal, 20).padding(.vertical, 24)
        .background(Color.surface, in: .rect(cornerRadius: 16))
        .padding(.horizontal, 32)
    }

    private func showAll() {
        if period == .all { model.filter.clear() }
        period = .all
    }

    private var showsList: Binding<Bool> {
        Binding {
            picked.count > 1
        } set: {
            if !$0 { picked = [] }
        }
    }

    private var request: MapRequest {
        var filter = model.shownFilter
        if let days = period.period { filter.period = days }
        return MapRequest(snapshot: model.snapshot, filter: filter, places: model.places, today: model.today)
    }

    @Sendable private func compute() async {
        guard model.snapshot != nil else { return }
        let request = request
        let made = await request.grouping()
        guard !Task.isCancelled else { return }
        if made.id != grouping?.id || revision != request.snapshot?.revision { picked = [] }
        grouping = made
        revision = request.snapshot?.revision
        if let pick = model.options.pick, let event = model.events.first(where: { $0.eventID == pick }) {
            move = MapMove(target: .event(event))
        }
    }

    private func locate() {
        guard locating == nil else { return }
        isLocationMissing = false
        locating = Task {
            do {
                let found = try await model.finder.currentLocation()
                guard !Task.isCancelled else { return }
                model.isLocationDenied = false
                showsUser = true
                move = MapMove(target: .user(found))
            } catch {
                guard !Task.isCancelled else { return }
                model.isLocationDenied = error as? PlaceError == .denied
                isLocationMissing = !model.isLocationDenied
            }
            locating = nil
        }
    }

    private func hideUser() {
        locating?.cancel()
        locating = nil
        showsUser = false
    }
}

struct MapRequest: Hashable, Sendable {
    let snapshot: EventSnapshot?
    let filter: EventFilter
    let places: [SavedPlace]
    let today: Day

    func grouping() async -> MapGrouping {
        MapGrouping(
            events: EventFeed.upcoming(snapshot?.events ?? [], filter: filter, places: places, today: today)
        )
    }
}

enum MapPeriod: String, CaseIterable, Identifiable {
    case weekend
    case month
    case all

    var id: String { rawValue }

    var period: Period? {
        switch self {
        case .weekend: .weekend
        case .month: .month
        case .all: nil
        }
    }

    func title(_ language: Language) -> String {
        switch self {
        case .weekend: language("今週末", "This weekend")
        case .month: language("今月", "This month")
        case .all: language("すべて", "All")
        }
    }
}

struct PeriodBar: View {
    @Environment(\.language) private var language
    @Binding var period: MapPeriod

    var body: some View {
        HStack(spacing: 2) {
            ForEach(MapPeriod.allCases) { option in
                let isOn = option == period
                Button {
                    period = option
                } label: {
                    Text(option.title(language)).font(.footnote.weight(.bold))
                        .multilineTextAlignment(.center).minimumScaleFactor(0.6).padding(4)
                        .foregroundStyle(isOn ? Color.onInk : Color.ink)
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .background(isOn ? Color.ink : Color.clear, in: .rect(cornerRadius: 10))
                        .contentShape(.rect)
                }
                .buttonStyle(PressableStyle())
                .accessibilityAddTraits(isOn ? .isSelected : [])
            }
        }
        .padding(4)
        .background(Color.surface, in: .rect(cornerRadius: 14))
        .dynamicTypeSize(...DynamicTypeSize.accessibility2)
    }
}
