import SwiftUI
import YoibiCore

struct PlacesPage: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @State private var editing: PlaceSlot?
    @State private var isLocating = false
    @State private var problem: PlaceError?

    var body: some View {
        PageScaffold(title: language("場所", "Places")) {
            RowGroup { ForEach(PlaceSlot.allCases) { row($0) } }
            Button(action: locate) {
                IconLabel(icon: .locate, text: locateTitle)
            }
            .buttonStyle(SecondaryButtonStyle()).disabled(isLocating)
            if let problem { LocationProblem(problem: problem) }
            Text(language("場所はこのiPhoneに保存されます", "Your places are saved on this iPhone"))
                .font(.footnote).foregroundStyle(Color.inkSecondary)
        }
        .sheet(item: $editing) { PlaceEditor(slot: $0) }
        .onAppear {
            if model.options.screen == .editPlace { editing = .second }
            if model.isLocationDenied { problem = .denied }
        }
    }

    private var locateTitle: String {
        isLocating
            ? language("現在地を確認しています", "Finding your location")
            : language("自宅に現在地を使う", "Use current location for home")
    }

    @ViewBuilder private func row(_ slot: PlaceSlot) -> some View {
        let place = model.places.first { $0.slot == slot }
        HStack(spacing: 10) {
            YoibiIcon(YoibiIcon.Name(slot), size: 24)
            VStack(alignment: .leading, spacing: 0) {
                Text(place?.label ?? slot.title(language)).font(.footnote).foregroundStyle(Color.inkSecondary)
                if let place { Text(place.name).font(.body.weight(.bold)) }
            }
            .padding(.vertical, 8)
            .accessibilityElement(children: .combine)
            Spacer(minLength: 0)
            if let place {
                LinkButton(title: language("編集・改名", "Edit or rename")) { editing = slot }
                RowButton(icon: .close, title: language("\(place.name)を削除", "Delete \(place.name)")) {
                    model.places.removeAll { $0.slot == slot }
                }
                MoveHandle(title: place.name) { move(slot, by: $0) }
            } else {
                LinkButton(title: language("追加", "Add")) { editing = slot }
            }
        }
    }

    private func move(_ slot: PlaceSlot, by step: Int) {
        guard let target = PlaceSlot(rawValue: slot.rawValue + step) else { return }
        withAnimation(.snappy) {
            model.places = model.places.map { place in
                var changed = place
                if place.slot == slot { changed.slot = target }
                if place.slot == target { changed.slot = slot }
                return changed
            }
            .sorted { $0.slot.rawValue < $1.slot.rawValue }
        }
    }

    private func locate() {
        isLocating = true
        problem = nil
        Task {
            defer { isLocating = false }
            do {
                model.save(try await model.finder.currentPlace(language: language).saved(in: .home))
                model.isLocationDenied = false
            } catch {
                problem = error as? PlaceError ?? .unavailable
                model.isLocationDenied = problem == .denied
            }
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
