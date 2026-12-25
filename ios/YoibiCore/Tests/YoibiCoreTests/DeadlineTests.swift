import Testing

@testable import YoibiCore

struct DeadlineTests {
    @Test func anAnswerInTimeIsReturned() async throws {
        #expect(try await Deadline.within(.seconds(20)) { 7 } == 7)
    }

    @Test func workThatNeverEndsIsGivenUp() async {
        await #expect(throws: Deadline.Passed.self) {
            try await Deadline.within(.milliseconds(20)) { await withCheckedContinuation { Forgotten.keep($0) } }
        }
    }

    @Test func theErrorOfTheWorkIsKept() async {
        await #expect(throws: Refused.self) {
            try await Deadline.within(.seconds(20)) { throw Refused() }
        }
    }

    @Test func theClockWaitsForTheStart() async throws {
        let start: @Sendable () async throws -> Void = { try await Task.sleep(for: .seconds(20)) }
        let answer = try await Deadline.within(.milliseconds(1), after: start) {
            try await Task.sleep(for: .milliseconds(60))
            return "late"
        }
        #expect(answer == "late")
    }

    @Test func aCancelledWaitEnds() async {
        let wait = Task { try await Deadline.within(.seconds(20)) { try await Task.sleep(for: .seconds(20)) } }
        wait.cancel()
        await #expect(throws: CancellationError.self) { try await wait.value }
    }
}

private struct Refused: Error {}

private enum Forgotten {
    static func keep(_ continuation: CheckedContinuation<Void, Never>) {
        Task {
            try? await Task.sleep(for: .milliseconds(300))
            continuation.resume()
        }
    }
}
