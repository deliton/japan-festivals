import SwiftUI
import YoibiCore

struct ReportPhotoSheet: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @Environment(\.dismiss) private var dismiss
    let photo: EventPhoto
    @State private var reason: PhotoReport?
    @State private var isSent = false
    @State private var hasFailed = false

    var body: some View {
        SheetScaffold(title: language("この写真を報告", "Report this photo")) {
            if isSent {
                Text(language("報告を受け付けました。確認します。", "Thank you. We will look at it.")).bold()
                    .frame(maxWidth: .infinity).padding(.vertical, 24)
                Button(language("閉じる", "Close")) { dismiss() }.buttonStyle(SecondaryButtonStyle())
            } else {
                form
            }
        }
        .presentationDetents([.medium, .large])
    }

    @ViewBuilder private var form: some View {
        HStack(spacing: 12) {
            RemotePhoto(url: photo.url) { Color.sunk }.frame(width: 64, height: 48).clipShape(.rect(cornerRadius: 8))
                .accessibilityHidden(true)
            Text(photo.title(language)).font(.footnote)
        }
        VStack(alignment: .leading, spacing: 0) {
            Text(language("理由", "Reason")).font(.footnote.weight(.bold))
            ForEach(PhotoReport.allCases) { row($0) }
        }
        if hasFailed {
            Notice(text: language("接続できません。もう一度お試しください。", "No connection. Please try again."))
        }
        Button(language("報告する", "Report"), action: send).buttonStyle(PrimaryButtonStyle())
            .disabled(reason == nil).opacity(reason == nil ? 0.5 : 1)
    }

    private func row(_ option: PhotoReport) -> some View {
        Button {
            reason = option
        } label: {
            HStack(spacing: 10) {
                Circle().strokeBorder(reason == option ? Color.ink : Color.inkSecondary, lineWidth: 2)
                    .overlay { if reason == option { Circle().fill(Color.ink).padding(5) } }
                    .frame(width: 22, height: 22)
                Text(option.title(language)).font(.subheadline).multilineTextAlignment(.leading)
            }
            .foregroundStyle(Color.ink)
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading).contentShape(.rect)
        }
        .buttonStyle(PressableStyle())
        .accessibilityAddTraits(reason == option ? .isSelected : [])
    }

    private func send() {
        guard let reason else { return }
        Task {
            do {
                try await model.sharing.report(photo.id, reason: reason)
                isSent = true
            } catch {
                hasFailed = true
            }
        }
    }
}

extension PhotoReport {
    func title(_ language: Language) -> String {
        switch self {
        case .wrongEvent: language("この行事の写真ではありません", "This is not a photo of this event")
        case .showsMe: language("自分が写っています", "I am in this photo")
        case .copyright: language("著作権の問題があります", "There is a copyright problem")
        }
    }
}
