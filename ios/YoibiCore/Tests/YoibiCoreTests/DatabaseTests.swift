import Foundation
import Testing

@testable import YoibiCore

struct DatabaseTests {
    private func sample() throws -> (TemporaryFolder, URL) {
        let folder = try TemporaryFolder()
        let file = folder.file("sample.sqlite")
        try SampleDatabase.write(to: file)
        return (folder, file)
    }

    @Test func readsSummariesAndDetails() throws {
        let database = try EventDatabase(url: sample().1)
        let summaries = try database.summaries()
        #expect(summaries.map(\.id) == [11, 21])
        let first = try #require(summaries.first)
        #expect(first.place.coordinate == Coordinate(latitude: 34.65, longitude: 135))
        #expect(first.type == .matsuri)
        #expect(summaries.map(\.reading) == ["みほんじんじゃあきまつり", nil])
        #expect(first.state == .expected)
        #expect(first.place.nameJa == "見本神社")
        #expect(first.place.townJa == "見本町一丁目")
        #expect(first.place.prefectureEn == "Hyogo")
        #expect(first.place.precision == .point)
        #expect(first.photo?.kind == .place)
        #expect(first.photo?.creditLine == "写真提供：見本")
        #expect(first.end?.text == "2027-10-10")
        #expect(try database.version().updatedOn?.text == "2026-12-25")
        let detail = try #require(try database.detail(of: 11))
        #expect(detail.rule?.kind == "weekend_of_nth_sunday")
        #expect(detail.past.map(\.year) == [2026, 2025])
        #expect(detail.stories[.japanese]?.text.about == "見本の文章です。")
        #expect(detail.stories[.japanese]?.credit.origin == .adapted)
        #expect(detail.stories[.japanese]?.credit.sourceName == "見本百科")
        #expect(detail.photos.first?.author == "見本")
        #expect(detail.photos.first?.focus == FocusPoint(horizontal: 0.5, vertical: 0.25))
        #expect(detail.photos.first?.changes == "切り抜き")
        #expect(detail.photos.first?.takenOn?.text == "2024-10-13")
        #expect(detail.facts.map(\.key) == [.stalls])
        #expect(detail.alternative?.lowerBound.text == "2027-10-16")
        #expect(detail.summary.officialURL?.host() == "example.invalid")
        #expect(detail.checkedOn?.text == "2026-12-25")
        #expect(detail.sources.first?.nameJa == "見本市")
        #expect(try database.detail(of: 99) == nil)
        #expect(try database.photoCredits().count == 1)
        #expect(try database.textCredits().map(\.credit.sourceName) == ["見本百科"])
        #expect(try database.allSources().count == 1)
    }

    @Test func theOtherDaysOfAFestivalComeWithIt() throws {
        let file = try sample().1
        #expect(try EventDatabase(url: file).detail(of: 11)?.edition.days.map(\.id) == [11])
        try SampleDatabase.connection(file).execute(
            """
            INSERT INTO occurrence (id, event_id, year, start_date, end_date, month, state, checked_on)
              VALUES (12, 1, 2027, '2027-10-23', '2027-10-23', 10, 'uncertain', '2026-12-25'),
                (13, 1, 2027, '2027-10-02', '2027-10-02', 10, 'confirmed', '2026-12-25'),
                (14, 1, 2026, '2026-10-11', '2026-10-11', 10, 'confirmed', '2026-12-25')
            """
        )
        for opened in [11, 12, 13] {
            let detail = try #require(try EventDatabase(url: file).detail(of: opened))
            #expect(detail.summary.id == opened)
            #expect(detail.edition.days.map(\.id) == [13, 11, 12])
            #expect(detail.edition.days.map(\.state) == [.confirmed, .expected, .uncertain])
            #expect(detail.rule != nil)
            #expect(detail.usualRule == nil)
        }
        let earlier = try #require(try EventDatabase(url: file).detail(of: 14))
        #expect(earlier.edition.days.map(\.id) == [14])
        #expect(earlier.usualRule != nil)
    }

    @Test func theTextsOfThePlaceAndOfTheKindAreRead() throws {
        let database = try EventDatabase(url: sample().1)
        let detail = try #require(try database.detail(of: 11))
        #expect(detail.placeTexts[.japanese]?.history == "見本の由来です。")
        #expect(detail.placeTexts[.english] == nil)
        let kind = try #require(detail.kind)
        #expect(kind.names[.japanese] == "見本の秋祭り")
        let sources = try #require(kind.texts[.japanese]?.sources)
        #expect(TextSource.labels(sources, .japanese) == ["見本百科「秋祭り」", "見本百科「秋祭り」 (2)", "見本市"])
        #expect(TextSource.labels(sources, .english).first == "見本百科, “秋祭り”")
    }

    @Test func everyFestivalOfTheDataHasATextInBothLanguages() throws {
        let database = try EventDatabase(url: Fixture.repository.appendingPathComponent("db/yoibi.sqlite"))
        for summary in try database.summaries() {
            let detail = try #require(try database.detail(of: summary.id))
            #expect(Set(detail.kind?.texts.keys ?? [:].keys) == Set(Language.allCases), "\(summary.id)")
            let texts = [detail.kind?.texts, detail.placeTexts].compactMap { $0 }.flatMap(\.values)
            #expect(texts.allSatisfy { $0.about?.isEmpty == false && !$0.sources.isEmpty }, "\(summary.id)")
        }
    }
}
