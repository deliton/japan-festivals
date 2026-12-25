import Foundation
import YoibiCore

struct EventSnapshot: Hashable, Sendable {
    let revision: Int
    let events: [EventSummary]
    let version: DataVersion

    static func == (left: EventSnapshot, right: EventSnapshot) -> Bool { left.revision == right.revision }

    func hash(into hasher: inout Hasher) { hasher.combine(revision) }
}

actor EventLibrary {
    enum Failure: Error {
        case missingDatabase
    }

    private var files: DatabaseFiles?
    private var database: EventDatabase?
    private var revision = 0

    func load() throws -> EventSnapshot {
        let database = try open()
        revision += 1
        return EventSnapshot(revision: revision, events: try database.summaries(), version: try database.version())
    }

    func detail(of occurrence: Int) throws -> EventDetail? {
        try open().detail(of: occurrence)
    }

    func photoCredits() throws -> [PhotoCredit] {
        try open().photoCredits()
    }

    func textCredits() throws -> [TextCredit] {
        try open().textCredits()
    }

    func sources() throws -> [EventSource] {
        try open().allSources()
    }

    func update(from server: URL) async throws -> UpdateResult {
        let result = try await Updater(server: server, files: try locate(), downloads: Downloads()).update()
        if result == .updated { database = nil }
        return result
    }

    private func open() throws -> EventDatabase {
        if let database { return database }
        let opened = try EventDatabase(url: AppConfiguration.otherDatabase ?? locate().prepare())
        database = opened
        return opened
    }

    private func locate() throws -> DatabaseFiles {
        if let files { return files }
        guard let bundled = Bundle.main.url(forResource: "yoibi", withExtension: "sqlite") else {
            throw Failure.missingDatabase
        }
        let support = try FileManager.default.url(
            for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true
        )
        let found = DatabaseFiles(bundled: bundled, folder: support.appendingPathComponent("Events", isDirectory: true))
        files = found
        return found
    }
}

struct Downloads: Downloading {
    func manifest(from url: URL) async throws -> Data? {
        try await fetch(URLRequest(url: url, cachePolicy: .reloadRevalidatingCacheData, timeoutInterval: 20))
    }

    func file(from url: URL) async throws -> Data {
        try await fetch(URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 120))
    }

    private func fetch(_ request: URLRequest) async throws -> Data {
        let (data, response) = try await URLSession.shared.data(for: request)
        guard let answer = response as? HTTPURLResponse, answer.statusCode == 200 else {
            throw URLError(.badServerResponse)
        }
        return data
    }
}
