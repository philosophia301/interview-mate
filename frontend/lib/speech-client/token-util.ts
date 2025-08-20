// Microsoft Speech SDK 토큰 관리 유틸리티

export interface TokenResponse {
  authToken: string
  region: string
}

let tokenObj: TokenResponse | null = null
let tokenExpiry: number = 0

/**
 * Microsoft Speech SDK 토큰을 가져오거나 갱신합니다.
 * 토큰은 10분간 유효하므로 만료 전에 자동으로 갱신됩니다.
 */
export async function getTokenOrRefresh(): Promise<TokenResponse> {
  const subscriptionKey = process.env.NEXT_PUBLIC_AZURE_SPEECH_KEY
  const serviceRegion = process.env.NEXT_PUBLIC_AZURE_SPEECH_REGION

  if (!subscriptionKey || !serviceRegion) {
    throw new Error('Microsoft Speech SDK 설정이 누락되었습니다. NEXT_PUBLIC_AZURE_SPEECH_KEY와 NEXT_PUBLIC_AZURE_SPEECH_REGION을 확인하세요.')
  }

  // 토큰이 없거나 만료된 경우 새로 발급
  const now = Date.now()
  if (!tokenObj || now >= tokenExpiry) {
    console.log('🔑 Microsoft Speech 토큰 발급 중...')
    
    try {
      const response = await fetch(`https://${serviceRegion}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': subscriptionKey,
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      })

      if (!response.ok) {
        throw new Error(`토큰 발급 실패: ${response.status} ${response.statusText}`)
      }

      const authToken = await response.text()
      
      tokenObj = {
        authToken,
        region: serviceRegion
      }
      
      // 토큰은 10분(600초) 유효, 안전을 위해 9분 후 갱신
      tokenExpiry = now + (9 * 60 * 1000)
      
      console.log('✅ Microsoft Speech 토큰 발급 완료')
      
    } catch (error) {
      console.error('❌ Microsoft Speech 토큰 발급 실패:', error)
      throw new Error(`토큰 발급에 실패했습니다: ${error instanceof Error ? error.message : '알 수 없는 오류'}`)
    }
  }

  return tokenObj
}

/**
 * 토큰을 강제로 무효화합니다.
 * 인증 오류가 발생했을 때 새로운 토큰 발급을 위해 사용됩니다.
 */
export function invalidateToken(): void {
  tokenObj = null
  tokenExpiry = 0
  console.log('🗑️ Microsoft Speech 토큰 무효화')
}
