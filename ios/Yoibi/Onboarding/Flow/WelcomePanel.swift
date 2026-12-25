import SwiftUI

struct WelcomePanel: View {
    let model: OnboardingModel
    let onStart: () -> Void

    @ScaledMetric(relativeTo: .title) private var titleSize = 26

    private static let icons = ["torii", "question", "check"]

    var body: some View {
        VStack(spacing: 16) {
            BrandMark()
            Text(model.copy.title)
                .font(.system(size: titleSize, weight: .black))
                .lineSpacing(6)
                .multilineTextAlignment(.center)
                .accessibilityAddTraits(.isHeader)
            VStack(alignment: .leading, spacing: 10) {
                ForEach(Self.icons.indices, id: \.self) { index in
                    HStack(spacing: 12) {
                        DrawnIcon(name: Self.icons[index], size: 22, delay: 0.35 + Double(index) * 0.2)
                            .frame(width: 36, height: 36)
                            .background(Palette.soft, in: .circle)
                        Text(model.copy.points[index]).font(.subheadline)
                    }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Spacer(minLength: 8)
            Button(model.copy.start, action: onStart)
                .buttonStyle(MainButtonStyle())
                .accessibilityIdentifier("onboarding.start")
                .onGeometryChange(for: CGPoint.self) { proxy in
                    let frame = proxy.frame(in: .named(OnboardingView.space))
                    return CGPoint(x: frame.midX, y: frame.midY)
                } action: { centre in
                    let scale = OnboardingView.scale(of: centre.x * 2)
                    model.startCentre = CGPoint(x: centre.x / scale, y: centre.y / scale)
                }
        }
        .padding(EdgeInsets(top: 18, leading: 24, bottom: 34, trailing: 24))
    }
}

enum Palette {
    static let page = Ink(0xF2F5F9).color()
    static let soft = Ink(0xE4E9F1).color()
    static let quiet = Ink(0x4A5369).color()
    static let line = Ink(0xD3DAE6).color()
}

struct MainButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline)
            .foregroundStyle(Palette.page)
            .frame(maxWidth: .infinity, minHeight: 50)
            .background(Ink.night.color(), in: .rect(cornerRadius: 16))
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.snappy(duration: 0.16), value: configuration.isPressed)
    }
}

struct SoftButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline)
            .frame(maxWidth: .infinity, minHeight: 50)
            .background(Palette.soft, in: .rect(cornerRadius: 16))
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.snappy(duration: 0.16), value: configuration.isPressed)
    }
}

struct LanguageSwitch: View {
    @Binding var language: OnboardingLanguage
    @Namespace private var thumb

    var body: some View {
        HStack(spacing: 0) {
            option(.japanese, "日本語")
            option(.english, "English")
        }
        .padding(2)
        .background(Palette.soft, in: .rect(cornerRadius: 12))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: "言語 / Language"))
    }

    private func option(_ choice: OnboardingLanguage, _ name: String) -> some View {
        Button {
            withAnimation(.spring(duration: 0.34, bounce: 0.25)) {
                language = choice
            }
        } label: {
            Text(verbatim: name)
                .font(.system(size: 13, weight: .bold))
                .foregroundStyle(Ink.night.color())
                .frame(minWidth: 88, minHeight: 44)
                .background {
                    if language == choice {
                        RoundedRectangle(cornerRadius: 10).fill(.white).matchedGeometryEffect(id: "thumb", in: thumb)
                    }
                }
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(language == choice ? .isSelected : [])
        .accessibilityIdentifier("onboarding.language.\(choice.rawValue)")
    }
}
