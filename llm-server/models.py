"""
데이터 모델 정의 모듈
"""

from typing import List, Literal

from pydantic import BaseModel, Field


class Message(BaseModel):
    """대화 메시지 모델"""

    role: Literal["assistant", "user"]  # "assistant" 또는 "user"
    content: str


class ConversationLog(BaseModel):
    """대화 로그 모델"""

    messages: List[Message]


class Question(BaseModel):
    """인터뷰 질문 모델"""

    id: str
    question: str
    category: str
    difficulty: Literal["쉬움", "보통", "어려움"]


class QuestionLog(BaseModel):
    """질문 로그 모델"""

    questions: List[Question]


class InterviewQuestion(BaseModel):
    """인터뷰 질문 모델 (상세)"""

    question: str = Field(description="생성된 인터뷰 질문")
    category: str = Field(
        description="질문 카테고리 (React, Vue, 시스템 설계, 알고리즘, DB, 네트워크 등)"
    )
    difficulty: Literal["쉬움", "보통", "어려움"] = Field(description="질문 난이도")


class GenerateRequest(BaseModel):
    """질문 생성 요청 모델"""

    messages: List[Message]
    questions: List[Question]


class QuestionGenerationResult(BaseModel):
    """질문 생성 결과 모델"""

    questions: List[InterviewQuestion] = Field(description="생성된 질문들")
    analysis: str = Field(description="대화 분석 내용")
