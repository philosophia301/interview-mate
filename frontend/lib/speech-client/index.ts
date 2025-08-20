export { MicrosoftBrowserSpeechClient, type MicrosoftSpeechConfig, type SpeechResult as MicrosoftSpeechResult } from './microsoft-browser-client'
export { getTokenOrRefresh, invalidateToken, type TokenResponse } from './token-util'

// 공통 인터페이스
export interface UnifiedSpeechResult {
  transcript: string
  isFinal: boolean
  confidence?: number
  speakerId?: string
}
