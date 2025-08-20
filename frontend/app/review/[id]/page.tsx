"use client"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { API_CONFIG, getApiUrl } from "@/lib/config"
import { Bot, User } from "lucide-react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useEffect, useRef } from "react"
import useSWR from "swr"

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
  isManager?: boolean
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

  // 대화 데이터 API 호출
  const { data: conversations, error: conversationError, isLoading: isConversationLoading } = useSWR<Message[]>(
    candidateId ? getApiUrl(`${API_CONFIG.ENDPOINTS.CONVERSATION}?applicantId=${candidateId}`) : null,
    fetcher
  )

  // 대화 데이터는 API에서 가져오므로 로컬 state 제거
  
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [conversations])



  if (isLoading || isConversationLoading) {
    return (
      <div className="h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">
            {isLoading ? "지원자 정보를 불러오는 중..." : "대화 내역을 불러오는 중..."}
          </p>
        </div>
      </div>
    )
  }

  if (error || conversationError) {
    return (
      <div className="h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-800 mb-4">데이터를 불러올 수 없습니다</h1>
          <p className="text-slate-600 mb-4">
            {error ? "지원자 정보" : "대화 내역"} 불러오기에 실패했습니다.
          </p>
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
                    className={`flex items-center gap-2 text-green-600`}
                  >
                    <div
                      className={`w-3 h-3 rounded-full bg-green-500 animate-pulse`}
                    ></div>
                    <span className="text-sm font-medium">면접 완료</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {conversations && conversations.length > 0 ? (
              <>
                {conversations.map((message) => {
                  const sender = message.isManager ? "interviewer" : "candidate"
                  return (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${sender === "candidate" ? "justify-start" : "justify-end"}`}
                  >
                    {sender === "candidate" && (
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="bg-slate-100 text-slate-600">
                          <User className="h-4 w-4" />
                        </AvatarFallback>
                      </Avatar>
                    )}

                    <div
                      className={`max-w-md rounded-lg p-3 ${
                        sender === "candidate" ? "bg-white border border-slate-200" : "bg-blue-600 text-white"
                      }`}
                    >
                      <p className="text-sm">{message.content}</p>
                      <p
                        className={`text-xs mt-1 ${
                          sender === "candidate" ? "text-slate-500" : "text-blue-100"
                        }`}
                      >
                        {message.timestamp}
                      </p>
                    </div>

                    {sender === "interviewer" && (
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="bg-blue-100 text-blue-600">
                          <Bot className="h-4 w-4" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                  )
                })}
                <div ref={messagesEndRef} />
              </>
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center text-slate-500">
                  <p className="text-lg font-medium mb-2">대화 내역이 없습니다</p>
                  <p className="text-sm">아직 면접이 진행되지 않았거나 대화 내역이 저장되지 않았습니다.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
