import SwiftUI
import YoibiCore

struct SaveChipSheet: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @Environment(\.dismiss) private var dismiss
    let filter: EventFilter
    @State private var name = ""

    var body: some View {
        SheetScaffold(title: language("この条件を保存", "Save this filter")) {
            NameField(title: language("チップの名前", "Chip name"), text: $name)
            Text("\(FilterSummary(language: language).text(filter))\(limits)").font(.footnote).lineSpacing(3)
                .foregroundStyle(Color.inkSecondary)
            Button(language("保存", "Save"), action: save)
                .buttonStyle(PrimaryButtonStyle())
                .disabled(model.chips.count >= FilterChip.limit)
        }
        .presentationDetents([.medium, .large])
    }

    private var limits: String {
        language(
            "。チップは\(FilterChip.limit)つまでです（今は\(model.chips.count)つ）。",
            ". Up to \(FilterChip.limit) chips (\(model.chips.count) now)."
        )
    }

    private func save() {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        let chip = FilterChip(name: trimmed.isEmpty ? nil : String(trimmed.prefix(20)), filter: filter)
        model.chips.append(chip)
        model.filter.clear()
        model.filter.toggle(chip)
        dismiss()
    }
}

struct FilterSummary {
    let language: Language

    func text(_ filter: EventFilter) -> String {
        [period(filter), types(filter), place(filter)].compactMap { $0 }.joined(separator: language("・", ", "))
    }

    private func period(_ filter: EventFilter) -> String? {
        filter.period == .any ? nil : filter.period.title(language)
    }

    private func types(_ filter: EventFilter) -> String {
        EventType.allCases.filter { filter.types.contains($0) }.map { $0.name(language) }
            .joined(separator: language("と", " and "))
    }

    private func place(_ filter: EventFilter) -> String {
        guard let places = filter.places else { return language("全国", "all Japan") }
        return language(
            "\(places.count)か所から\(filter.radius)km",
            "within \(filter.radius) km of \(places.count == 1 ? "1 place" : "\(places.count) places")"
        )
    }
}

struct NameField: View {
    let title: String
    @Binding var text: String

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title).font(.footnote).accessibilityHidden(true)
            TextField("", text: $text)
                .textInputAutocapitalization(.never)
                .padding(.horizontal, 12).frame(minHeight: 44)
                .overlay { RoundedRectangle(cornerRadius: 10).strokeBorder(Color.ink, lineWidth: 2) }
                .accessibilityLabel(title)
        }
    }
}

struct ChipsPage: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @State private var renaming: FilterChip?
    @State private var name = ""

    var body: some View {
        PageScaffold(title: language("チップを編集", "Edit chips")) {
            if !model.chips.isEmpty { rows }
            Text(limits).font(.footnote).foregroundStyle(Color.inkSecondary)
            if !missingPresets.isEmpty {
                Button(language("最初のチップを戻す", "Bring back the original chips"), action: restore)
                    .buttonStyle(SecondaryButtonStyle())
            }
        }
        .alert(language("名前を変更", "Rename"), isPresented: isRenaming, presenting: renaming) { chip in
            TextField(chip.title(language), text: $name)
            Button(language("保存", "Save")) { rename(chip) }
            Button(language("キャンセル", "Cancel"), role: .cancel) {}
        }
    }

    private var rows: some View {
        RowGroup {
            ForEach(model.chips) { chip in
                HStack(spacing: 10) {
                    RowButton(
                        icon: .cancelled,
                        title: language("\(chip.title(language))を削除", "Delete \(chip.title(language))")
                    ) {
                        delete(chip)
                    }
                    Text(chip.title(language))
                    Spacer(minLength: 0)
                    LinkButton(title: language("名前を変更", "Rename")) {
                        name = chip.title(language)
                        renaming = chip
                    }
                    MoveHandle(title: chip.title(language)) { move(chip, by: $0) }
                }
            }
        }
    }

    private var isRenaming: Binding<Bool> {
        Binding {
            renaming != nil
        } set: {
            if !$0 { renaming = nil }
        }
    }

    private var limits: String {
        language(
            "\(FilterChip.limit)つまで保存できます（今は\(model.chips.count)つ）。",
            "You can keep up to \(FilterChip.limit) (\(model.chips.count) now)."
        )
    }

    private var missingPresets: [FilterChip] {
        FilterChip.defaults().filter { preset in !model.chips.contains { $0.preset == preset.preset } }
    }

    private func restore() {
        model.chips = Array((model.chips + missingPresets).prefix(FilterChip.limit))
    }

    private func delete(_ chip: FilterChip) {
        if model.filter.active.contains(chip.id) { model.filter.toggle(chip) }
        model.chips.removeAll { $0.id == chip.id }
    }

    private func rename(_ chip: FilterChip) {
        guard let index = model.chips.firstIndex(where: { $0.id == chip.id }) else { return }
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        model.chips[index].name = trimmed.isEmpty ? nil : String(trimmed.prefix(20))
    }

    private func move(_ chip: FilterChip, by step: Int) {
        guard let index = model.chips.firstIndex(where: { $0.id == chip.id }) else { return }
        let target = min(max(index + step, 0), model.chips.count - 1)
        withAnimation(.snappy) { model.chips.insert(model.chips.remove(at: index), at: target) }
    }
}

struct RowButton: View {
    let icon: YoibiIcon.Name
    let title: String
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            YoibiIcon(icon, size: 22).foregroundStyle(Color.ink).frame(minWidth: 44, minHeight: 44).contentShape(.rect)
        }
        .buttonStyle(PressableStyle())
        .accessibilityLabel(title)
    }
}

struct MoveHandle: View {
    @Environment(\.language) private var language
    @State private var moved = 0
    let title: String
    let move: (Int) -> Void

    var body: some View {
        YoibiIcon(.handle, size: 22).foregroundStyle(Color.ink).frame(minWidth: 32, minHeight: 44).contentShape(.rect)
            .gesture(
                DragGesture(minimumDistance: 4, coordinateSpace: .global)
                    .onChanged { drag in
                        let steps = Int((drag.translation.height / 53).rounded())
                        if steps != moved { move(steps - moved) }
                        moved = steps
                    }
                    .onEnded { _ in moved = 0 }
            )
            .accessibilityElement()
            .accessibilityLabel(language("\(title)の順番", "Order of \(title)"))
            .accessibilityAdjustableAction { move($0 == .increment ? 1 : -1) }
    }
}
