export interface SpeechConfig {
  languageCode: string
  sampleRateHertz: number
  encoding: string
  enableAutomaticPunctuation: boolean
  model?: string
}

export interface SpeechResult {
  transcript: string
  isFinal: boolean
  confidence?: number
  speakerId?: string
}

export interface SpeechProvider {
  startRecognition(sessionId: string, config: SpeechConfig): Promise<void>
  processAudio(sessionId: string, audioData: string): Promise<SpeechResult | null>
  stopRecognition(sessionId: string): Promise<void>
  cleanup(): Promise<void>
}

export type ProviderType = 'google-cloud' | 'microsoft'
