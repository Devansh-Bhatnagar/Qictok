package com.qictok.app

import android.app.Activity
import android.os.Build
import android.view.WindowManager
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule

class QictokCaptureModule(private val reactCtx: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactCtx) {

  private var captureCallback: Any? = null

  override fun getName(): String = "QictokCapture"

  @ReactMethod
  fun addListener(eventName: String) {
    // Required for NativeEventEmitter
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Required for NativeEventEmitter
  }

  private fun emitCapture(kind: String, captured: Boolean) {
    val map = Arguments.createMap().apply {
      putString("kind", kind)
      putBoolean("captured", captured)
    }
    reactCtx
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit("onCaptureDetected", map)
  }

  @ReactMethod
  fun setSecureScreen(enabled: Boolean, promise: Promise) {
    val activity: Activity? = reactCtx.currentActivity
    if (activity == null) {
      promise.resolve(false)
      return
    }
    activity.runOnUiThread {
      if (enabled) {
        activity.window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        registerScreenshotObserver(activity)
      } else {
        activity.window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
        unregisterScreenshotObserver(activity)
      }
      promise.resolve(true)
    }
  }

  @ReactMethod
  fun isScreenCaptured(promise: Promise) {
    val activity: Activity? = reactCtx.currentActivity
    if (activity == null) {
      promise.resolve(false)
      return
    }
    val isSecure = (activity.window.attributes.flags and WindowManager.LayoutParams.FLAG_SECURE) != 0
    promise.resolve(false && isSecure)
  }

  private fun registerScreenshotObserver(activity: Activity) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE && captureCallback == null) {
      val cb = Activity.ScreenCaptureCallback {
        emitCapture("screenshot", true)
      }
      captureCallback = cb
      try {
        activity.registerScreenCaptureCallback(activity.mainExecutor, cb)
      } catch (_: Throwable) {
        // Ignore if missing DETECT_SCREEN_CAPTURE runtime permission on API 34+
      }
    }
  }

  private fun unregisterScreenshotObserver(activity: Activity) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE && captureCallback != null) {
      try {
        @Suppress("UNCHECKED_CAST")
        activity.unregisterScreenCaptureCallback(captureCallback as Activity.ScreenCaptureCallback)
      } catch (_: Throwable) {
      }
      captureCallback = null
    }
  }
}
