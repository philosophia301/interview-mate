import { GoogleCloudSpeechProvider } from './google-cloud-provider'
import { MicrosoftSpeechProvider } from './microsoft-provider'
import { ProviderType, SpeechProvider } from './types'

export interface SpeechProviderConfig {
  microsoft?: {
    subscriptionKey: string
    serviceRegion: string
  }
}

export class SpeechProviderFactory {
  private static providers = new Map<string, SpeechProvider>()

  static createProvider(type: ProviderType, config?: SpeechProviderConfig): SpeechProvider {
    const key = `${type}-${JSON.stringify(config)}`
    
    if (this.providers.has(key)) {
      return this.providers.get(key)!
    }

    let provider: SpeechProvider

    switch (type) {
      case 'google-cloud':
        provider = new GoogleCloudSpeechProvider()
        break
      
      case 'microsoft':
        if (!config?.microsoft?.subscriptionKey || !config?.microsoft?.serviceRegion) {
          throw new Error('Microsoft Speech Provider requires subscriptionKey and serviceRegion')
        }
        provider = new MicrosoftSpeechProvider(
          config.microsoft.subscriptionKey,
          config.microsoft.serviceRegion
        )
        break
      
      default:
        throw new Error(`Unsupported speech provider type: ${type}`)
    }

    this.providers.set(key, provider)
    return provider
  }

  static async cleanup(): Promise<void> {
    await Promise.all(
      Array.from(this.providers.values()).map(provider => provider.cleanup())
    )
    this.providers.clear()
  }
}

// 환경 변수 기반 기본 설정
export function getDefaultProviderConfig(): { type: ProviderType; config?: SpeechProviderConfig } {
  // 환경 변수에서 우선순위 결정
  const microsoftKey = process.env.NEXT_PUBLIC_AZURE_SPEECH_KEY
  const microsoftRegion = process.env.NEXT_PUBLIC_AZURE_SPEECH_REGION
  const preferredProvider = process.env.NEXT_PUBLIC_SPEECH_PROVIDER as ProviderType

  if (preferredProvider === 'microsoft' && microsoftKey && microsoftRegion) {
    return {
      type: 'microsoft',
      config: {
        microsoft: {
          subscriptionKey: microsoftKey,
          serviceRegion: microsoftRegion
        }
      }
    }
  }

  // 기본값은 Google Cloud (기존 설정 사용)
  return {
    type: 'google-cloud'
  }
}
