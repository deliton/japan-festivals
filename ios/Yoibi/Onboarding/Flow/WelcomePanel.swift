import SwiftUI
import YoibiCore

struct WelcomePanel: View {
    let model: OnboardingModel

    @Environment(\.language) private var language

    var body: some View {
        PanelScaffold(margins: EdgeInsets(top: 18, leading: 24, bottom: 34, trailing: 24)) {
            BrandMark()
            Text(language("近くの祭りと花\u{2060}火が\n見つかる", "Find matsuri and fireworks near you"))
                .font(.zenBlack(26))
                .lineSpacing(4)
                .multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityLabel(language("近くの祭りと花火が見つかる", "Find matsuri and fireworks near you"))
                .accessibilityAddTraits(.isHeader)
            VStack(alignment: .leading, spacing: 10) {
                point(0, "torii", language("近所の祭りから全国の行事まで", "From neighbourhood festivals to national ones"))
                point(1, "question", language("日程が未確認のものは、はっきり分かります", "Unconfirmed dates are clearly marked"))
                point(2, "check", language("アカウントは要りません", "No account needed"))
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        } actions: {
            startButton
        }
    }

    private func point(_ order: Int, _ icon: String, _ text: String) -> some View {
        HStack(spacing: 12) {
            DrawnIcon(name: icon, size: 22, delay: 0.35 + Double(order) * 0.2)
                .frame(width: 36, height: 36)
                .background(Color.sunk, in: .circle)
            Text(text).font(.subheadline)
        }
    }

    private var startButton: some View {
        Button(language("はじめる", "Get started"), action: model.cross)
            .buttonStyle(PrimaryButtonStyle())
            .onGeometryChange(for: CGPoint.self) { proxy in
                let frame = proxy.frame(in: .named(OnboardingView.space))
                return CGPoint(x: frame.midX, y: frame.midY)
            } action: { centre in
                model.startCentre = centre
            }
    }
}
