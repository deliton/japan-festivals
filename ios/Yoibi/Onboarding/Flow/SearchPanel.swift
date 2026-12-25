import SwiftUI
import YoibiCore

struct SearchPanel: View {
    private struct Query: Equatable {
        let text: String
        let attempt: Int
    }

    let model: OnboardingModel
    let slot: PlaceSlot

    @Environment(\.language) private var language
    @State private var text = ""
    @State private var attempt = 0
    @State private var answer = OnboardingModel.Answer.none
    @State private var answered = ""
    @FocusState private var isTyping: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            bar
            Text(title)
                .font(.footnote.bold())
                .foregroundStyle(Color.inkSecondary)
                .accessibilityAddTraits(.isHeader)
            ScrollView {
                results.frame(maxWidth: .infinity, alignment: .leading)
            }
            .scrollDismissesKeyboard(.interactively)
        }
        .padding(.horizontal, 16)
        .padding(.top, 10)
        .background(Color.ground.ignoresSafeArea())
        .onAppear { isTyping = true }
        .task(id: Query(text: text, attempt: attempt)) {
            expect()
            let found = await model.matches(text, in: language)
            guard !Task.isCancelled else { return }
            answer = found
            answered = text
        }
        .task(id: text) {
            try? await Task.sleep(for: .seconds(1))
            guard !Task.isCancelled, answered != text else { return }
            answer = .searching
        }
    }

    private func expect() {
        guard !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return }
        if case .found(let places) = answer, !places.isEmpty { return }
        answer = .searching
    }

    private var title: String {
        switch slot {
        case .home: language("自宅を検索", "Search for home")
        case .second: language("場所2を検索", "Search for place 2")
        case .third: language("場所3を検索", "Search for place 3")
        }
    }

    @ViewBuilder private var results: some View {
        switch answer {
        case .none:
            Text(language("駅・市区町村・郵便番号", "Station, city or postcode"))
                .font(.subheadline).foregroundStyle(Color.inkSecondary)
        case .searching:
            Text(language("探しています", "Searching"))
                .font(.subheadline).foregroundStyle(Color.inkSecondary)
        case .failed:
            Text(language("検索できませんでした。接続を確認してください。", "Search is not available. Check your connection."))
                .font(.subheadline)
        case .found(let places) where places.isEmpty:
            Text(language("見つかりませんでした。", "Nothing found.")).font(.subheadline)
        case .found(let places):
            LazyVStack(spacing: 0) {
                ForEach(Array(places.enumerated()), id: \.element.id) { order, place in
                    SearchHit(place: place, order: order) {
                        model.choose(place, for: slot)
                    }
                }
            }
        }
    }

    private var bar: some View {
        HStack(spacing: 8) {
            HStack(spacing: 8) {
                YoibiIcon(.search, size: 18)
                TextField(title, text: $text)
                    .focused($isTyping)
                    .autocorrectionDisabled()
                    .submitLabel(.search)
                    .onSubmit { attempt += 1 }
            }
            .padding(.horizontal, 12)
            .frame(minHeight: 44)
            .background(Color.sunk, in: .rect(cornerRadius: 12))
            Button(action: model.closeSearch) {
                Text(language("キャンセル", "Cancel"))
                    .font(.subheadline.bold()).frame(minHeight: 44).contentShape(.rect)
            }
            .buttonStyle(PressableStyle())
        }
    }
}

private struct SearchHit: View {
    let place: PlaceResult
    let order: Int
    let onChoose: () -> Void

    @Environment(\.accessibilityReduceMotion) private var isStill
    @State private var hasArrived = false

    var body: some View {
        Button(action: onChoose) {
            HStack(spacing: 12) {
                YoibiIcon(.pin)
                    .offset(y: isShown ? 0 : -9)
                VStack(alignment: .leading, spacing: 0) {
                    Text(place.name).font(.body.bold())
                    if !place.area.isEmpty {
                        Text(place.area).font(.footnote).foregroundStyle(Color.inkSecondary)
                    }
                }
                .multilineTextAlignment(.leading)
                Spacer(minLength: 0)
            }
            .padding(.vertical, 6)
            .frame(minHeight: 56)
            .contentShape(.rect)
            .overlay(alignment: .bottom) { Color.hairline.frame(height: 1) }
        }
        .buttonStyle(PressableStyle())
        .offset(y: isShown ? 0 : 14)
        .opacity(isShown ? 1 : 0)
        .animation(isStill ? nil : .spring(duration: 0.34, bounce: 0.3).delay(Double(order) * 0.032), value: hasArrived)
        .onAppear { hasArrived = true }
    }

    private var isShown: Bool { isStill || hasArrived }
}
