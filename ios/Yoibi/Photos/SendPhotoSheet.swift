import PhotosUI
import SwiftUI
import YoibiCore

struct SendPhotoSheet: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @Environment(\.dismiss) private var dismiss
    let event: EventSummary
    @State private var step = SharingStep.editing
    @State private var picked: [PhotosPickerItem] = []
    @State private var prepared: [PhotosPickerItem: PhotoDraft] = [:]
    @State private var unreadable = 0
    @State private var year = ""
    @State private var credit = ""
    @State private var isMine = false
    @State private var hasNoFaces = false

    var body: some View {
        SheetScaffold(title: language("写真を送る", "Send a photo")) {
            if step == .sent {
                sent
            } else {
                form.disabled(step == .sending)
                notes
                action
            }
        }
        .task(id: picked, load)
    }

    private var drafts: [PhotoDraft] { picked.compactMap { prepared[$0] } }
    private var isPreparing: Bool { drafts.count < picked.count }

    private var sent: some View {
        VStack(spacing: 32) {
            VStack(spacing: 12) {
                YoibiIcon(.confirmed, size: 48).foregroundStyle(Color.confirmed)
                Text(language("確認後に掲載します", "It will appear after we check it")).font(.zenBlack(20))
            }
            .padding(.top, 32)
            Button(language("閉じる", "Close")) { dismiss() }.buttonStyle(SecondaryButtonStyle())
        }
        .frame(maxWidth: .infinity)
    }

    @ViewBuilder private var form: some View {
        Text(EventText(language: language, today: model.today).name(event)).font(.subheadline.weight(.bold))
        VStack(alignment: .leading, spacing: 8) {
            Text(language("写真（\(PhotoDraft.limit)枚まで）", "Photos (up to \(PhotoDraft.limit))")).font(
                .footnote.weight(.bold))
            if !drafts.isEmpty { DraftGrid(drafts: drafts, remove: remove) }
            PhotosPicker(
                language("写真を選ぶ", "Choose photos"), selection: $picked, maxSelectionCount: PhotoDraft.limit,
                matching: .images
            )
            .buttonStyle(SecondaryButtonStyle())
        }
        if isPreparing {
            Text(language("写真を準備しています", "Preparing your photos")).font(.footnote).foregroundStyle(Color.inkSecondary)
        }
        if unreadable > 0 {
            Notice(text: language("読み込めない写真が\(unreadable)枚ありました。", "Photos that could not be read: \(unreadable)."))
        }
        if let index = drafts.firstIndex(where: \.isTooLarge) { Notice(text: tooLarge(index)) }
        FormField(title: language("撮った年", "Year it was taken"), prompt: "", text: $year)
            .keyboardType(.numberPad)
        FormField(
            title: language("クレジットに載せる名前（任意）", "Name to show in the credit (optional)"),
            prompt: language("空欄の場合は「匿名」", "“Anonymous” if left empty"), text: $credit
        )
        ConsentRow(
            text: language("自分で撮った写真で、よいびでの掲載を許可します", "I took these photos and allow Yoibi to show them"), isOn: $isMine
        )
        ConsentRow(
            text: language(
                "人の顔、特に子どもの顔が主な被写体ではありません",
                "Faces of people, above all children, are not the focus of the photo"
            ), isOn: $hasNoFaces
        )
    }

    @ViewBuilder private var notes: some View {
        Text(
            language(
                "すべての写真は、掲載の前に確認します。位置情報は、送る前に削除します。",
                "Every photo is checked before it appears. Location data is removed before sending."
            )
        )
        .font(.footnote).lineSpacing(4).foregroundStyle(Color.inkSecondary)
        if step == .closed {
            Notice(
                text: language(
                    "写真の受け付けは、まだ始まっていません。選んだ写真は送られていません。",
                    "Yoibi does not accept photos yet. Your photos were not sent."
                )
            )
        }
        if step == .failed {
            Image(decorative: "tipped-float").resizable().scaledToFit().frame(maxWidth: 200)
                .frame(maxWidth: .infinity)
            Notice(
                text: language(
                    "接続できません。選んだ写真と入力した内容は残っています。", "No connection. Your photos and details are kept."
                )
            )
        }
    }

    @ViewBuilder private var action: some View {
        switch step {
        case .sending:
            Button(language("送信中です…", "Sending…")) {}.buttonStyle(WaitingButtonStyle()).disabled(true)
        case .closed:
            Button(language("閉じる", "Close")) { dismiss() }.buttonStyle(SecondaryButtonStyle())
        case .failed where canSend:
            Button(language("もう一度送る", "Try again"), action: send).buttonStyle(PrimaryButtonStyle())
        case .editing where canSend:
            Button(language("送る", "Send"), action: send).buttonStyle(PrimaryButtonStyle())
        case .editing, .failed, .sent:
            Button(language("送る", "Send")) {}.buttonStyle(WaitingButtonStyle()).disabled(true)
            Text(
                language("写真を選び、2つの項目にチェックすると送れます。", "Choose a photo and tick both boxes to send.")
            )
            .font(.footnote).foregroundStyle(Color.inkSecondary)
        }
    }

    private var canSend: Bool {
        !drafts.isEmpty && !isPreparing && !drafts.contains(where: \.isTooLarge) && isMine && hasNoFaces
    }

    private func tooLarge(_ index: Int) -> String {
        let megabytes = PhotoDraft.maximumBytes / 1_000_000
        return language(
            "写真\(index + 1)が大きすぎます。\(megabytes)MBまでの写真を選んでください。",
            "Photo \(index + 1) is too large. Choose photos up to \(megabytes) MB."
        )
    }

    private func remove(_ draft: PhotoDraft) {
        guard let item = picked.first(where: { prepared[$0]?.id == draft.id }) else { return }
        picked.removeAll { $0 == item }
        prepared[item] = nil
    }

    @Sendable private func load() async {
        prepared = prepared.filter { picked.contains($0.key) }
        guard isPreparing else { return }
        unreadable = 0
        var failed: Set<PhotosPickerItem> = []
        for item in picked where prepared[item] == nil {
            let draft = await Self.read(item)
            guard !Task.isCancelled else { return }
            if let draft { prepared[item] = draft } else { failed.insert(item) }
        }
        unreadable = failed.count
        picked.removeAll { failed.contains($0) }
    }

    private static func read(_ item: PhotosPickerItem) async -> PhotoDraft? {
        guard let data = try? await item.loadTransferable(type: Data.self) else { return nil }
        return await PhotoDraft.prepare(data)
    }

    private func send() {
        let submission = PhotoSubmission(
            event: event.eventID, photos: drafts.map(\.upload), year: Int(year), credit: credit.isEmpty ? nil : credit
        )
        step = .sending
        Task { await deliver(submission) }
    }

    private func deliver(_ submission: PhotoSubmission) async {
        step = await SharingStep.after { try await model.sharing.send(submission) }
    }
}

struct DraftGrid: View {
    @Environment(\.language) private var language
    let drafts: [PhotoDraft]
    let remove: (PhotoDraft) -> Void

    var body: some View {
        FlowLayout(spacing: 12) {
            ForEach(Array(drafts.enumerated()), id: \.element.id) { index, draft in
                Image(uiImage: draft.preview).resizable().scaledToFill()
                    .frame(width: 96, height: 96).clipShape(.rect(cornerRadius: 10))
                    .accessibilityLabel(language("写真\(index + 1)", "Photo \(index + 1)"))
                    .overlay {
                        if draft.isTooLarge {
                            RoundedRectangle(cornerRadius: 10).strokeBorder(Color.cancelled, lineWidth: 2)
                        }
                    }
                    .overlay(alignment: .topTrailing) { removal(index, draft) }
            }
        }
        .padding(.top, 6)
    }

    private func removal(_ index: Int, _ draft: PhotoDraft) -> some View {
        Button {
            remove(draft)
        } label: {
            YoibiIcon(.closeBold, size: 16).foregroundStyle(Color.onInk).frame(width: 28, height: 28)
                .background(Color.ink, in: .circle)
                .frame(width: 44, height: 44, alignment: .topTrailing).contentShape(.rect)
        }
        .buttonStyle(PressableStyle())
        .offset(x: 6, y: -6)
        .accessibilityLabel(language("写真\(index + 1)を削除", "Remove photo \(index + 1)"))
    }
}

struct Notice: View {
    let text: String

    var body: some View {
        Text(text).font(.footnote.weight(.bold)).lineSpacing(4).foregroundStyle(Color.cancelled)
            .padding(12).frame(maxWidth: .infinity, alignment: .leading)
            .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.cancelled, lineWidth: 1.5) }
    }
}

struct FormField: View {
    let title: String
    let prompt: String
    @Binding var text: String

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title).font(.footnote.weight(.bold)).accessibilityHidden(true)
            TextField(prompt, text: $text)
                .padding(.horizontal, 12).frame(minHeight: 48)
                .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.inkSecondary, lineWidth: 1.5) }
                .accessibilityLabel(title)
        }
    }
}

struct ConsentRow: View {
    let text: String
    @Binding var isOn: Bool

    var body: some View {
        Button {
            isOn.toggle()
        } label: {
            HStack(alignment: .top, spacing: 10) {
                CheckMark(isOn: isOn)
                Text(text).font(.subheadline).lineSpacing(4).multilineTextAlignment(.leading)
            }
            .foregroundStyle(Color.ink)
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .topLeading).contentShape(.rect)
        }
        .buttonStyle(PressableStyle())
        .accessibilityAddTraits(isOn ? .isSelected : [])
    }
}
