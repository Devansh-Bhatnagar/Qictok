import Foundation
import React
import Speech
import AVFoundation

@objc(QictokSpeech)
class QictokSpeech: RCTEventEmitter {
  private var hasListeners = false
  private let audioEngine = AVAudioEngine()
  private var request: SFSpeechAudioBufferRecognitionRequest?
  private var task: SFSpeechRecognitionTask?

  override static func requiresMainQueueSetup() -> Bool { true }
  override func supportedEvents() -> [String]! { ["onSpeechResult"] }
  override func startObserving() { hasListeners = true }
  override func stopObserving() { hasListeners = false }

  @objc func isAvailable(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    resolve(SFSpeechRecognizer()?.isAvailable ?? false)
  }

  @objc func startListening(_ locale: String?, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    SFSpeechRecognizer.requestAuthorization { status in
      guard status == .authorized, let recognizer = SFSpeechRecognizer(locale: Locale(identifier: locale ?? "en-US")), recognizer.isAvailable else {
        resolve(false)
        return
      }
      DispatchQueue.main.async {
        let req = SFSpeechAudioBufferRecognitionRequest()
        req.shouldReportPartialResults = true
        self.request = req
        let node = self.audioEngine.inputNode
        let format = node.outputFormat(forBus: 0)
        node.removeTap(onBus: 0)
        node.installTap(onBus: 0, bufferSize: 1024, format: format) { buf, _ in
          req.append(buf)
        }
        try? self.audioEngine.start()
        self.task = recognizer.recognitionTask(with: req) { res, err in
          if let res = res, self.hasListeners {
            self.sendEvent(withName: "onSpeechResult", body: [
              "text": res.bestTranscription.formattedString,
              "isFinal": res.isFinal
            ])
          }
          if err != nil || (res?.isFinal ?? false) {
            self.stopInternal()
          }
        }
        resolve(true)
      }
    }
  }

  @objc func stopListening(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      self.stopInternal()
      resolve(true)
    }
  }

  private func stopInternal() {
    audioEngine.stop()
    audioEngine.inputNode.removeTap(onBus: 0)
    request?.endAudio()
    task?.cancel()
    task = nil
    request = nil
  }
}
