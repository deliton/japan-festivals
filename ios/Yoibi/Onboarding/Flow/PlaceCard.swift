import SwiftUI
import YoibiCore

struct PlaceCard: View {
    let model: OnboardingModel
    let slot: PlaceSlot

    @Environment(\.language) private var language
    @Environment(\.isLargeText) private var isLargeText
    @Environment(\.accessibilityReduceMotion) private var isStill
    @State private var isRenaming = false
    @State private var label = ""

    private var place: PlaceResult? { model.places[slot] }

    var body: some View {
        VStack(spacing: 8) {
            Button {
                model.openSearch(slot)
            } label: {
                row
            }
            .buttonStyle(PressableStyle())
            .accessibilityIdentifier("place-\(slot.rawValue)")
            .overlay(alignment: .topTrailing) {
                if !isLargeText { renameButton }
            }
            if isLargeText {
                renameButton.frame(maxWidth: .infinity, alignment: .trailing)
            }
            if slot == .home, place == nil, model.locationProblem != .denied {
                locationButton
            }
        }
        .padding(EdgeInsets(top: 12, leading: 14, bottom: 12, trailing: 14))
        .background(Color.surface, in: .rect(cornerRadius: 16))
        .alert(language("表示する名前", "Name to show"), isPresented: $isRenaming) {
            TextField(language("職場、実家など", "Work, family home"), text: $label)
            Button(language("保存", "Save")) { model.rename(slot, to: label) }
            Button(language("キャンセル", "Cancel"), role: .cancel) {}
        }
    }

    private var row: some View {
        HStack(spacing: 12) {
            lead
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(.footnote).foregroundStyle(Color.inkSecondary)
                    .padding(.trailing, slot == .home || isLargeText ? 0 : 84)
                value
            }
            .multilineTextAlignment(.leading)
            Spacer(minLength: 0)
        }
        .frame(minHeight: 44)
        .contentShape(.rect)
    }

    private var title: String {
        if let label = model.labels[slot] { return label }
        switch slot {
        case .home: return language("自宅", "Home")
        case .second: return place == nil ? language("場所2（任意）", "Place 2 (optional)") : language("場所2", "Place 2")
        case .third: return place == nil ? language("場所3（任意）", "Place 3 (optional)") : language("場所3", "Place 3")
        }
    }

    private var lead: some View {
        DrawnIcon(name: icon, size: 24, delay: 0.13 + Double(slot.rawValue) * 0.11)
            .keyframeAnimator(initialValue: 0.0, trigger: isStill ? nil : place) { icon, lift in
                icon.offset(y: -5 * lift).scaleEffect(1 + 0.14 * lift)
            } keyframes: { _ in
                SpringKeyframe(1, duration: 0.16, spring: .snappy)
                SpringKeyframe(0, duration: 0.4, spring: .bouncy)
            }
            .onGeometryChange(for: CGPoint.self) { proxy in
                let frame = proxy.frame(in: .named(OnboardingView.space))
                return CGPoint(x: frame.midX, y: frame.midY)
            } action: { centre in
                model.rowCentres[slot] = centre
            }
    }

    private var icon: String {
        switch slot {
        case .home: "home"
        case .second: "second"
        case .third: "third"
        }
    }

    @ViewBuilder private var value: some View {
        if let place {
            Text(place.name)
                .font(.subheadline.bold())
                .transition(.offset(y: 12).combined(with: .opacity))
        } else {
            HStack(spacing: 6) {
                LineIcon(name: "search", size: 16)
                Text(language("駅・市区町村・郵便番号", "Station, city or postcode")).font(.subheadline)
            }
            .foregroundStyle(Color.inkSecondary)
            .transition(.opacity)
        }
    }

    @ViewBuilder private var renameButton: some View {
        if slot != .home {
            Button {
                label = model.labels[slot] ?? ""
                isRenaming = true
            } label: {
                Text(language("名前を変更", "Rename"))
                    .font(.caption).underline()
                    .foregroundStyle(Color.inkSecondary)
                    .frame(minWidth: 60, minHeight: 44, alignment: .topTrailing)
                    .contentShape(.rect)
            }
            .buttonStyle(PressableStyle())
            .accessibilityLabel(language("\(title)の名前を変更", "Rename \(title)"))
        }
    }

    private var locationButton: some View {
        Button {
            model.locate(in: language)
        } label: {
            HStack(spacing: 8) {
                TargetIcon(isSeeking: model.isLocating)
                Text(
                    model.isLocating
                        ? language("現在地を確認しています", "Finding your location")
                        : language("現在地を使う", "Use current location")
                )
                .contentTransition(.opacity)
            }
        }
        .buttonStyle(SecondaryButtonStyle())
        .disabled(model.isLocating)
    }
}
