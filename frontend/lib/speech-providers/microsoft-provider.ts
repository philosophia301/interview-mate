import * as sdk from 'microsoft-cognitiveservices-speech-sdk'
import { SpeechConfig, SpeechProvider, SpeechResult } from './types'

interface StreamData {
  recognizer: sdk.SpeechRecognizer
  lastResult: SpeechResult | null
}

export class MicrosoftSpeechProvider implements SpeechProvider {
  private activeStreams = new Map<string, StreamData>()
  private subscriptionKey: string
  private serviceRegion: string

  constructor(subscriptionKey: string, serviceRegion: string) {
    this.subscriptionKey = subscriptionKey
    this.serviceRegion = serviceRegion
  }

  async startRecognition(sessionId: string, config: SpeechConfig): Promise<void> {
    // 기존 스트림 정리
    await this.stopRecognition(sessionId)

    const speechConfig = sdk.SpeechConfig.fromSubscription(this.subscriptionKey, this.serviceRegion)
    speechConfig.speechRecognitionLanguage = config.languageCode
    speechConfig.enableDictation()

    // 실시간 마이크 입력 사용
    const audioConfig = sdk.AudioConfig.fromDefaultMicrophoneInput()
    
    const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig)

    const streamData: StreamData = {
      recognizer,
      lastResult: null
    }

    // 이벤트 핸들러 설정
    recognizer.recognizing = (s, e) => {
      streamData.lastResult = {
        transcript: e.result.text,
        isFinal: false,
        confidence: e.result.properties?.getProperty(sdk.PropertyId.SpeechServiceResponse_JsonResult) ? 
          JSON.parse(e.result.properties.getProperty(sdk.PropertyId.SpeechServiceResponse_JsonResult))?.NBest?.[0]?.Confidence : undefined
      }
    }

    recognizer.recognized = (s, e) => {
      if (e.result.reason === sdk.ResultReason.RecognizedSpeech) {
        streamData.lastResult = {
          transcript: e.result.text,
          isFinal: true,
          confidence: e.result.properties?.getProperty(sdk.PropertyId.SpeechServiceResponse_JsonResult) ? 
            JSON.parse(e.result.properties.getProperty(sdk.PropertyId.SpeechServiceResponse_JsonResult))?.NBest?.[0]?.Confidence : undefined
        }
      }
    }

    recognizer.canceled = (s, e) => {
      console.error('Microsoft Speech recognition canceled:', e.errorDetails)
      this.activeStreams.delete(sessionId)
    }

    recognizer.sessionStopped = (s, e) => {
      console.log('Microsoft Speech session stopped')
      this.activeStreams.delete(sessionId)
    }

    this.activeStreams.set(sessionId, streamData)
    
    // 연속 인식 시작
    recognizer.startContinuousRecognitionAsync()
  }

  async processAudio(sessionId: string, audioData: string): Promise<SpeechResult | null> {
    // Microsoft SDK는 마이크에서 직접 처리하므로 오디오 데이터를 별도로 처리하지 않음
    // 대신 마지막 결과를 반환
    const streamData = this.activeStreams.get(sessionId)
    if (!streamData) {
      throw new Error('No active stream for session')
    }

    const result = streamData.lastResult
    streamData.lastResult = null
    
    return result
  }

  async stopRecognition(sessionId: string): Promise<void> {
    const streamData = this.activeStreams.get(sessionId)
    if (streamData?.recognizer) {
      try {
        streamData.recognizer.stopContinuousRecognitionAsync()
        streamData.recognizer.close()
      } catch (error) {
        console.error('Error stopping Microsoft Speech recognition:', error)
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
