#!/usr/bin/env bash
set -euo pipefail

ios="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
package="$ios/build/core"
mkdir -p "$package" "$ios/build/versions.new"
ln -sfn "$ios/YoibiCore/Sources" "$package/Sources"
ln -sfn "$ios/YoibiCore/Tests" "$package/Tests"
cat > "$package/Package.swift.new" <<'MANIFEST'
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "YoibiCore",
    platforms: [.iOS(.v18), .macOS(.v15)],
    products: [.library(name: "YoibiCore", targets: ["YoibiCore"])],
    targets: [
        .systemLibrary(name: "CSQLite", pkgConfig: "sqlite3", providers: [.apt(["libsqlite3-dev"])]),
        .systemLibrary(name: "CZlib", pkgConfig: "zlib", providers: [.apt(["zlib1g-dev"])]),
        .target(
            name: "YoibiCore",
            dependencies: [
                .target(name: "CSQLite", condition: .when(platforms: [.linux])),
                .target(name: "CZlib", condition: .when(platforms: [.linux])),
            ],
            swiftSettings: [.unsafeFlags(["-warnings-as-errors"])]
        ),
        .testTarget(name: "YoibiCoreTests", dependencies: ["YoibiCore"]),
    ]
)
MANIFEST
if ! cmp -s "$package/Package.swift.new" "$package/Package.swift"; then
    mv "$package/Package.swift.new" "$package/Package.swift"
else
    rm "$package/Package.swift.new"
fi

versions="$ios/build/versions"
PYTHONPATH="$ios/../scripts/data" python3 "$ios/../scripts/data/tests/make_versions.py" "$versions.new"
rm -rf "$ios/build/versions"
mv "$versions.new" "$versions"
python3 "$ios/../scripts/data/build.py"

cd "$package"
exec swift test "$@"
