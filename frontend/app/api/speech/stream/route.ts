import { getDefaultProviderConfig, SpeechConfig, SpeechProviderFactory } from '@/lib/speech-providers'
import { NextRequest, NextResponse } from 'next/server'

// Provider 인스턴스 생성
const { type, config } = getDefaultProviderConfig()
const speechProvider = SpeechProviderFactory.createProvider(type, config)

// 기본 음성 인식 설정
const defaultSpeechConfig: SpeechConfig = {
  languageCode: 'ko-KR',
  sampleRateHertz: 48000,
  encoding: 'WEBM_OPUS',
  enableAutomaticPunctuation: true,
  model: 'latest_long'
}

export async function POST(request: NextRequest) {
  try {
    const { action, sessionId, audioData } = await request.json()

    if (action === 'start') {
      return startRecognition(sessionId)
    } else if (action === 'audio') {
      return processAudio(sessionId, audioData)
    } else if (action === 'stop') {
      return stopRecognition(sessionId)
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

async function startRecognition(sessionId: string) {
  try {
    await speechProvider.startRecognition(sessionId, defaultSpeechConfig)
    return NextResponse.json({ status: 'started', sessionId })
  } catch (error) {
    console.error('Failed to start speech recognition:', error)
    return NextResponse.json({ error: 'Failed to start recognition' }, { status: 500 })
  }
}

async function processAudio(sessionId: string, audioData: string) {
  try {
    const result = await speechProvider.processAudio(sessionId, audioData)
    return NextResponse.json({ 
      status: 'processing',
      result: result
    })
  } catch (error) {
    console.error('Audio processing error:', error)
    return NextResponse.json({ error: 'Audio processing failed' }, { status: 500 })
  }
}

async function stopRecognition(sessionId: string) {
  try {
    await speechProvider.stopRecognition(sessionId)
    return NextResponse.json({ status: 'stopped' })
  } catch (error) {
    console.error('Failed to stop speech recognition:', error)
    return NextResponse.json({ error: 'Failed to stop recognition' }, { status: 500 })
  }
} 