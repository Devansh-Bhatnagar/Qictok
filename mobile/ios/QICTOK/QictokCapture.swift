import Foundation
import React
import UIKit

@objc(QictokCapture)
class QictokCapture: RCTEventEmitter {
  private var hasListeners = false
  private var observers: [NSObjectProtocol] = []

  override init() {
    super.init()
    let center = NotificationCenter.default
    observers.append(
      center.addObserver(
        forName: UIApplication.userDidTakeScreenshotNotification,
        object: nil,
        queue: .main
      ) { [weak self] _ in
        self?.emitCapture(kind: "screenshot", captured: true)
      }
    )
    observers.append(
      center.addObserver(
        forName: UIScreen.capturedDidChangeNotification,
        object: nil,
        queue: .main
      ) { [weak self] _ in
        self?.emitCapture(kind: "recording", captured: UIScreen.main.isCaptured)
      }
    )
  }

  deinit {
    observers.forEach { NotificationCenter.default.removeObserver($0) }
  }

  override static func requiresMainQueueSetup() -> Bool { true }
  override func supportedEvents() -> [String]! { ["onCaptureDetected"] }
  override func startObserving() { hasListeners = true }
  override func stopObserving() { hasListeners = false }

  private func emitCapture(kind: String, captured: Bool) {
    guard hasListeners else { return }
    sendEvent(withName: "onCaptureDetected", body: ["kind": kind, "captured": captured])
  }

  @objc func setSecureScreen(_ enabled: Bool, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    // iOS cannot prevent OS screenshots like Android FLAG_SECURE; observers emit live alerts.
    resolve(enabled)
  }

  @objc func isScreenCaptured(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      resolve(UIScreen.main.isCaptured)
    }
  }
}
