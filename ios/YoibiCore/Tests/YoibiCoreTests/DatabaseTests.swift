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
        #expect(first.photo?.kind == .place)
        #expect(first.end?.text == "2027-10-10")
        #expect(try database.version().updatedOn?.text == "2026-12-25")
        let detail = try #require(try database.detail(of: 1, on: Fixture.today))
        #expect(detail.rule?.kind == "weekend_of_nth_sunday")
        #expect(detail.past.map(\.year) == [2026, 2025])
        #expect(detail.stories[.japanese]?.about == "見本の文章です。")
        #expect(detail.photos.first?.author == "見本")
        #expect(detail.sources.first?.nameJa == "見本市")
        #expect(try database.detail(of: 99, on: Fixture.today) == nil)
        #expect(try database.photoCredits().count == 1)
        #expect(try database.allSources().count == 1)
    }

    @Test func appliesADeltaAndKeepsSearchInStep() throws {
        let (_, file) = try sample()
        let database = try SampleDatabase.connection(file)
        let start = try ContentHash.of(database)
        let (folder, other) = try sample()
        let changed = try SampleDatabase.connection(other)
        try changed.execute("UPDATE event SET name_ja = '新しい名前 花火' WHERE id = 1; DELETE FROM occurrence WHERE id = 21;")
        let end = try ContentHash.of(changed)
        let packed = try SampleDatabase.delta(from: start, to: end)
        #expect(throws: DeltaError.damaged) { try Delta(packed: packed, sha256: "00") }
        let delta = try Delta(packed: packed, sha256: Digest.hex(of: packed))
        try DeltaApplier.apply(delta, to: file)
        let result = try EventDatabase(url: file)
        #expect(try result.version().contentHash == end)
        #expect(try result.search("新しい") == [1])
        #expect(try result.summaries().map(\.id) == [11])
        #expect(throws: DeltaError.otherVersion) { try DeltaApplier.apply(delta, to: file) }
        withExtendedLifetime(folder) {}
    }

    @Test func aDeltaThatDoesNotMatchLeavesTheFileAlone() throws {
        let (_, file) = try sample()
        let start = try ContentHash.of(file)
        let packed = try SampleDatabase.delta(from: start, to: "wrong")
        let delta = try Delta(packed: packed, sha256: Digest.hex(of: packed))
        #expect(throws: DeltaError.mismatch) { try DeltaApplier.apply(delta, to: file) }
        #expect(try ContentHash.of(file) == start)
        #expect(try EventDatabase(url: file).summaries().count == 2)
    }
}

struct UpdaterTests {
    private struct Server: Downloading {
        let manifest: Data?
        let files: [String: Data]

        func manifest(from url: URL) async throws -> Data? {
            #expect(url.absoluteString == "https://example.invalid/data/manifest.json")
            return manifest
        }

        func file(from url: URL) async throws -> Data {
            guard let data = files[url.absoluteString] else { throw UpdateError.badAddress }
            return data
        }
    }

    private struct Setup {
        let folder: TemporaryFolder
        let files: DatabaseFiles

        init() throws {
            folder = try TemporaryFolder()
            let bundled = folder.file("bundled.sqlite")
            try SampleDatabase.write(to: bundled)
            files = DatabaseFiles(bundled: bundled, folder: folder.file("live"))
            #expect(try files.prepare() == files.live)
        }

        func updater(_ server: Server) throws -> Updater {
            Updater(server: try #require(URL(string: "https://example.invalid")), files: files, downloads: server)
        }

        func manifest(to end: String, deltas: [[String: Any]] = [], schema: Int = 1) throws -> Data {
            try JSONSerialization.data(withJSONObject: [
                "format": 2, "schema_version": schema, "content_sha256": end, "base_url": "/data/",
                "max_chain_share": 0.3, "deltas": deltas,
                "full": ["file": "full.sqlite.gz", "bytes": 1_000_000, "sha256": "none"],
            ])
        }
    }

    @Test func staysWithTheSameData() async throws {
        let setup = try Setup()
        let hash = try ContentHash.of(setup.files.live)
        let same = Server(manifest: try setup.manifest(to: hash), files: [:])
        #expect(try await setup.updater(same).update() == .current)
        #expect(try await setup.updater(Server(manifest: nil, files: [:])).update() == .current)
        let newer = Server(manifest: try setup.manifest(to: "x", schema: 99), files: [:])
        #expect(try await setup.updater(newer).update() == .needsNewerApp)
    }

    @Test func followsAChainOfDeltas() async throws {
        let setup = try Setup()
        let start = try ContentHash.of(setup.files.live)
        let changed = setup.folder.file("changed.sqlite")
        try SampleDatabase.write(to: changed)
        try SampleDatabase.connection(changed).execute(
            "UPDATE event SET name_ja = '新しい名前 花火' WHERE id = 1; DELETE FROM occurrence WHERE id = 21;"
        )
        let end = try ContentHash.of(changed)
        let packed = try SampleDatabase.delta(from: start, to: end)
        let step: [String: Any] = [
            "from": start, "to": end, "file": "d.json.gz", "bytes": packed.count, "sha256": Digest.hex(of: packed),
        ]
        let server = Server(
            manifest: try setup.manifest(to: end, deltas: [step]),
            files: ["https://example.invalid/data/d.json.gz": packed]
        )
        #expect(try await setup.updater(server).update() == .updated)
        #expect(try ContentHash.of(setup.files.live) == end)
        #expect(try setup.files.prepare() == setup.files.live)
        #expect(try ContentHash.of(setup.files.live) == end)
    }

    @Test func aDamagedDownloadChangesNothing() async throws {
        let setup = try Setup()
        let before = try ContentHash.of(setup.files.live)
        let server = Server(
            manifest: try setup.manifest(to: "other"),
            files: ["https://example.invalid/data/full.sqlite.gz": Data([1, 2, 3])]
        )
        await #expect(throws: UpdateError.damaged) { try await setup.updater(server).update() }
        #expect(try ContentHash.of(setup.files.live) == before)
    }
}
