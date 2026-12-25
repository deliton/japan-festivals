import SwiftUI
import YoibiCore

struct PlacesPage: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @Environment(\.isLargeText) private var isLargeText
    @Environment(\.dynamicTypeSize) private var textSize
    @Environment(\.accessibilityReduceMotion) private var reducesMotion
    @State private var editing: PlaceSlot?
    @State private var locating: Task<Void, Never>?
    @State private var rowHeight = MoveHandle.usualRow
    @State private var problem: PlaceError?

    var body: some View {
        PageScaffold(title: language("場所", "Places")) {
            RowGroup { ForEach(PlaceRow.all(model.places)) { row($0) } }
            Button(action: locate) {
                IconLabel(icon: .locate, text: locateTitle)
            }
            .buttonStyle(SecondaryButtonStyle()).disabled(isLocating)
            if let problem { LocationProblem(problem: problem) }
            Text(privacy).font(.footnote).lineSpacing(3).foregroundStyle(Color.inkSecondary)
        }
        .sheet(item: $editing) { PlaceEditor(slot: $0) }
        .onAppear {
            if model.options.screen == .editPlace { editing = .second }
            if model.isLocationDenied { problem = .denied }
        }
        .onChange(of: model.isLocationDenied) { _, isDenied in
            if !isDenied, problem == .denied { problem = nil }
        }
        .onDisappear {
            locating?.cancel()
            locating = nil
        }
    }

    private var isLocating: Bool { locating != nil }

    private var privacy: String {
        language(
            "場所はこのiPhoneに保存されます。場所の名前は、Appleのマップに問い合わせます。よいびには何も送りません。",
            "Your places are saved on this iPhone. Apple Maps is asked for the names of places. "
                + "Nothing is sent to Yoibi."
        )
    }

    private var locateTitle: String {
        isLocating
            ? language("現在地を確認しています", "Finding your location")
            : language("自宅に現在地を使う", "Use current location for home")
    }

    private func row(_ row: PlaceRow) -> some View {
        AdaptiveStack(spacing: isLargeText ? 0 : 10, alignment: .center) {
            HStack(spacing: 10) {
                YoibiIcon(YoibiIcon.Name(row.slot), size: 24)
                VStack(alignment: .leading, spacing: 0) {
                    Text(row.place?.label ?? row.slot.title(language)).font(.footnote)
                        .foregroundStyle(Color.inkSecondary)
                    if let place = row.place { Text(place.name).font(.body.weight(.bold)) }
                }
                .padding(.vertical, 8)
                .accessibilityElement(children: .combine)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            HStack(spacing: 10) { actions(row) }
        }
        .onGeometryChange(for: CGFloat.self) {
            $0.size.height
        } action: {
            rowHeight = max($0 + 1, MoveHandle.usualRow)
        }
    }

    @ViewBuilder private func actions(_ row: PlaceRow) -> some View {
        if let place = row.place {
            LinkButton(title: language("編集・改名", "Edit or rename")) { editing = row.slot }
                .fixedSize(horizontal: textSize <= .large, vertical: false)
            RowButton(icon: .close, title: language("\(place.name)を削除", "Delete \(place.name)")) {
                model.places.removeAll { $0.slot == row.slot }
            }
            MoveHandle(title: place.name, rowHeight: rowHeight) { move(row.id, by: $0) }
        } else {
            LinkButton(title: language("追加", "Add")) { editing = row.slot }
        }
    }

    private func move(_ row: String, by step: Int) {
        withAnimation(reducesMotion ? nil : .snappy) {
            model.places = PlaceRow.moving(row, by: step, in: model.places)
        }
    }

    private var home: SavedPlace? { model.places.first { $0.slot == .home } }

    private func locate() {
        problem = nil
        let before = home
        locating = Task {
            let answer: Result<PlaceResult, any Error>
            do {
                answer = .success(try await model.finder.currentPlace(language: language))
            } catch {
                answer = .failure(error)
            }
            guard !Task.isCancelled else { return }
            locating = nil
            finish(answer, replacing: before)
        }
    }

    private func finish(_ answer: Result<PlaceResult, any Error>, replacing before: SavedPlace?) {
        switch answer {
        case .success(let found):
            model.isLocationDenied = false
            if home == before { model.save(found.saved(in: .home)) }
        case .failure(let error):
            problem = error as? PlaceError ?? .unavailable
            model.isLocationDenied = problem == .denied
        }
    }
}

extension PlaceSlot {
    func title(_ language: Language) -> String {
        switch self {
        case .home: language("自宅", "Home")
        case .second: language("場所2", "Place 2")
        case .third: language("場所3", "Place 3")
        }
    }
}

struct LocationProblem: View {
    @Environment(\.language) private var language
    @Environment(\.openURL) private var openURL
    let problem: PlaceError
    var searches = true

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(text).font(.subheadline).lineSpacing(4)
            if problem == .denied {
                LinkButton(
                    title: language("iOSの設定を開く", "Open iOS Settings"), font: .subheadline.weight(.bold),
                    action: openSettings
                )
            }
        }
        .foregroundStyle(Color.ink)
    }

    private var text: String {
        switch problem {
        case .denied where !searches: language("位置情報がオフです。", "Location is off.")
        case .denied:
            language("位置情報がオフです。駅名や市区町村で探せます。", "Location is off. You can search by station or city.")
        case .unavailable:
            language(
                "現在地を確認できませんでした。駅名や市区町村で探せます。", "Your location could not be found. You can search by station or city.")
        }
    }

    private func openSettings() {
        guard let url = URL(string: UIApplication.openSettingsURLString) else { return }
        openURL(url)
    }
}
