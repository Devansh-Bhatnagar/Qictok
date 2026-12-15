package com.qictok.app

import android.content.Intent
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule

class QictokSpeechModule(private val reactCtx: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactCtx) {

  private var recognizer: SpeechRecognizer? = null

  override fun getName(): String = "QictokSpeech"

  @ReactMethod
  fun addListener(eventName: String) {}

  @ReactMethod
  fun removeListeners(count: Int) {}

  private fun emitResult(text: String, isFinal: Boolean) {
    val map = Arguments.createMap().apply {
      putString("text", text)
      putBoolean("isFinal", isFinal)
    }
    reactCtx
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit("onSpeechResult", map)
  }

  @ReactMethod
  fun isAvailable(promise: Promise) {
    val activity = reactCtx.currentActivity
    if (activity == null) {
      promise.resolve(false)
      return
    }
    activity.runOnUiThread {
      promise.resolve(SpeechRecognizer.isRecognitionAvailable(reactCtx))
    }
  }

  @ReactMethod
  fun startListening(locale: String?, promise: Promise) {
    val activity = reactCtx.currentActivity
    if (activity == null) {
      promise.resolve(false)
      return
    }
    activity.runOnUiThread {
      if (!SpeechRecognizer.isRecognitionAvailable(reactCtx)) {
        promise.resolve(false)
        return@runOnUiThread
      }
      try {
        recognizer?.destroy()
        val sr = SpeechRecognizer.createSpeechRecognizer(reactCtx)
        sr.setRecognitionListener(object : RecognitionListener {
          override fun onReadyForSpeech(params: Bundle?) {}
          override fun onBeginningOfSpeech() {}
          override fun onRmsChanged(rmsdB: Float) {}
          override fun onBufferReceived(buffer: ByteArray?) {}
          override fun onEndOfSpeech() {}
          override fun onError(error: Int) {
            emitResult("", true)
          }
          override fun onResults(results: Bundle?) {
            val list = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
            emitResult(list?.firstOrNull() ?: "", true)
          }
          override fun onPartialResults(partialResults: Bundle?) {
            val list = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
            val txt = list?.firstOrNull()
            if (!txt.isNullOrEmpty()) emitResult(txt, false)
          }
          override fun onEvent(eventType: Int, params: Bundle?) {}
        })
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
          putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
          putExtra(RecognizerIntent.EXTRA_LANGUAGE, locale ?: "en-US")
          putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
        }
        sr.startListening(intent)
        recognizer = sr
        promise.resolve(true)
      } catch (_: Throwable) {
        promise.resolve(false)
      }
    }
  }

  @ReactMethod
  fun stopListening(promise: Promise) {
    val activity = reactCtx.currentActivity
    if (activity == null) {
      promise.resolve(true)
      return
    }
    activity.runOnUiThread {
      try {
        recognizer?.stopListening()
      } catch (_: Throwable) {
      }
      promise.resolve(true)
    }
  }
}
