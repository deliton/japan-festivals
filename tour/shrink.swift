import AVFoundation

let arguments = CommandLine.arguments
let source = AVURLAsset(url: URL(fileURLWithPath: arguments[1]))
let target = URL(fileURLWithPath: arguments[2])
let rate = Int(arguments[3])!
let track = try await source.loadTracks(withMediaType: .video)[0]
let size = try await track.load(.naturalSize)
let height = min(size.height, 1748)
let width = (size.width * height / size.height / 2).rounded() * 2
let reader = try AVAssetReader(asset: source)
let output = AVAssetReaderTrackOutput(
    track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange])
reader.add(output)
let writer = try AVAssetWriter(outputURL: target, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
let input = AVAssetWriterInput(
    mediaType: .video,
    outputSettings: [
        AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: width, AVVideoHeightKey: height,
        AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: rate],
    ])
input.expectsMediaDataInRealTime = false
writer.add(input)
guard reader.startReading(), writer.startWriting() else { fatalError("cannot start") }
writer.startSession(atSourceTime: .zero)
while let sample = output.copyNextSampleBuffer() {
    while !input.isReadyForMoreMediaData { try await Task.sleep(for: .milliseconds(5)) }
    input.append(sample)
}
input.markAsFinished()
await writer.finishWriting()
guard writer.status == .completed else { fatalError("\(String(describing: writer.error))") }
