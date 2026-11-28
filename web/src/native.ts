import { Capacitor } from '@capacitor/core'

declare global {
  interface Window {
    SquadUpNative?: {
      isPushReady?: () => boolean
    }
  }
}

export const isNative = Capacitor.isNativePlatform()

export async function scanQR(): Promise<string | null> {
  if (!isNative) return window.prompt('Enter join code (QR scanning works in the mobile app):')
  const { BarcodeScanner } = await import('@capacitor-mlkit/barcode-scanning')
  const perm = await BarcodeScanner.requestPermissions()
  if (perm.camera !== 'granted' && perm.camera !== 'limited') throw new Error('Camera permission denied')
  const { barcodes } = await BarcodeScanner.scan()
  return barcodes[0]?.rawValue ?? null
}

export async function registerPush(): Promise<void> {
  if (!isNative || window.SquadUpNative?.isPushReady?.() !== true) return

  const { PushNotifications } = await import('@capacitor/push-notifications')
  const permission = await PushNotifications.requestPermissions()
  if (permission.receive !== 'granted') return

  await PushNotifications.register()
}

export async function unregisterPush(): Promise<void> {
  if (!isNative || window.SquadUpNative?.isPushReady?.() !== true) return

  const { PushNotifications } = await import('@capacitor/push-notifications')
  await PushNotifications.unregister()
}
