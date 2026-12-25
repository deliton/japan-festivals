import Foundation

#if canImport(SQLite3)
    import SQLite3
#else
    import CSQLite
#endif

public enum DatabaseError: Error, Equatable {
    case open(String)
    case query(String)
}

public enum SQLiteValue: Hashable, Sendable {
    case null
    case integer(Int64)
    case real(Double)
    case text(String)
    case blob(Data)

    public init(_ text: String?) {
        self = text.map(SQLiteValue.text) ?? .null
    }

    public init(_ number: Int) {
        self = .integer(Int64(number))
    }
}

public struct SQLiteRow {
    fileprivate let statement: OpaquePointer

    public func isNull(_ column: Int32) -> Bool {
        sqlite3_column_type(statement, column) == SQLITE_NULL
    }

    public func text(_ column: Int32) -> String {
        sqlite3_column_text(statement, column).map { String(cString: $0) } ?? ""
    }

    public func optionalText(_ column: Int32) -> String? {
        isNull(column) ? nil : text(column)
    }

    public func integer(_ column: Int32) -> Int {
        Int(sqlite3_column_int64(statement, column))
    }

    public func optionalInteger(_ column: Int32) -> Int? {
        isNull(column) ? nil : integer(column)
    }

    public func real(_ column: Int32) -> Double {
        sqlite3_column_double(statement, column)
    }

    public func optionalReal(_ column: Int32) -> Double? {
        isNull(column) ? nil : real(column)
    }

    public func blob(_ column: Int32) -> Data {
        guard let bytes = sqlite3_column_blob(statement, column) else { return Data() }
        return Data(bytes: bytes, count: Int(sqlite3_column_bytes(statement, column)))
    }

    func withTextBytes(_ column: Int32, _ body: (UnsafeRawBufferPointer) -> Void) {
        guard let bytes = sqlite3_column_text(statement, column) else { return }
        body(UnsafeRawBufferPointer(start: bytes, count: Int(sqlite3_column_bytes(statement, column))))
    }
}

public final class SQLiteDatabase {
    private let handle: OpaquePointer

    public init(url: URL, writable: Bool = false) throws {
        var pointer: OpaquePointer?
        let flags = (writable ? SQLITE_OPEN_READWRITE : SQLITE_OPEN_READONLY) | SQLITE_OPEN_FULLMUTEX
        let status = sqlite3_open_v2(url.path, &pointer, flags, nil)
        guard status == SQLITE_OK, let pointer else {
            sqlite3_close(pointer)
            throw DatabaseError.open(String(cString: sqlite3_errstr(status)))
        }
        handle = pointer
    }

    deinit {
        sqlite3_close(handle)
    }

    public func execute(_ sql: String) throws {
        guard sqlite3_exec(handle, sql, nil, nil, nil) == SQLITE_OK else { throw failure() }
    }

    public func forEach(_ sql: String, _ values: [SQLiteValue] = [], _ body: (SQLiteRow) throws -> Void) throws {
        let statement = try prepare(sql)
        defer { sqlite3_finalize(statement) }
        bind(values, to: statement)
        var status = sqlite3_step(statement)
        while status == SQLITE_ROW {
            try body(SQLiteRow(statement: statement))
            status = sqlite3_step(statement)
        }
        guard status == SQLITE_DONE else { throw failure() }
    }

    public func rows<Row>(
        _ sql: String, _ values: [SQLiteValue] = [], _ transform: (SQLiteRow) throws -> Row
    ) throws -> [Row] {
        var result: [Row] = []
        try forEach(sql, values) { result.append(try transform($0)) }
        return result
    }

    public func first<Row>(
        _ sql: String, _ values: [SQLiteValue] = [], _ transform: (SQLiteRow) throws -> Row
    ) throws -> Row? {
        try rows(sql, values, transform).first
    }

    public func run(_ sql: String, _ values: [SQLiteValue] = []) throws {
        try forEach(sql, values) { _ in }
    }

    public func runMany(_ sql: String, _ sets: [[SQLiteValue]]) throws {
        let statement = try prepare(sql)
        defer { sqlite3_finalize(statement) }
        for values in sets {
            bind(values, to: statement)
            guard sqlite3_step(statement) == SQLITE_DONE else { throw failure() }
            sqlite3_reset(statement)
            sqlite3_clear_bindings(statement)
        }
    }

    private func prepare(_ sql: String) throws -> OpaquePointer {
        var pointer: OpaquePointer?
        guard sqlite3_prepare_v2(handle, sql, -1, &pointer, nil) == SQLITE_OK, let pointer else { throw failure() }
        return pointer
    }

    private func bind(_ values: [SQLiteValue], to statement: OpaquePointer) {
        let transient = unsafeBitCast(-1, to: sqlite3_destructor_type.self)
        for (offset, value) in values.enumerated() {
            let index = Int32(offset + 1)
            switch value {
            case .null: sqlite3_bind_null(statement, index)
            case .integer(let number): sqlite3_bind_int64(statement, index, number)
            case .real(let number): sqlite3_bind_double(statement, index, number)
            case .text(let text): sqlite3_bind_text(statement, index, text, -1, transient)
            case .blob(let data):
                _ = data.withUnsafeBytes { bytes in
                    sqlite3_bind_blob(statement, index, bytes.baseAddress, Int32(bytes.count), transient)
                }
            }
        }
    }

    private func failure() -> DatabaseError {
        .query(String(cString: sqlite3_errmsg(handle)))
    }
}
