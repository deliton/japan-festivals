import SwiftUI

struct PlaceCard: View {
    let model: OnboardingModel
    let index: Int

    private static let icons = ["home", "second", "third"]

    private var place: OnboardingPlace? { model.places[index] }

    var body: some View {
        VStack(spacing: 8) {
            Button {
                model.openSearch(index)
            } label: {
                row
            }
            .buttonStyle(.plain)
            .accessibilityIdentifier("onboarding.place.\(index)")
            if index == 0, place == nil, !model.isLocationOff {
                locationButton
            }
        }
        .padding(EdgeInsets(top: 12, leading: 14, bottom: 12, trailing: 14))
        .background(.white, in: .rect(cornerRadius: 16))
    }

    private var row: some View {
        HStack(spacing: 12) {
            lead
            VStack(alignment: .leading, spacing: 2) {
                HStack {
                    Text(model.copy.names[index]).font(.footnote)
                    Spacer()
                    if index > 0 {
                        Text(model.copy.rename).font(.caption).underline()
                    }
                }
                .foregroundStyle(Palette.quiet)
                value
            }
        }
        .frame(minHeight: 44)
        .contentShape(.rect)
    }

    private var lead: some View {
        DrawnIcon(name: Self.icons[index], size: 24, delay: 0.24 + Double(index) * 0.11)
            .keyframeAnimator(initialValue: 0.0, trigger: place) { icon, lift in
                icon.offset(y: -5 * lift).scaleEffect(1 + 0.14 * lift)
            } keyframes: { _ in
                SpringKeyframe(1, duration: 0.16, spring: .snappy)
                SpringKeyframe(0, duration: 0.4, spring: .bouncy)
            }
            .onGeometryChange(for: CGPoint.self) { proxy in
                let frame = proxy.frame(in: .named(OnboardingView.space))
                return CGPoint(x: frame.midX, y: frame.midY)
            } action: { centre in
                model.rowCentres[index] = centre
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
                Text(model.copy.hint).font(.subheadline)
            }
            .foregroundStyle(Palette.quiet)
            .transition(.opacity)
        }
    }

    private var locationButton: some View {
        Button(action: model.locate) {
            HStack(spacing: 8) {
                TargetIcon(isSeeking: model.isLocating)
                Text(model.isLocating ? model.copy.locating : model.copy.useLocation)
                    .contentTransition(.opacity)
            }
        }
        .buttonStyle(SoftButtonStyle())
        .disabled(model.isLocating)
        .accessibilityIdentifier("onboarding.useLocation")
    }
}
