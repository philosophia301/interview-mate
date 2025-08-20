# Speech Provider 전환 가이드

## 개요
이 프로젝트는 Google Cloud Speech API와 Microsoft Speech SDK 간 쉬운 전환을 지원합니다.

## 환경 변수 설정

### Google Cloud Speech (기본값)
```env
NEXT_PUBLIC_SPEECH_PROVIDER=google-cloud
```
- Google Cloud 서비스 계정 키 파일이나 `GOOGLE_APPLICATION_CREDENTIALS` 환경변수 필요
- 기존 설정 그대로 사용

### Microsoft Speech SDK
```env
NEXT_PUBLIC_SPEECH_PROVIDER=microsoft
NEXT_PUBLIC_AZURE_SPEECH_KEY=your_azure_speech_key_here
NEXT_PUBLIC_AZURE_SPEECH_REGION=your_azure_region_here
```

## 주요 차이점

### Google Cloud Speech
- **장점**: 
  - 기존 서버 기반 스트리밍
  - 안정적인 한국어 지원
  - 세밀한 오디오 처리 제어
- **단점**: 
  - 5분 스트림 제한
  - 복잡한 설정

### Microsoft Speech SDK
- **장점**: 
  - 브라우저에서 직접 처리 (낮은 지연시간)
  - 긴 세션 지원
  - Voice Signature 지원 (화자 인식)
- **단점**: 
  - 브라우저 호환성 의존
  - 네트워크 의존성

## 사용법

### 1. 환경 변수 설정
위의 환경 변수를 `.env.local` 파일에 설정

### 2. 프로젝트 재시작
```bash
npm run dev
```

### 3. 자동 전환
- 환경 변수에 따라 자동으로 적절한 Speech Provider 선택
- 기존 코드 수정 없이 동작

## 아키텍처

```
┌─────────────────┐    ┌──────────────────┐
│   Frontend      │    │   Speech         │
│   (Interview)   │◄──►│   Provider       │
│                 │    │   Interface      │
└─────────────────┘    └──────────────────┘
                                │
                    ┌───────────┴───────────┐
                    ▼                       ▼
         ┌──────────────────┐    ┌──────────────────┐
         │  Google Cloud    │    │  Microsoft       │
         │  Provider        │    │  Provider        │
         │  (Server-side)   │    │  (Client-side)   │
         └──────────────────┘    └──────────────────┘
```

## 개발자 노트

### 새로운 Provider 추가하기
1. `lib/speech-providers/types.ts`의 `ProviderType`에 새 타입 추가
2. `SpeechProvider` 인터페이스 구현
3. `SpeechProviderFactory`에 새 Provider 등록
4. 환경 변수 처리 로직 추가

### 디버깅
- 개발자 도구 콘솔에서 현재 사용 중인 Provider 확인
- `speechProvider` 변수로 현재 설정 확인 가능
