import SwiftUI
import YoibiCore

struct EventPage: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @Environment(\.dismiss) private var dismiss
    @Environment(\.accessibilityReduceMotion) private var reducesMotion
    let occurrence: Int
    @State private var page = UUID()
    @State private var jumps = 0
    @State private var detail: EventDetail?
    @State private var isMissing = false
    @State private var sheet: EventSheet?
    @State private var picture = 0
    @State private var statusBarHeight: CGFloat = 0
    @State private var isPastCover = false

    var body: some View {
        ScreenScroll(jumps: jumps, hidesUnderStatusBar: false) {
            if let detail {
                EventContent(detail: detail, picture: $picture, sheet: $sheet, show: show)
                    .onGeometryChange(for: Bool.self) { [statusBarHeight] area in
                        let page = area.frame(in: .global)
                        return page.minY + page.width * 3 / 4 < statusBarHeight
                    } action: {
                        isPastCover = $0
                    }
            } else if isMissing {
                Text(language("この行事は見つかりませんでした。", "This event could not be found."))
                    .foregroundStyle(Color.ink).padding(16).padding(.top, 140)
            } else {
                Color.sunk.aspectRatio(4 / 3, contentMode: .fit)
            }
        }
        .environment(\.statusBarHeight, statusBarHeight)
        .ignoresSafeArea(edges: .top)
        .background(Color.ground)
        .background(SwipeBack())
        .onGeometryChange(for: CGFloat.self) {
            $0.safeAreaInsets.top
        } action: {
            statusBarHeight = $0
        }
        .overlay(alignment: .top) { StatusBarScrim(isSolid: isPastCover) }
        .overlay(alignment: .topLeading) {
            RoundIconButton(icon: .chevronLeft, title: language("戻る", "Back")) { dismiss() }
                .padding(.leading, 16).padding(.top, 4)
        }
        .task(id: model.snapshot, load)
        .onAppear { model.setNight(isNight, page: page) }
        .onDisappear { model.setNight(false, page: page) }
        .sheet(item: $sheet) { sheet in
            if let detail { EventSheetView(sheet: sheet, detail: detail) }
        }
    }

    private var isNight: Bool { detail?.summary.type == .fireworks }

    private func show(_ index: Int) {
        withAnimation(reducesMotion ? nil : .snappy) { picture = index }
        jumps += 1
    }

    @Sendable private func load() async {
        let found = try? await model.library.detail(of: occurrence)
        guard !Task.isCancelled else { return }
        detail = found
        isMissing = found == nil
        model.setNight(isNight, page: page)
        guard sheet == nil, let screen = model.options.screen else { return }
        switch screen {
        case .basis: sheet = .basis
        case .platinum: sheet = .platinum
        case .send: sheet = .send
        case .report: sheet = detail?.photos.first.map { .report($0) }
        case .pageCredits: sheet = .photos
        default: break
        }
    }
}

struct StatusBarScrim: View {
    let isSolid: Bool

    var body: some View {
        GeometryReader { area in
            LinearGradient(colors: colors, startPoint: .top, endPoint: .bottom)
                .frame(height: area.safeAreaInsets.top + (isSolid ? 0 : 8))
                .ignoresSafeArea(edges: .top)
        }
        .frame(height: 0)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private var colors: [Color] { isSolid ? [.ground, .ground] : [.ground.opacity(0.92), .ground.opacity(0)] }
}

enum EventSheet: Identifiable {
    case basis
    case platinum
    case photos
    case send
    case report(EventPhoto)

    var id: String {
        switch self {
        case .basis: "basis"
        case .platinum: "platinum"
        case .photos: "photos"
        case .send: "send"
        case .report(let photo): "report-\(photo.id)"
        }
    }
}

struct EventSheetView: View {
    let sheet: EventSheet
    let detail: EventDetail

    var body: some View {
        switch sheet {
        case .basis: DateBasisSheet(detail: detail)
        case .platinum: PlatinumSheet(criteria: detail.platinum)
        case .photos: PagePhotosSheet(detail: detail)
        case .send: SendPhotoSheet(event: detail.summary)
        case .report(let photo): ReportPhotoSheet(photo: photo)
        }
    }
}

struct EventContent: View {
    @Environment(AppModel.self) private var model
    let detail: EventDetail
    @Binding var picture: Int
    @Binding var sheet: EventSheet?
    let show: (Int) -> Void

    private var event: EventSummary { detail.summary }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            EventCarousel(detail: detail, selection: $picture, sheet: $sheet)
            VStack(alignment: .leading, spacing: 18) {
                EventTitle(event: event, today: model.today) { sheet = .platinum }
                EventDateBlock(detail: detail, today: model.today) { sheet = .basis }
                if event.state != .cancelled || event.officialURL != nil { EventActions(event: event) }
                EventFacts(detail: detail, today: model.today)
                EventStorySections(detail: detail)
                if model.options.sharesPhotos { SendPhotoCard(type: event.type) { sheet = .send } }
                PastDates(detail: detail)
                UnknownFacts(detail: detail)
                AdSlot(size: .page).padding(.vertical, 2)
                EventSources(detail: detail, today: model.today)
                EventPhotoCredits(detail: detail, show: show, sheet: $sheet)
            }
            .padding(.horizontal, 16).padding(.top, 16).padding(.bottom, 40)
        }
        .foregroundStyle(Color.ink)
    }
}
