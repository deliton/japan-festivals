import SwiftUI

struct SearchPanel: View {
    let model: OnboardingModel
    let index: Int

    @State private var text = ""
    @State private var places: [OnboardingPlace] = []
    @FocusState private var isTyping: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            bar
            Text(model.copy.searches[index])
                .font(.footnote.bold())
                .foregroundStyle(Palette.quiet)
                .accessibilityAddTraits(.isHeader)
            ScrollView {
                LazyVStack(spacing: 0) {
                    ForEach(Array(places.enumerated()), id: \.element.id) { order, place in
                        SearchHit(place: place, order: order) {
                            model.choose(place, for: index)
                        }
                    }
                }
            }
            .scrollDismissesKeyboard(.interactively)
        }
        .padding(.horizontal, 16)
        .padding(.top, 10)
        .background(Palette.page.ignoresSafeArea())
        .onAppear { isTyping = true }
        .task(id: text) {
            let found = await model.matches(text)
            guard !Task.isCancelled else { return }
            places = found
        }
    }

    private var bar: some View {
        HStack(spacing: 8) {
            HStack(spacing: 8) {
                LineIcon(name: "search", size: 18)
                TextField(model.copy.searches[index], text: $text)
                    .focused($isTyping)
                    .autocorrectionDisabled()
                    .accessibilityIdentifier("onboarding.search.field")
            }
            .padding(.horizontal, 12)
            .frame(minHeight: 44)
            .background(Palette.soft, in: .rect(cornerRadius: 12))
            Button(action: model.closeSearch) {
                Text(model.copy.cancel).font(.subheadline.bold()).frame(minHeight: 44)
            }
            .buttonStyle(.plain)
            .accessibilityIdentifier("onboarding.search.cancel")
        }
    }
}

private struct SearchHit: View {
    let place: OnboardingPlace
    let order: Int
    let onChoose: () -> Void

    @Environment(\.accessibilityReduceMotion) private var isStill
    @State private var hasArrived = false

    var body: some View {
        Button(action: onChoose) {
            HStack(spacing: 12) {
                LineIcon(name: "pin", size: 22)
                    .offset(y: isShown ? 0 : -9)
                VStack(alignment: .leading, spacing: 0) {
                    Text(place.name).font(.body.bold())
                    Text(place.area).font(.footnote).foregroundStyle(Palette.quiet)
                }
                Spacer()
            }
            .frame(minHeight: 56)
            .contentShape(.rect)
            .overlay(alignment: .bottom) { Palette.line.frame(height: 1) }
        }
        .buttonStyle(.plain)
        .offset(y: isShown ? 0 : 14)
        .opacity(isShown ? 1 : 0)
        .animation(isStill ? nil : .spring(duration: 0.34, bounce: 0.3).delay(Double(order) * 0.032), value: hasArrived)
        .onAppear { hasArrived = true }
        .accessibilityIdentifier("onboarding.search.result.\(order)")
    }

    private var isShown: Bool { isStill || hasArrived }
}
