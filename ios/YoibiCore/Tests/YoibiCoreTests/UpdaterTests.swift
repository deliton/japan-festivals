import Foundation
import Testing

@testable import YoibiCore

struct UpdaterTests {
    private struct Published: Downloading {
        var damaged: Set<String> = []
        var edited: Data?

        func manifest(from url: URL) async throws -> Data? {
            #expect(url.absoluteString == "https://example.invalid/data/manifest.json")
            return try edited ?? Data(contentsOf: Self.folder.appendingPathComponent("data/manifest.json"))
        }

        func file(from url: URL) async throws -> Data {
            let name = url.lastPathComponent
            guard !damaged.contains(where: name.hasPrefix) else { return Data([1, 2, 3]) }
            return try Data(contentsOf: Self.folder.appendingPathComponent("data/\(name)"))
        }

        static let folder = Fixture.repository.appendingPathComponent("ios/build/versions")

        static func manifest(_ edit: (inout [String: Any]) -> Void) throws -> Data {
            let data = try Data(contentsOf: folder.appendingPathComponent("data/manifest.json"))
            var content = try #require(try JSONSerialization.jsonObject(with: data) as? [String: Any])
            edit(&content)
            return try JSONSerialization.data(withJSONObject: content)
        }
    }

    private struct Setup {
        let folder: TemporaryFolder
        let files: DatabaseFiles

        init(version: Int = 1) throws {
            folder = try TemporaryFolder()
            let bundled = Published.folder.appendingPathComponent("v\(version).sqlite")
            files = DatabaseFiles(bundled: bundled, folder: folder.file("live"))
            #expect(try files.prepare() == files.live)
        }

        func update(_ server: Published) async throws -> UpdateResult {
            let address = try #require(URL(string: "https://example.invalid"))
            return try await Updater(server: address, files: files, downloads: server).update()
        }
    }

    private static func words(_ url: URL) throws -> [String] {
        let connection = try SQLiteDatabase(url: url)
        try connection.execute("CREATE VIRTUAL TABLE temp.words USING fts5vocab('main', 'event_search', 'col')")
        return try connection.rows("SELECT term || ' ' || col || ' ' || doc || ' ' || cnt FROM temp.words") {
            $0.text(0)
        }
    }

    private static func matches(_ phrase: String, _ url: URL) throws -> [Int] {
        try SQLiteDatabase(url: url).rows(
            "SELECT rowid FROM event_search WHERE event_search MATCH ?", [.text("\"\(phrase)\"")]
        ) { $0.integer(0) }
    }

    @Test func countsTheSameHashAsThePublisher() throws {
        for version in 1...3 {
            let file = Published.folder.appendingPathComponent("v\(version).sqlite")
            #expect(try ContentHash.of(file) == EventDatabase(url: file).version().contentHash)
        }
    }

    @Test func staysWithTheSameData() async throws {
        #expect(try await Setup(version: 3).update(Published()) == .current)
        let newer = try Published.manifest { $0["schema_version"] = 99 }
        let setup = try Setup()
        let before = try ContentHash.of(setup.files.live)
        #expect(try await setup.update(Published(edited: newer)) == .needsNewerApp)
        #expect(try ContentHash.of(setup.files.live) == before)
    }

    @Test func appliesEachPublishedDelta() throws {
        let setup = try Setup()
        let manifest = try JSONDecoder().decode(Manifest.self, from: Published.manifest { _ in })
        for step in manifest.deltas {
            let packed = try Data(contentsOf: Published.folder.appendingPathComponent("data/\(step.file)"))
            try DeltaApplier.apply(try Delta(packed: packed, sha256: step.sha256), to: setup.files.live)
            #expect(try ContentHash.of(setup.files.live) == step.end)
        }
    }

    @Test func followsAChainOfDeltas() async throws {
        let setup = try Setup()
        let generous = try Published.manifest { $0["max_chain_share"] = 100 }
        let server = Published(damaged: ["yoibi-"], edited: generous)
        #expect(try await setup.update(server) == .updated)
        let published = Published.folder.appendingPathComponent("v3.sqlite")
        #expect(try ContentHash.of(setup.files.live) == ContentHash.of(published))
        let missing = try Set(Self.words(published)).symmetricDifference(Self.words(setup.files.live))
        #expect(missing.isEmpty)
        #expect(try Self.matches("試験 験花 花火 火大 大会", setup.files.live) == [9001])
        #expect(try setup.files.prepare() == setup.files.live)
        #expect(try await setup.update(server) == .current)
    }

    @Test func aDamagedDeltaFallsBackToTheWholeFileOnce() async throws {
        let setup = try Setup()
        let generous = try Published.manifest { $0["max_chain_share"] = 100 }
        let broken = Published(damaged: ["delta-", "yoibi-"], edited: generous)
        let before = try ContentHash.of(setup.files.live)
        await #expect(throws: UpdateError.damaged) { try await setup.update(broken) }
        #expect(try ContentHash.of(setup.files.live) == before)
        #expect(!setup.files.refused().isEmpty)
        #expect(try await setup.update(Published(damaged: ["delta-"], edited: generous)) == .updated)
        #expect(try ContentHash.of(setup.files.live) != before)
    }
}

struct DeltaTests {
    @Test func aDeltaThatDoesNotMatchLeavesTheFileAlone() throws {
        let folder = try TemporaryFolder()
        let file = folder.file("sample.sqlite")
        try SampleDatabase.write(to: file)
        let start = try ContentHash.of(file)
        func delta(from first: String, schema: Int, tables: String) throws -> Delta {
            let text =
                #"{"format":2,"schema_version":\#(schema),"from": "\#(first)", "to": "wrong", "tables": \#(tables)}"#
            return try JSONDecoder().decode(Delta.self, from: Data(text.utf8))
        }
        func apply(_ delta: Delta) throws { try DeltaApplier.apply(delta, to: file) }
        let removal = #"{"occurrence": {"columns": [], "upsert": [], "delete": [21]}}"#
        #expect(throws: DeltaError.otherColumns("occurrence")) {
            try apply(delta(from: start, schema: 3, tables: removal))
        }
        #expect(throws: DeltaError.mismatch) { try apply(delta(from: start, schema: 3, tables: "{}")) }
        #expect(throws: DeltaError.otherSchema) { try apply(delta(from: start, schema: 2, tables: "{}")) }
        #expect(throws: DeltaError.otherVersion) { try apply(delta(from: "x", schema: 3, tables: "{}")) }
        let unknown = #"{"secret": {"columns": [], "upsert": [], "delete": []}}"#
        #expect(throws: DeltaError.unknownTable("secret")) { try apply(delta(from: start, schema: 3, tables: unknown)) }
        #expect(throws: DeltaError.damaged) { try Delta(packed: Data([1]), sha256: "00") }
        #expect(try ContentHash.of(file) == start)
        #expect(try EventDatabase(url: file).summaries().count == 2)
    }
}
