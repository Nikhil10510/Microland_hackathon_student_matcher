import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.teamx.com',
  appName: 'SquadUp',
  webDir: 'web/dist',
  server: {
    androidScheme: 'http',
    cleartext: true,
  },
}

export default config
