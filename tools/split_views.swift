// 把三視圖設定表（正面／四分之三／背面並排）自動切成單張方形輸入圖，給圖轉 3D 服務用。
// 用法：swift tools/split_views.swift <設定表.png> <輸出資料夾> <名稱> [標籤1,標籤2,標籤3]
//   名稱給 - 時，每個標籤各自是一件單品，存成 <標籤>_front.png（製作用單品圖用）
//   預設標籤 front,34,back → 產出 <名稱>_front.png、<名稱>_34.png、<名稱>_back.png（各 1024×1024，底色取自原圖左上角）
// 做法：逐欄統計「不是底色」的像素，找出最寬的三段連續區塊當作三個人物，各留邊後置中補成方形。
import AppKit

let a = CommandLine.arguments
guard a.count >= 4, let src = NSImage(contentsOfFile: a[1]), let cg = src.cgImage(forProposedRect: nil, context: nil, hints: nil) else { print("usage / load error"); exit(1) }
let labels = (a.count > 4 ? a[4] : "front,34,back").split(separator: ",").map(String.init)
let W = cg.width, H = cg.height
var buf = [UInt8](repeating: 0, count: W * H * 4)
let ctx = CGContext(data: &buf, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W * 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
ctx.draw(cg, in: CGRect(x: 0, y: 0, width: W, height: H))
let bg = (Int(buf[8 * 4 + 8 * W * 4]), Int(buf[8 * 4 + 8 * W * 4 + 1]), Int(buf[8 * 4 + 8 * W * 4 + 2]))
func fg(_ x: Int, _ y: Int) -> Bool {
  let i = (y * W + x) * 4
  return max(abs(Int(buf[i]) - bg.0), abs(Int(buf[i + 1]) - bg.1), abs(Int(buf[i + 2]) - bg.2)) > 26
}
var col = [Int](repeating: 0, count: W)
for x in 0..<W { var n = 0; for y in 0..<H where fg(x, y) { n += 1 }; col[x] = n }
// 連續區塊（容許 10 px 以內的小縫）
var runs: [(Int, Int)] = []; var start = -1; var gap = 0
for x in 0..<W {
  if col[x] > 5 { if start < 0 { start = x }; gap = 0 }
  else if start >= 0 { gap += 1; if gap > 10 { runs.append((start, x - gap)); start = -1; gap = 0 } }
}
if start >= 0 { runs.append((start, W - 1)) }
let top = runs.sorted { ($0.1 - $0.0) > ($1.1 - $1.0) }.prefix(labels.count).sorted { $0.0 < $1.0 }
guard top.count == labels.count else { print("found \(runs.count) runs, need \(labels.count): \(runs)"); exit(2) }
let out = 1024
for (k, r) in top.enumerated() {
  var y0 = H, y1 = 0
  for y in 0..<H { var n = 0; for x in r.0...r.1 where fg(x, y) { n += 1 }; if n > 3 { y0 = min(y0, y); y1 = max(y1, y) } }
  let bw = r.1 - r.0 + 1, bh = y1 - y0 + 1
  let side = Int(Double(max(bw, bh)) * 1.14)
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: out, pixelsHigh: out, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
  NSColor(deviceRed: CGFloat(bg.0) / 255, green: CGFloat(bg.1) / 255, blue: CGFloat(bg.2) / 255, alpha: 1).setFill()
  NSRect(x: 0, y: 0, width: out, height: out).fill()
  let s = CGFloat(out) / CGFloat(side)
  // 來源座標原點在左上，NSImage 繪製原點在左下
  let srcRect = NSRect(x: CGFloat(r.0), y: CGFloat(H - 1 - y1), width: CGFloat(bw), height: CGFloat(bh))
  let dst = NSRect(x: (CGFloat(out) - CGFloat(bw) * s) / 2, y: (CGFloat(out) - CGFloat(bh) * s) / 2, width: CGFloat(bw) * s, height: CGFloat(bh) * s)
  NSGraphicsContext.current?.imageInterpolation = .high
  NSImage(cgImage: cg, size: NSSize(width: W, height: H)).draw(in: dst, from: srcRect, operation: .copy, fraction: 1)
  NSGraphicsContext.current?.flushGraphics()
  let path = a[3] == "-" ? "\(a[2])/\(labels[k])_front.png" : "\(a[2])/\(a[3])_\(labels[k]).png"
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: path))
  print("\(a[3])_\(labels[k]): x \(r.0)-\(r.1) y \(y0)-\(y1)")
}
