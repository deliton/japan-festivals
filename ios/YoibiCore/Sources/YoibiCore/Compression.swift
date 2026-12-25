import Foundation

#if canImport(zlib)
    import zlib
#else
    import CZlib
#endif

public enum CompressionError: Error {
    case damaged
}

public enum Inflate {
    public static func raw(_ data: Data) throws -> Data {
        try unpack(data, windowBits: -15)
    }

    public static func gzip(_ data: Data) throws -> Data {
        try unpack(data, windowBits: 31)
    }

    private static func unpack(_ data: Data, windowBits: Int32) throws -> Data {
        guard !data.isEmpty else { throw CompressionError.damaged }
        var stream = z_stream()
        let opened = inflateInit2_(&stream, windowBits, ZLIB_VERSION, Int32(MemoryLayout<z_stream>.size))
        guard opened == Z_OK else { throw CompressionError.damaged }
        defer { inflateEnd(&stream) }
        var output = Data()
        var chunk = [UInt8](repeating: 0, count: 65_536)
        var input = [UInt8](data)
        let total = input.count
        let status = input.withUnsafeMutableBufferPointer { source -> Int32 in
            stream.next_in = source.baseAddress
            stream.avail_in = UInt32(total)
            var status = Z_OK
            while status == Z_OK {
                let written = chunk.withUnsafeMutableBufferPointer { target -> Int in
                    stream.next_out = target.baseAddress
                    stream.avail_out = UInt32(target.count)
                    status = inflate(&stream, Z_NO_FLUSH)
                    return target.count - Int(stream.avail_out)
                }
                output.append(contentsOf: chunk[0..<written])
                if status == Z_OK, written == 0 { status = Z_BUF_ERROR }
            }
            return status
        }
        guard status == Z_STREAM_END else { throw CompressionError.damaged }
        return output
    }
}
