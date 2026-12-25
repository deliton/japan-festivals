import Foundation

@MainActor
enum Deadline {
    static func answer<Value: Sendable>(
        of work: @escaping @MainActor () async throws -> Value, until limit: @escaping @MainActor () async -> Void
    ) async throws -> Value {
        let (answers, line) = AsyncThrowingStream<Value, any Error>.makeStream()
        let working = Task {
            do {
                line.yield(try await work())
                line.finish()
            } catch {
                line.finish(throwing: error)
            }
        }
        let waiting = Task {
            await limit()
            line.finish(throwing: PlaceError.unavailable)
        }
        defer {
            working.cancel()
            waiting.cancel()
        }
        for try await answer in answers {
            return answer
        }
        throw CancellationError()
    }
}
