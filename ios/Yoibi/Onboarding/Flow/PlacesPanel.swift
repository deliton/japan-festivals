import SwiftUI

struct PlacesPanel: View {
    let model: OnboardingModel

    @ScaledMetric(relativeTo: .title) private var titleSize = 28
    @Environment(\.accessibilityReduceMotion) private var isStill
    @State private var hasArrived = false

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            arriving(0, title)
            if model.isLocationOff {
                LocationOffNotice(copy: model.copy)
                    .transition(.offset(y: -10).combined(with: .opacity))
            }
            ForEach(0..<3, id: \.self) { index in
                arriving(index + 1, PlaceCard(model: model, index: index))
            }
            arriving(4, Text(model.copy.saved).font(.footnote).foregroundStyle(Palette.quiet))
            Spacer(minLength: 8)
            arriving(5, actions)
        }
        .padding(EdgeInsets(top: 12, leading: 16, bottom: 28, trailing: 16))
        .onAppear { hasArrived = true }
    }

    private var title: some View {
        Text(model.copy.question)
            .font(.system(size: titleSize, weight: .black))
            .lineSpacing(6)
            .accessibilityAddTraits(.isHeader)
    }

    private var actions: some View {
        VStack(spacing: 8) {
            Button(model.copy.seeEvents, action: model.finish)
                .buttonStyle(MainButtonStyle())
                .accessibilityIdentifier("onboarding.finish")
            Button(action: model.finish) {
                Text(model.copy.later).font(.headline).frame(maxWidth: .infinity, minHeight: 44)
            }
            .buttonStyle(.plain)
            .accessibilityIdentifier("onboarding.later")
        }
    }

    private var isShown: Bool { isStill || hasArrived }

    private func arriving(_ order: Int, _ content: some View) -> some View {
        content
            .offset(y: isShown ? 0 : 46 + Double(order) * 12)
            .opacity(isShown ? 1 : 0)
            .animation(
                isStill ? nil : .timingCurve(0.2, 0.9, 0.25, 1, duration: 0.62).delay(0.12 + Double(order) * 0.045),
                value: hasArrived
            )
    }
}

struct LocationOffNotice: View {
    let copy: OnboardingCopy

    @Environment(\.openURL) private var openURL

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(copy.locationOff).font(.subheadline).fixedSize(horizontal: false, vertical: true)
            Button {
                if let settings = URL(string: UIApplication.openSettingsURLString) {
                    openURL(settings)
                }
            } label: {
                Text(copy.openSettings).font(.subheadline.bold()).underline().frame(minHeight: 44)
            }
            .buttonStyle(.plain)
            .accessibilityIdentifier("onboarding.openSettings")
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(EdgeInsets(top: 12, leading: 14, bottom: 12, trailing: 14))
        .background(Palette.soft, in: .rect(cornerRadius: 10))
    }
}
