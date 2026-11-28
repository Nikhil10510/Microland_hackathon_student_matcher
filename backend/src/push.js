import { applicationDefault, getApp, getApps, initializeApp } from 'firebase-admin/app'
import { getMessaging } from 'firebase-admin/messaging'
import { prisma } from './db.js'

export async function sendInvitePush(recipientId) {
  const devices = await prisma.pushDevice.findMany({
    where: { userId: recipientId },
    select: { token: true },
  })

  if (devices.length === 0) return

  const app = getApps().length
    ? getApp()
    : initializeApp({ credential: applicationDefault() })

  const messaging = getMessaging(app)

  for (const { token } of devices) {
    try {
      await messaging.send({
        token,
        notification: {
          title: 'SquadUp team invite',
          body: 'Open your SquadUp inbox to see your new invite.',
        },
      })
    } catch (error) {
      if (error.code === 'messaging/registration-token-not-registered') {
        await prisma.pushDevice.deleteMany({
          where: { token, userId: recipientId },
        })
      } else {
        console.warn('Invite push delivery failed:', error.code || 'unknown error')
      }
    }
  }
}
