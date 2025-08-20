"use client"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { API_CONFIG, getApiUrl, getLLMApiUrl, LLM_CONFIG } from "@/lib/config"
import {
  getTokenOrRefresh
} from "@/lib/speech-client"

// Microsoft Speech SDK 직접 import
import { Clock, Mic, MicOff, Play, Square, User } from "lucide-react"
import * as speechsdk from 'microsoft-cognitiveservices-speech-sdk'
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import useSWR from "swr"
import useSWRMutation from "swr/mutation"

// API 응답용 Candidate 타입 정의
interface ApiCandidate {
  id: string | number
  username: string
  email: string
  position: { id: number, title: string }
  status: "WAITING" | "INTERVIEWING" | "COMPLETED"
  applyAt: string
  experience: { id: number, title: string }
  location: string
  techStackNames: string[]
  score?: number
  avatar?: string
}

interface Message {
  id: string
  sender: "candidate" | "interviewer"
  content: string
  timestamp: string
  isTranscribing?: boolean
  speakerId?: string
}

interface Question {
  id: string
  category: string
  difficulty: "쉬움" | "보통" | "어려움"
  question: string
}

// fetcher 함수
const fetcher = (url: string) => fetch(url).then(res => res.json())

// API fetcher 함수
const updateStatusFetcher = async (url: string, { arg }: { arg: { status: string } }) => {
  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(arg),
  })

  if (!response.ok) {
    throw new Error(`상태 변경 실패: ${response.status}`)
  }

  return response.json()
}

export default function LiveInterviewPage() {
  const params = useParams()
  const router = useRouter()
  const candidateId = params.id as string

  // 실제 API 호출
  const { data: candidate, error, isLoading } = useSWR<ApiCandidate>(
    candidateId ? getApiUrl(`${API_CONFIG.ENDPOINTS.APPLICANTS}/${candidateId}`) : null,
    fetcher
  )

  // SWR Mutation 훅
  const { trigger: updateStatus, isMutating: isUpdatingStatus } = useSWRMutation(
    getApiUrl(API_CONFIG.ENDPOINTS.UPDATE_STATUS.replace('{id}', candidateId)),
    updateStatusFetcher
  )

  const [isRecording, setIsRecording] = useState(false)
  const [isInterviewStarted, setIsInterviewStarted] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("all")
  const [selectedTopic, setSelectedTopic] = useState<string>("all")
  const [showQuestions, setShowQuestions] = useState(true)
  const [interviewDuration, setInterviewDuration] = useState(0)
  const [currentSpeaker, setCurrentSpeaker] = useState<"candidate" | "interviewer" | null>(null)
  const [currentTranscript, setCurrentTranscript] = useState("")

  const [nextSpeaker, setNextSpeaker] = useState<"candidate" | "interviewer">("interviewer")

  const [generatedQuestions, setGeneratedQuestions] = useState<Question[]>([])
  
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const lastQuestionGenerationRef = useRef<number>(0)

  const recognizerRef = useRef<speechsdk.ConversationTranscriber | null>(null)

  const questions: Question[] = useMemo(() => [
    {
      id: "1",
      category: "React",
      difficulty: "보통",
      question: "useEffect와 useLayoutEffect 훅의 차이점을 설명해주세요.",
    },
    {
      id: "2",
      category: "시스템 설계",
      difficulty: "어려움",
      question: "수백만 명의 사용자를 처리할 수 있는 실시간 채팅 애플리케이션을 설계해보세요.",
    },
    {
      id: "3",
      category: "알고리즘",
      difficulty: "쉬움",
      question: "내장 메서드를 사용하지 않고 문자열을 뒤집는 함수를 구현해보세요.",
    },
    {
      id: "4",
      category: "TypeScript",
      difficulty: "보통",
      question: "제네릭 제약조건(generic constraints)을 설명하고 언제 사용하는지 예시를 들어주세요.",
    },
    {
      id: "5",
      category: "JavaScript",
      difficulty: "어려움",
      question: "클로저(Closure)와 스코프 체인에 대해 설명하고, 실제 개발에서 어떻게 활용할 수 있는지 예시를 들어주세요.",
    },
    {
      id: "6",
      category: "데이터베이스",
      difficulty: "보통",
      question: "관계형 데이터베이스에서 인덱스의 역할과 종류, 그리고 언제 사용해야 하는지 설명해주세요.",
    },
  ], [])

  // 생성된 질문이 있으면 그것만 사용, 없으면 기본 질문 사용
  const allQuestions = generatedQuestions.length > 0 ? generatedQuestions : questions

  // 질문 생성 함수
  const generateQuestionsFromConversation = useCallback(async () => {
    try {
      // 메시지가 없거나 너무 적으면 질문 생성하지 않음
      if (messages.length < 2) {
        console.log('메시지가 너무 적어서 질문 생성하지 않음:', messages.length)
        return
      }

      // 최근 5초 이내에 질문을 생성했다면 건너뛰기 (무한 호출 방지)
      const now = Date.now()
      if (now - lastQuestionGenerationRef.current < 5000) {
        console.log('최근에 질문을 생성했으므로 건너뛰기')
        return
      }
      lastQuestionGenerationRef.current = now

      // 최근 10개 메시지 가져오기
      const recentMessages = messages.slice(-10).map(msg => ({
        role: msg.sender === "interviewer" ? "assistant" : "user",
        content: msg.content
      }))

      console.log('질문 생성 요청, 메시지 개수:', messages.length, '전송할 메시지:', recentMessages)

      const response = await fetch(getLLMApiUrl(LLM_CONFIG.ENDPOINTS.GENERATE_QUESTIONS), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: recentMessages,  // 지금까지 대화 목록 10개
          questions: questions  // 기본 질문만 사용
        })
      })

      if (!response.ok) {
        throw new Error(`질문 생성 실패: ${response.status}`)
      }

      const data = await response.json()
      console.log('받은 응답 데이터:', data)
      
      if (data.questions && Array.isArray(data.questions)) {
        // 서버에서 반환된 질문들로 완전히 교체
        setGeneratedQuestions(data.questions)
      } else {
        console.warn('응답에서 questions 배열을 찾을 수 없음:', data)
        setGeneratedQuestions([])
      }
    } catch (error) {
      console.error('질문 생성 중 오류 발생:', error)
    }
  }, [messages, questions])
  
  const filteredQuestions = allQuestions.filter((q) => {
    const difficultyMatch = selectedDifficulty === "all" || q.difficulty === selectedDifficulty
    const topicMatch = selectedTopic === "all" || q.category.toLowerCase().includes(selectedTopic.toLowerCase())
    return difficultyMatch && topicMatch
  })

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // 메시지가 추가될 때마다 질문 생성
  useEffect(() => {
    if (messages.length >= 2 && isInterviewStarted) {
      console.log('메시지 변경 감지, 질문 생성 시작. 메시지 개수:', messages.length)
      generateQuestionsFromConversation()
    }
  }, [messages, isInterviewStarted, generateQuestionsFromConversation])

  // 화자 ID를 speaker로 매핑하는 함수
  const getSpeakerFromId = (speakerId: string): "candidate" | "interviewer" => {
    // 화자 ID가 "Guest-0" 또는 첫 번째 화자인 경우 면접관으로 가정
    // 그 외의 경우 지원자로 가정
    if (speakerId === "Guest-1" || speakerId === "1") {
      return "interviewer"
    }
    return "candidate"
  }



  // 지원자 상태에 따른 리다이렉트 (현재 세션에서 시작한 면접은 제외)
  useEffect(() => {
    if (candidate && !isInterviewStarted) {
      if (candidate.status === "COMPLETED") {
        // 완료된 면접은 리뷰 페이지로 리다이렉트
        router.push(`/review/${candidate.id}`)
      } else if (candidate.status === "INTERVIEWING") {
        // 이미 진행 중인 면접은 홈으로 리다이렉트 (현재 세션에서 시작한 경우는 제외)
        router.push("/")
      }
    }
  }, [candidate, router, isInterviewStarted])

  useEffect(() => {
    if (isInterviewStarted) {
      intervalRef.current = setInterval(() => {
        setInterviewDuration((prev) => prev + 1)
      }, 1000)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isInterviewStarted])

  const startRecording = async () => {
    try {
      setCurrentTranscript('서버 연결 중...')
      await sttFromMic()
      setIsRecording(true)
      setCurrentSpeaker(nextSpeaker)
    } catch (error) {
      console.error('Error starting recording:', error)
      setCurrentTranscript('')
      
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          alert('마이크 접근 권한이 거부되었습니다. 브라우저 설정에서 마이크 권한을 허용해주세요.')
        } else if (error.name === 'NotFoundError') {
          alert('마이크를 찾을 수 없습니다. 마이크가 연결되어 있는지 확인해주세요.')
        } else {
          alert('음성 녹음을 시작할 수 없습니다. 다시 시도해주세요.')
        }
      } else {
        alert('마이크 접근 권한이 필요합니다.')
      }
    }
  }

  // 화자 분리 기능이 포함된 음성인식 함수
  async function sttFromMic() {
    return new Promise<void>(async (resolve, reject) => {
      try {
        // 1. 서버 연결 및 토큰 획득
        console.log('🔄 서버 연결 시작...')
        setCurrentTranscript('서버에 연결 중...')
        
        const tokenObj = await getTokenOrRefresh()
        const speechConfig = speechsdk.SpeechConfig.fromAuthorizationToken(tokenObj.authToken, tokenObj.region)
        speechConfig.speechRecognitionLanguage = 'ko-KR'
        
        console.log('✅ 서버 연결 완료, 마이크 설정 중...')
        setCurrentTranscript('마이크 설정 중...')
        
        // 2. 마이크 설정
        const audioConfig = speechsdk.AudioConfig.fromDefaultMicrophoneInput()
        
        // 3. ConversationTranscriber 생성
        const conversationTranscriber = new speechsdk.ConversationTranscriber(speechConfig, audioConfig)
        recognizerRef.current = conversationTranscriber

        // 세션 시작 이벤트 - 실제 연결 완료 시점
        conversationTranscriber.sessionStarted = (sender, e) => {
          console.log('🎤 ConversationTranscriber 세션 시작')
          console.log('SessionId:', e.sessionId)
          setCurrentTranscript('마이크에 대고 말씀해주세요...')
          resolve() // 여기서 Promise 완료
        }

        // 세션 종료
        conversationTranscriber.sessionStopped = (sender, e) => {
          console.log('🛑 ConversationTranscriber 세션 종료')
          console.log('SessionId:', e.sessionId)
          setCurrentTranscript('')
        }

        // 실시간 중간 결과 처리 (화자 ID 포함) - 출력 안함
        conversationTranscriber.transcribing = (sender, e) => {
          console.log(`🔄 TRANSCRIBING: Text=${e.result.text} Speaker=${e.result.speakerId}`)
          // 중간 결과는 UI에 표시하지 않음
        }

        // 최종 결과 처리 (화자 ID 포함)
        conversationTranscriber.transcribed = (sender, e) => {
          if (e.result.reason === speechsdk.ResultReason.RecognizedSpeech) {
            console.log(`✅ TRANSCRIBED: Text=${e.result.text} Speaker=${e.result.speakerId}`)
            // 화자 ID를 기반으로 speaker 결정
            const speaker = getSpeakerFromId(e.result.speakerId)
            addTranscriptAsMessage(e.result.text, speaker, e.result.speakerId)
          } else {
            console.log('ERROR: Speech was cancelled or could not be recognized.')
          }
        }

        // 에러 처리
        conversationTranscriber.canceled = (sender, e) => {
          console.error('❌ ConversationTranscriber 취소:', e.errorDetails)
          setCurrentTranscript('')
          reject(new Error(`음성 인식 오류: ${e.errorDetails}`))
        }

        // 4. 연속 인식 시작
        console.log('🔄 음성 인식 시작...')
        conversationTranscriber.startTranscribingAsync(
          () => {
            console.log('🎤 화자 분리 연속 음성 인식 시작됨')
            // sessionStarted에서 resolve하므로 여기서는 하지 않음
          },
          (err: string) => {
            console.error('음성 인식 시작 실패:', err)
            setCurrentTranscript('')
            reject(new Error(`음성 인식을 시작할 수 없습니다: ${err}`))
          }
        )
      } catch (error) {
        console.error('sttFromMic 오류:', error)
        setCurrentTranscript('')
        reject(error)
      }
    })
  }



  const stopRecording = async () => {
    if (isRecording && recognizerRef.current) {
      try {
        recognizerRef.current.stopTranscribingAsync(
          () => {
            console.log('🛑 화자 분리 음성 인식 중지')
          },
          (err: string) => {
            console.error('음성 인식 중지 실패:', err)
          }
        )
        recognizerRef.current.close()
        recognizerRef.current = null
      } catch (error) {
        console.error('Error stopping recording:', error)
      } finally {
        setIsRecording(false)
        setCurrentSpeaker(null)
        
        // Add current transcript as message if exists
        if (currentTranscript.trim() && !currentTranscript.includes('마이크에 대고') && !currentTranscript.includes('인식할 수 없습니다')) {
          addTranscriptAsMessage(currentTranscript)
          setCurrentTranscript("")
        }
      }
    }
  }




  const addTranscriptAsMessage = async (transcript: string, speaker?: "candidate" | "interviewer", speakerId?: string) => {
    if (transcript.trim()) {
      const currentSpeakerValue = speaker || nextSpeaker
      
      const message: Message = {
        id: Date.now().toString(),
        sender: currentSpeakerValue,
        content: transcript,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        speakerId: speakerId
      }
      
      // 먼저 UI에 메시지 추가
      setMessages((prev) => [...prev, message])
      setCurrentSpeaker(currentSpeakerValue)
      
      // API 호출
      try {
        const response = await fetch(getApiUrl(API_CONFIG.ENDPOINTS.CONVERSATION), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            content: transcript,
            isManager: currentSpeakerValue === "interviewer",
            applicant: {
              id: parseInt(candidateId)
            }
          })
        })

        if (!response.ok) {
          throw new Error(`메시지 저장 실패: ${response.status}`)
        }
      } catch (error) {
        console.error('메시지 저장 중 오류 발생:', error)
      }
      
      // 다음 화자 설정 (번갈아가며)
      if (!speaker) {
        setNextSpeaker(nextSpeaker === "candidate" ? "interviewer" : "candidate")
      }
    }
  }

  const startInterview = async () => {
    try {
      // SWR Mutation을 사용한 상태 변경
      await updateStatus({ status: 'INTERVIEWING' })
      
      console.log('상태가 INTERVIEWING으로 변경되었습니다')
      
      // 기존 로직 실행
      setIsInterviewStarted(true)
      
      // 화자 상태 초기화
      setNextSpeaker("interviewer")
    } catch (error) {
      console.error('면접 시작 중 오류 발생:', error)
      alert('면접을 시작할 수 없습니다. 다시 시도해주세요.')
    }
  }

  const stopInterview = async () => {
    try {
      // 면접 종료 시 상태를 COMPLETED로 변경
      await updateStatus({ status: 'COMPLETED' })
      
      console.log('상태가 COMPLETED로 변경되었습니다')
      
      setIsInterviewStarted(false)
      stopRecording()
      
      // 상태 변경 후 지원자 상세 페이지로 이동
      router.push(`/candidates/${candidate?.id}`)
      
    } catch (error) {
      console.error('면접 종료 중 오류 발생:', error)
      alert('면접을 종료할 수 없습니다. 다시 시도해주세요.')
    }
  }

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording()
    } else {
      startRecording()
    }
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "쉬움":
        return "bg-green-100 text-green-800"
      case "보통":
        return "bg-yellow-100 text-yellow-800"
      case "어려움":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  if (isLoading) {
    return (
      <div className="h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">지원자 정보를 불러오는 중...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-800 mb-4">데이터를 불러올 수 없습니다</h1>
          <p className="text-slate-600 mb-4">서버 연결에 문제가 발생했습니다.</p>
          <Button onClick={() => window.location.reload()}>다시 시도</Button>
        </div>
      </div>
    )
  }

  if (!candidate) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-800 mb-4">지원자를 찾을 수 없습니다</h1>
          <Link href="/">
            <Button>개요로 돌아가기</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen bg-slate-50 flex flex-col">
      {/* Microsoft Speech SDK 표시 */}
      <div className="bg-green-100 border-b border-green-200 p-2 text-center">
        <p className="text-green-800 text-sm font-medium">🚀 Microsoft Speech SDK - 실시간 브라우저 음성 인식 + 화자 분리</p>
      </div>
      
      <div className="flex h-full">
        {/* Main Interview Area */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="bg-white border-b border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarFallback className="bg-blue-100 text-blue-600 font-semibold">
                      {candidate.username
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h2 className="font-semibold text-slate-800">{candidate.username}</h2>
                    <p className="text-sm text-slate-600">{candidate.position.title}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div
                    className={`flex items-center gap-2 ${isInterviewStarted ? "text-green-600" : "text-slate-400"}`}
                  >
                    <div
                      className={`w-3 h-3 rounded-full ${isInterviewStarted ? "bg-green-500 animate-pulse" : "bg-slate-300"}`}
                    ></div>
                    <span className="text-sm font-medium">{isInterviewStarted ? "면접중" : "시작 전"}</span>
                  </div>

                  {isInterviewStarted && (
                    <div className="flex items-center gap-1 text-sm text-slate-500">
                      <Clock className="h-4 w-4" />
                      <span>{formatDuration(interviewDuration)}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setShowQuestions(!showQuestions)}>
                  질문 {showQuestions ? "숨기기" : "보기"}
                </Button>

                {!isInterviewStarted ? (
                  <Button 
                    onClick={startInterview} 
                    className="bg-green-600 hover:bg-green-700"
                    disabled={isUpdatingStatus}
                  >
                    <Play className="h-4 w-4 mr-2" />
                    {isUpdatingStatus ? "시작 중..." : "면접 시작"}
                  </Button>
                ) : (
                  <Button 
                    onClick={stopInterview} 
                    variant="destructive"
                    disabled={isUpdatingStatus}
                  >
                    <Square className="h-4 w-4 mr-2" />
                    {isUpdatingStatus ? "종료 중..." : "면접 종료"}
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Recording Status */}
          {isInterviewStarted && (
            <div className="bg-blue-50 border-b border-blue-200 p-3">
              <div className="flex items-center justify-end gap-4">
                <Alert className="border-blue-200 bg-blue-50 p-2 w-auto">
                  <AlertDescription className="text-blue-700 text-sm">
                    🎤 Microsoft Speech SDK 실시간 음성 인식 + 화자 분리가 활성화되었습니다. 모든 대화가 자동으로 텍스트로 변환되고 화자를 구분합니다.
                  </AlertDescription>
                </Alert>
                
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={isRecording ? "destructive" : "default"}
                      onClick={toggleRecording}
                      className="flex items-center gap-2"
                    >
                      {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                      {isRecording ? "녹음 중지" : "녹음 시작"}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {!isInterviewStarted ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Mic className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="text-lg font-medium text-slate-800 mb-2">면접 시작 준비 완료</h3>
                <p className="text-slate-600 mb-4">
                  &ldquo;면접 시작&rdquo;을 클릭하여 Microsoft Speech SDK 실시간 음성 인식 + 화자 분리를 시작하세요
                </p>
                <p className="text-sm text-slate-500">
                  브라우저에서 직접 음성을 인식하여 실시간으로 대화를 텍스트로 변환하고 화자를 자동으로 구분합니다
                </p>
              </div>
            ) : (
              <>
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${message.sender === "candidate" ? "justify-start" : "justify-end"}`}
                  >
                    {message.sender === "candidate" && (
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="bg-slate-100 text-slate-600">
                          <User className="h-4 w-4" />
                        </AvatarFallback>
                      </Avatar>
                    )}

                    <div
                      className={`max-w-md rounded-lg p-3 ${
                        message.sender === "candidate" ? "bg-white border border-slate-200" : "bg-blue-600 text-white"
                      } ${message.isTranscribing ? "animate-pulse" : ""}`}
                    >
                      <p className="text-sm">{message.content}</p>
                      <div className="flex items-center justify-between mt-1">
                        <p
                          className={`text-xs ${
                            message.sender === "candidate" ? "text-slate-500" : "text-blue-100"
                          }`}
                        >
                          {message.timestamp}
                        </p>
                        {message.speakerId && (
                          <span
                            className={`text-xs px-2 py-1 rounded-full ${
                              message.sender === "candidate" 
                                ? "bg-slate-100 text-slate-600" 
                                : "bg-blue-500 text-blue-100"
                            }`}
                          >
                            👤 {message.sender === "candidate" ? candidate?.username : "면접관"}
                          </span>
                        )}
                      </div>
                    </div>

                    {message.sender === "interviewer" && (
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="bg-blue-100 text-blue-600">
                          <User className="h-4 w-4" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                ))}
                
                {/* 연결 상태 및 준비 상태 표시 */}
                {currentTranscript && currentTranscript.includes('연결') && (
                  <div className="flex justify-center">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center gap-3">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                      <p className="text-blue-700 text-sm font-medium">{currentTranscript}</p>
                    </div>
                  </div>
                )}
                
                {/* 마이크 준비 상태 표시 */}
                {currentTranscript && currentTranscript.includes('마이크에 대고') && (
                  <div className="flex justify-center">
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
                      <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                      <p className="text-green-700 text-sm font-medium">{currentTranscript}</p>
                    </div>
                  </div>
                )}
                
                <div ref={messagesEndRef} />
              </>
            )}
          </div>
        </div>

        {/* Question Recommendation Sidebar */}
        {showQuestions && (
          <div className="w-96 bg-white border-l border-slate-200 flex flex-col">
            <div className="p-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-800 mb-4">추천 질문</h2>

              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-slate-600 mb-1 block">난이도</label>
                  <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">모든 레벨</SelectItem>
                      <SelectItem value="쉬움">쉬움</SelectItem>
                      <SelectItem value="보통">보통</SelectItem>
                      <SelectItem value="어려움">어려움</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {filteredQuestions.map((question) => (
                <Card key={question.id} className="border border-slate-200">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-xs">
                        {question.category}
                      </Badge>
                      <Badge className={`text-xs ${getDifficultyColor(question.difficulty)}`}>
                        {question.difficulty}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-slate-700">{question.question}</p>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => addTranscriptAsMessage(question.question, "interviewer")}
                      className="w-full"
                    >
                      질문 추가
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

