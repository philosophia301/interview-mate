import speech from '@google-cloud/speech'
import { SpeechConfig, SpeechProvider, SpeechResult } from './types'

interface StreamData {
  stream: ReturnType<typeof speech.SpeechClient['prototype']['streamingRecognize']>
  lastResult: SpeechResult | null
}

export class GoogleCloudSpeechProvider implements SpeechProvider {
  private client: InstanceType<typeof speech.SpeechClient>
  private activeStreams = new Map<string, StreamData>()

  constructor() {
    this.client = new speech.SpeechClient()
  }

  async startRecognition(sessionId: string, config: SpeechConfig): Promise<void> {
    // 기존 스트림 정리
    await this.stopRecognition(sessionId)

    const requestConfig = {
      encoding: config.encoding as 'WEBM_OPUS',
      sampleRateHertz: config.sampleRateHertz,
      languageCode: config.languageCode,
      enableAutomaticPunctuation: config.enableAutomaticPunctuation,
      model: config.model || 'latest_long',
    }

    const request = {
      config: requestConfig,
      interimResults: true,
    }

    const recognizeStream = this.client
      .streamingRecognize(request)
      .on('error', (err: Error) => {
        console.error('Google Cloud Speech API Error:', err)
        this.activeStreams.delete(sessionId)
      })
      .on('data', (data: { results: Array<{ alternatives: Array<{ transcript: string; confidence?: number }>; isFinal: boolean }> }) => {
        const streamData = this.activeStreams.get(sessionId)
        if (streamData) {
          streamData.lastResult = {
            transcript: data.results[0]?.alternatives[0]?.transcript || '',
            isFinal: data.results[0]?.isFinal || false,
            confidence: data.results[0]?.alternatives[0]?.confidence
          }
        }
      })

    this.activeStreams.set(sessionId, {
      stream: recognizeStream,
      lastResult: null
    })
  }

  async processAudio(sessionId: string, audioData: string): Promise<SpeechResult | null> {
    const streamData = this.activeStreams.get(sessionId)
    if (!streamData?.stream) {
      throw new Error('No active stream for session')
    }

    const audioBuffer = Buffer.from(audioData, 'base64')
    streamData.stream.write(audioBuffer)
    
    const result = streamData.lastResult
    streamData.lastResult = null
    
    return result
  }

  async stopRecognition(sessionId: string): Promise<void> {
    const streamData = this.activeStreams.get(sessionId)
    if (streamData?.stream) {
      try {
        streamData.stream.end()
      } catch (error) {
        console.error('Error ending Google Cloud stream:', error)
      } finally {
        this.activeStreams.delete(sessionId)
      }
    }
  }

  async cleanup(): Promise<void> {
    const sessions = Array.from(this.activeStreams.keys())
    await Promise.all(sessions.map(sessionId => this.stopRecognition(sessionId)))
  }
}
