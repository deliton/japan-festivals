import Foundation

#if canImport(CryptoKit)
    import CryptoKit

    struct Digest {
        private var hasher = SHA256()

        mutating func update(_ bytes: UnsafeRawBufferPointer) {
            hasher.update(bufferPointer: bytes)
        }

        func hex() -> String {
            hasher.finalize().map { Digest.pair($0) }.joined()
        }
    }
#else
    struct Digest {
        private var state: [UInt32] = [
            0x6a09_e667, 0xbb67_ae85, 0x3c6e_f372, 0xa54f_f53a, 0x510e_527f, 0x9b05_688c, 0x1f83_d9ab, 0x5be0_cd19,
        ]
        private var pending: [UInt8] = []
        private var length: UInt64 = 0

        mutating func update(_ bytes: UnsafeRawBufferPointer) {
            length += UInt64(bytes.count)
            pending.append(contentsOf: bytes)
            var offset = 0
            while pending.count - offset >= 64 {
                process(offset)
                offset += 64
            }
            pending.removeFirst(offset)
        }

        func hex() -> String {
            var copy = self
            let bits = length * 8
            copy.pending.append(0x80)
            while copy.pending.count % 64 != 56 { copy.pending.append(0) }
            copy.pending.append(contentsOf: (0..<8).map { UInt8(truncatingIfNeeded: bits >> (56 - 8 * $0)) })
            for offset in stride(from: 0, to: copy.pending.count, by: 64) { copy.process(offset) }
            return copy.state.flatMap { word in (0..<4).map { UInt8(truncatingIfNeeded: word >> (24 - 8 * $0)) } }
                .map { Digest.pair($0) }.joined()
        }

        private mutating func process(_ offset: Int) {
            var words = [UInt32](repeating: 0, count: 64)
            for index in 0..<16 {
                words[index] = (0..<4).reduce(0) { $0 << 8 | UInt32(pending[offset + index * 4 + $1]) }
            }
            for index in 16..<64 {
                let small = Self.turn(words[index - 15], 7) ^ Self.turn(words[index - 15], 18) ^ words[index - 15] >> 3
                let large = Self.turn(words[index - 2], 17) ^ Self.turn(words[index - 2], 19) ^ words[index - 2] >> 10
                words[index] = words[index - 16] &+ small &+ words[index - 7] &+ large
            }
            var work = state
            for index in 0..<64 {
                let first = Self.turn(work[4], 6) ^ Self.turn(work[4], 11) ^ Self.turn(work[4], 25)
                let choice = (work[4] & work[5]) ^ (~work[4] & work[6])
                let one = work[7] &+ first &+ choice &+ Self.constants[index] &+ words[index]
                let second = Self.turn(work[0], 2) ^ Self.turn(work[0], 13) ^ Self.turn(work[0], 22)
                let two = second &+ ((work[0] & work[1]) ^ (work[0] & work[2]) ^ (work[1] & work[2]))
                work = [one &+ two, work[0], work[1], work[2], work[3] &+ one, work[4], work[5], work[6]]
            }
            state = zip(state, work).map { $0 &+ $1 }
        }

        private static func turn(_ value: UInt32, _ count: UInt32) -> UInt32 {
            value >> count | value << (32 - count)
        }

        private static let constants: [UInt32] = {
            var primes: [Int] = []
            var candidate = 2
            while primes.count < 64 {
                if primes.allSatisfy({ candidate % $0 != 0 }) { primes.append(candidate) }
                candidate += 1
            }
            return primes.map { prime in
                let root = cbrt(Double(prime))
                return UInt32((root - root.rounded(.down)) * 4_294_967_296)
            }
        }()
    }
#endif

extension Digest {
    fileprivate static func pair(_ byte: UInt8) -> String {
        let digits = Array("0123456789abcdef")
        return String([digits[Int(byte >> 4)], digits[Int(byte & 15)]])
    }

    mutating func update(_ text: String) {
        var copy = text
        copy.withUTF8 { update(UnsafeRawBufferPointer($0)) }
    }

    static func hex(of data: Data) -> String {
        var digest = Digest()
        data.withUnsafeBytes { digest.update($0) }
        return digest.hex()
    }
}
