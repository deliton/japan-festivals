import SwiftUI

struct FilledButtonStyle: ButtonStyle {
    let fill: Color
    let text: Color

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.body.weight(.bold))
            .multilineTextAlignment(.center)
            .foregroundStyle(text)
            .padding(.horizontal, 20)
            .padding(.vertical, 8)
            .frame(maxWidth: .infinity, minHeight: 50)
            .background(fill, in: .rect(cornerRadius: 16))
            .contentShape(.rect(cornerRadius: 16))
            .opacity(configuration.isPressed ? 0.75 : 1)
    }
}

struct PrimaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        FilledButtonStyle(fill: .ink, text: .onInk).makeBody(configuration: configuration)
    }
}

struct SecondaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        FilledButtonStyle(fill: .sunk, text: .ink).makeBody(configuration: configuration)
    }
}

struct WaitingButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        FilledButtonStyle(fill: .clear, text: .inkSecondary).makeBody(configuration: configuration)
            .overlay {
                RoundedRectangle(cornerRadius: 16)
                    .strokeBorder(Color.inkSecondary, style: StrokeStyle(lineWidth: 1.5, dash: [4, 3]))
            }
    }
}

struct PressableStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.opacity(configuration.isPressed ? 0.7 : 1)
    }
}

struct IconLabel: View {
    let icon: YoibiIcon.Name
    let text: String

    var body: some View {
        HStack(spacing: 8) {
            YoibiIcon(icon, size: 20)
            Text(text)
        }
    }
}

struct RoundIconButton: View {
    let icon: YoibiIcon.Name
    let title: String
    var fill = Color.surface
    var hasDot = false
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            YoibiIcon(icon, size: 22)
                .foregroundStyle(Color.ink)
                .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
                .frame(minWidth: 44, minHeight: 44)
                .background(fill, in: .circle)
                .overlay(alignment: .topTrailing) {
                    if hasDot { Circle().fill(Color.ink).frame(width: 10, height: 10).padding(9) }
                }
                .contentShape(.circle)
        }
        .buttonStyle(PressableStyle())
        .accessibilityLabel(title)
    }
}

struct LinkButton: View {
    let title: String
    var font = Font.footnote
    var color = Color.ink
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(title).font(font).underline().foregroundStyle(color)
                .frame(minWidth: 44, minHeight: 44).contentShape(.rect)
        }
        .buttonStyle(PressableStyle())
    }
}

struct Segments<Value: Hashable & Identifiable>: View {
    let options: [Value]
    @Binding var selection: Value
    var fillsWidth = true
    let title: (Value) -> String

    var body: some View {
        HStack(spacing: 2) {
            ForEach(options) { option in
                let isOn = option == selection
                Button {
                    selection = option
                } label: {
                    Text(title(option)).font(.footnote.weight(.bold)).lineLimit(1).minimumScaleFactor(0.4)
                        .foregroundStyle(isOn ? Color.ink : Color.inkSecondary)
                        .padding(.horizontal, fillsWidth ? 6 : 16).padding(.vertical, 4)
                        .frame(maxWidth: fillsWidth ? .infinity : nil, minHeight: 44)
                        .background(isOn ? Color.surface : Color.clear, in: .rect(cornerRadius: 10))
                        .contentShape(.rect)
                }
                .buttonStyle(PressableStyle())
                .accessibilityAddTraits(isOn ? .isSelected : [])
            }
        }
        .padding(2)
        .background(Color.sunk, in: .rect(cornerRadius: 12))
    }
}

struct ChipButton: View {
    let title: String
    let isOn: Bool
    var offFill = Color.surface
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: 4) {
                if isOn { YoibiIcon(.check, size: 16) }
                Text(title).font(.subheadline.weight(.bold))
            }
            .foregroundStyle(isOn ? Color.onInk : Color.ink)
            .padding(.horizontal, 12).padding(.vertical, 6)
            .frame(minWidth: 44, minHeight: 44)
            .background(isOn ? Color.ink : offFill, in: .capsule)
            .contentShape(.capsule)
        }
        .buttonStyle(PressableStyle())
        .accessibilityAddTraits(isOn ? .isSelected : [])
    }
}
