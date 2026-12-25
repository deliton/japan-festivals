import Foundation

private enum StepKey: String, CodingKey {
    case start = "from"
    case end = "to"
    case file
    case bytes
    case sha256
}

public struct Manifest: Decodable, Sendable {
    public struct File: Decodable, Sendable {
        public let file: String
        public let bytes: Int
        public let sha256: String
    }

    public struct Step: Decodable, Sendable {
        public let start: String
        public let end: String
        public let file: String
        public let bytes: Int
        public let sha256: String

        public init(from decoder: any Decoder) throws {
            let values = try decoder.container(keyedBy: StepKey.self)
            start = try values.decode(String.self, forKey: .start)
            end = try values.decode(String.self, forKey: .end)
            file = try values.decode(String.self, forKey: .file)
            bytes = try values.decode(Int.self, forKey: .bytes)
            sha256 = try values.decode(String.self, forKey: .sha256)
        }
    }

    private enum CodingKeys: String, CodingKey {
        case schema = "schema_version"
        case contentHash = "content_sha256"
        case baseURL = "base_url"
        case full
        case deltas
        case maxChainShare = "max_chain_share"
    }

    public let schema: Int
    public let contentHash: String
    public let baseURL: String
    public let full: File
    public let deltas: [Step]
    public let maxChainShare: Double

    public func plan(from held: DataVersion, refusing refused: Set<String> = []) -> UpdatePlan {
        if held.contentHash == contentHash { return .none }
        guard schema == EventDatabase.schema, held.schema == schema else { return .unsupported }
        guard let chain = chain(from: held.contentHash), refused.isDisjoint(with: chain.map(\.file)) else {
            return .full(full)
        }
        let bytes = chain.reduce(0) { $0 + $1.bytes }
        return Double(bytes) <= Double(full.bytes) * maxChainShare ? .deltas(chain) : .full(full)
    }

    private func chain(from start: String) -> [Step]? {
        var steps: [Step] = []
        var reached = start
        while reached != contentHash {
            guard steps.count < deltas.count, let step = deltas.first(where: { $0.start == reached }) else {
                return nil
            }
            steps.append(step)
            reached = step.end
        }
        return steps
    }
}

public enum UpdatePlan: Sendable {
    case none
    case deltas([Manifest.Step])
    case full(Manifest.File)
    case unsupported
}

public enum UpdateError: Error, Equatable {
    case damaged
    case badAddress
}

public enum UpdateResult: Equatable, Sendable {
    case current
    case updated
    case needsNewerApp
}

public protocol Downloading: Sendable {
    func manifest(from url: URL) async throws -> Data?
    func file(from url: URL) async throws -> Data
}

public struct DatabaseFiles: Sendable {
    public let bundled: URL
    public let folder: URL

    public init(bundled: URL, folder: URL) {
        self.bundled = bundled
        self.folder = folder
    }

    public var live: URL { folder.appendingPathComponent("yoibi.sqlite") }
    var draft: URL { folder.appendingPathComponent("yoibi-draft.sqlite") }
    private var refusals: URL { folder.appendingPathComponent("refused.txt") }
    private var origin: URL { folder.appendingPathComponent("bundled.txt") }

    public func prepare() throws -> URL {
        let files = FileManager.default
        try files.createDirectory(at: folder, withIntermediateDirectories: true)
        try? files.removeItem(at: draft)
        let shipped = try EventDatabase(url: bundled).version()
        if isUsable(shipped: shipped) { return live }
        try? files.removeItem(at: live)
        try files.copyItem(at: bundled, to: live)
        try Data(shipped.contentHash.utf8).write(to: origin)
        return live
    }

    private func isUsable(shipped: DataVersion) -> Bool {
        guard let kept = try? EventDatabase(url: live).version(), kept.schema == shipped.schema else { return false }
        let copied = (try? Data(contentsOf: origin)).map { String(bytes: $0, encoding: .utf8) }
        if copied == shipped.contentHash { return true }
        guard let mine = kept.updatedOn, let theirs = shipped.updatedOn else { return false }
        return mine > theirs
    }

    func refused() -> Set<String> {
        let text = (try? Data(contentsOf: refusals)).flatMap { String(bytes: $0, encoding: .utf8) } ?? ""
        return Set(text.split(separator: "\n").map(String.init))
    }

    func refuse(_ steps: [Manifest.Step]) {
        let names = refused().union(steps.map(\.file)).sorted().suffix(100)
        try? Data(names.joined(separator: "\n").utf8).write(to: refusals)
    }

    func startDraft(copyingLive: Bool) throws {
        try? FileManager.default.removeItem(at: draft)
        if copyingLive { try FileManager.default.copyItem(at: live, to: draft) }
    }

    func keepDraft() throws {
        guard rename(draft.path, live.path) == 0 else { throw UpdateError.damaged }
    }
}

public struct Updater: Sendable {
    public let server: URL
    public let files: DatabaseFiles
    public let downloads: any Downloading

    public init(server: URL, files: DatabaseFiles, downloads: any Downloading) {
        self.server = server
        self.files = files
        self.downloads = downloads
    }

    public func update() async throws -> UpdateResult {
        let address = server.appendingPathComponent("data/manifest.json")
        guard let answer = try await downloads.manifest(from: address) else { return .current }
        let manifest = try JSONDecoder().decode(Manifest.self, from: answer)
        switch manifest.plan(from: try EventDatabase(url: files.live).version(), refusing: files.refused()) {
        case .none: return .current
        case .unsupported: return .needsNewerApp
        case .deltas(let steps):
            if try await !follow(steps, manifest) { try await replaceAll(with: manifest.full, manifest) }
        case .full(let file): try await replaceAll(with: file, manifest)
        }
        try files.keepDraft()
        return .updated
    }

    private func follow(_ steps: [Manifest.Step], _ manifest: Manifest) async throws -> Bool {
        do {
            try await apply(steps, manifest)
            return true
        } catch {
            try Task.checkCancellation()
            if !(error is URLError) { files.refuse(steps) }
            return false
        }
    }

    private func apply(_ steps: [Manifest.Step], _ manifest: Manifest) async throws {
        try files.startDraft(copyingLive: true)
        for step in steps {
            let packed = try await download(step.file, manifest)
            try DeltaApplier.apply(try Delta(packed: packed, sha256: step.sha256), to: files.draft)
        }
        guard try EventDatabase(url: files.draft).version().contentHash == manifest.contentHash else {
            throw UpdateError.damaged
        }
    }

    private func replaceAll(with file: Manifest.File, _ manifest: Manifest) async throws {
        let packed = try await download(file.file, manifest)
        guard Digest.hex(of: packed) == file.sha256 else { throw UpdateError.damaged }
        try files.startDraft(copyingLive: false)
        try Inflate.gzip(packed).write(to: files.draft)
        guard try ContentHash.of(files.draft) == manifest.contentHash,
            try EventDatabase(url: files.draft).version().contentHash == manifest.contentHash
        else { throw UpdateError.damaged }
    }

    private func download(_ name: String, _ manifest: Manifest) async throws -> Data {
        guard !name.contains("/"), let base = URL(string: manifest.baseURL, relativeTo: server) else {
            throw UpdateError.badAddress
        }
        return try await downloads.file(from: base.appendingPathComponent(name).absoluteURL)
    }
}
