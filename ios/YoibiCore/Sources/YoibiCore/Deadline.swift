public enum Deadline {
    public struct Passed: Error {}

    public static func within<Answer: Sendable>(
        _ limit: Duration, after start: @escaping @Sendable () async throws -> Void = {},
        _ work: @escaping @Sendable () async throws -> Answer
    ) async throws -> Answer {
        let (answers, sender) = AsyncStream.makeStream(of: Result<Answer, any Error>.self)
        let job = Task {
            do {
                sender.yield(.success(try await work()))
            } catch {
                sender.yield(.failure(error))
            }
        }
        let clock = Task {
            try await start()
            try await Task.sleep(for: limit)
            sender.yield(.failure(Passed()))
        }
        defer {
            clock.cancel()
            job.cancel()
        }
        for await answer in answers { return try answer.get() }
        throw CancellationError()
    }
}
