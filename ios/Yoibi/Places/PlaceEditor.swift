import SwiftUI
import YoibiCore

struct PlaceEditor: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @Environment(\.dismiss) private var dismiss
    let slot: PlaceSlot
    @State private var query = ""
    @State private var label = ""
    @State private var results: [PlaceResult] = []
    @State private var state = SearchState.idle

    enum SearchState {
        case idle
        case searching
        case found
        case failed
    }

    var body: some View {
        SheetScaffold(title: slot.title(language), fitsContent: false) {
            if saved != nil, slot != .home {
                NameField(title: language("表示する名前（任意）", "Name to show (optional)"), text: $label)
                Button(language("保存", "Save"), action: rename).buttonStyle(PrimaryButtonStyle())
            }
            searchField
            outcome
        }
        .onAppear {
            label = saved?.label ?? ""
            if let search = model.options.search { query = search }
        }
        .task(id: query, search)
    }

    private var saved: SavedPlace? { model.places.first { $0.slot == slot } }

    private var searchField: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(language("駅・市区町村・郵便番号", "Station, city or postcode")).font(.footnote).accessibilityHidden(true)
            HStack(spacing: 8) {
                YoibiIcon(.search, size: 20).foregroundStyle(Color.inkSecondary)
                TextField(saved?.name ?? "", text: $query)
                    .textInputAutocapitalization(.never).autocorrectionDisabled()
                    .accessibilityLabel(language("駅・市区町村・郵便番号", "Station, city or postcode"))
            }
            .padding(.horizontal, 12).frame(minHeight: 48)
            .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.inkSecondary, lineWidth: 1.5) }
        }
    }

    @ViewBuilder private var outcome: some View {
        switch state {
        case .idle: EmptyView()
        case .searching where results.isEmpty:
            Text(language("探しています", "Searching")).font(.subheadline).foregroundStyle(Color.inkSecondary)
        case .failed:
            Text(language("検索できませんでした。接続を確認してください。", "Search is not available. Check your connection."))
                .font(.subheadline)
        case .found where results.isEmpty:
            Text(language("見つかりませんでした。", "Nothing found.")).font(.subheadline)
        case .searching, .found:
            VStack(spacing: 0) { ForEach(results) { row($0) } }
        }
    }

    private func row(_ result: PlaceResult) -> some View {
        Button {
            model.save(result.saved(in: slot, label: saved?.label))
            dismiss()
        } label: {
            VStack(alignment: .leading, spacing: 2) {
                Text(result.name).font(.body.weight(.bold))
                Text(result.area).font(.footnote).foregroundStyle(Color.inkSecondary)
            }
            .multilineTextAlignment(.leading).foregroundStyle(Color.ink)
            .padding(.vertical, 8).frame(maxWidth: .infinity, minHeight: 52, alignment: .leading)
            .overlay(alignment: .bottom) { Rectangle().fill(Color.hairline).frame(height: 1) }
            .contentShape(.rect)
        }
        .buttonStyle(PressableStyle())
    }

    @Sendable private func search() async {
        let wanted = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !wanted.isEmpty else {
            results = []
            state = .idle
            return
        }
        state = .searching
        do {
            try await Task.sleep(for: .milliseconds(300))
            let found = try await model.finder.places(matching: wanted, language: language)
            guard !Task.isCancelled else { return }
            results = found
            state = .found
        } catch {
            guard !Task.isCancelled else { return }
            state = .failed
        }
    }

    private func rename() {
        guard var place = saved else { return }
        let trimmed = label.trimmingCharacters(in: .whitespacesAndNewlines)
        place.label = trimmed.isEmpty ? nil : String(trimmed.prefix(20))
        model.save(place)
        dismiss()
    }
}
