import * as sdk from 'microsoft-cognitiveservices-speech-sdk'
import { getTokenOrRefresh, invalidateToken } from './token-util'

export interface MicrosoftSpeechConfig {
  languageCode: string
}

export interface SpeechResult {
  transcript: string
  isFinal: boolean
  confidence?: number
  speakerId?: string
}

export class MicrosoftBrowserSpeechClient {
  private conversationTranscriber: sdk.ConversationTranscriber | null = null
  private isRecognizing = false
  private onResult?: (result: SpeechResult) => void
  private onError?: (error: string) => void

  constructor(
    private config: MicrosoftSpeechConfig,
    private onResultCallback?: (result: SpeechResult) => void,
    private onErrorCallback?: (error: string) => void
  ) {
    this.onResult = onResultCallback
    this.onError = onErrorCallback
  }

  async startRecognition(): Promise<void> {
    if (this.isRecognizing) {
      await this.stopRecognition()
    }

    try {
      // 토큰 기반 인증 사용
      const tokenObj = await getTokenOrRefresh()
      const speechConfig = sdk.SpeechConfig.fromAuthorizationToken(
        tokenObj.authToken, 
        tokenObj.region
      )
      speechConfig.speechRecognitionLanguage = this.config.languageCode

      const audioConfig = sdk.AudioConfig.fromDefaultMicrophoneInput()
      this.conversationTranscriber = new sdk.ConversationTranscriber(speechConfig, audioConfig)

      // 세션 시작
      this.conversationTranscriber.sessionStarted = (s, e) => {
        console.log('🎤 ConversationTranscriber 세션 시작')
        console.log('SessionId:', e.sessionId)
        this.isRecognizing = true
      }

      // 세션 종료
      this.conversationTranscriber.sessionStopped = (s, e) => {
        console.log('🛑 ConversationTranscriber 세션 종료')
        console.log('SessionId:', e.sessionId)
        this.isRecognizing = false
        this.conversationTranscriber?.stopTranscribingAsync()
      }

      // 에러 처리
      this.conversationTranscriber.canceled = (s, e) => {
        console.error('❌ ConversationTranscriber 취소:', e.errorDetails)
        this.isRecognizing = false
        
        // 토큰 관련 오류인 경우 토큰 무효화 후 재시도
        if (e.errorDetails.includes('401') || e.errorDetails.includes('Unauthorized') || e.errorDetails.includes('authentication')) {
          console.log('🔄 토큰 만료로 인한 오류 감지, 토큰 갱신 후 재시도')
          invalidateToken()
          // 1초 후 재시도
          setTimeout(() => {
            this.startRecognition().catch((retryError) => {
              console.error('재시도 실패:', retryError)
              if (this.onError) {
                this.onError(`음성 인식 재시도 실패: ${retryError instanceof Error ? retryError.message : '알 수 없는 오류'}`)
              }
            })
          }, 1000)
          return
        }
        
        if (this.onError) {
          this.onError(`음성 인식 오류: ${e.errorDetails}`)
        }
        this.conversationTranscriber?.stopTranscribingAsync()
      }

      // 실시간 transcribing (중간 결과)
      this.conversationTranscriber.transcribing = (s, e) => {
        if (this.onResult) {
          console.log('🔄 TRANSCRIBING: Text=' + e.result.text + ' Speaker ID=' + e.result.speakerId)
          this.onResult({
            transcript: e.result.text,
            isFinal: false,
            speakerId: e.result.speakerId || undefined
          })
        }
      }

      // 최종 결과 (화자 분리 포함)
      this.conversationTranscriber.transcribed = (s, e) => {
        if (this.onResult) {
          console.log('✅ TRANSCRIBED: Text=' + e.result.text + ' Speaker ID=' + e.result.speakerId)
          this.onResult({
            transcript: e.result.text,
            isFinal: true,
            speakerId: e.result.speakerId || undefined
          })
        }
      }

      // ConversationTranscriber 시작
      await new Promise<void>((resolve, reject) => {
        this.conversationTranscriber!.startTranscribingAsync(
          () => {
            console.log('🎤 ConversationTranscriber 시작 완료 - 화자 분리 활성화')
            resolve()
          },
          (err) => {
            console.error('❌ ConversationTranscriber 시작 실패:', err)
            if (this.onError) {
              this.onError('음성 인식을 시작할 수 없습니다.')
            }
            reject(err)
          }
        )
      })
    } catch (error) {
      console.error('ConversationTranscriber 초기화 실패:', error)
      if (this.onError) {
        this.onError('음성 인식 초기화에 실패했습니다.')
      }
      throw error
    }
  }

  async stopRecognition(): Promise<void> {
    if (this.conversationTranscriber && this.isRecognizing) {
      try {
        await new Promise<void>((resolve, reject) => {
          this.conversationTranscriber!.stopTranscribingAsync(
            () => {
              this.isRecognizing = false
              console.log('🛑 ConversationTranscriber 중지 완료')
              resolve()
            },
            (err) => {
              console.error('ConversationTranscriber 중지 실패:', err)
              reject(err)
            }
          )
        })
        this.conversationTranscriber.close()
        this.conversationTranscriber = null
      } catch (error) {
        console.error('ConversationTranscriber 중지 오류:', error)
      }
    }
  }

  isActive(): boolean {
    return this.isRecognizing
  }
}