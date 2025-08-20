import json
import os
from typing import Any, Dict, List

from dotenv import load_dotenv
from langchain_core.prompts import ChatPromptTemplate
from langchain_openai import ChatOpenAI

from models import Message, Question, QuestionGenerationResult
from prompts import TechnicalPrompts

# .env 파일에서 환경 변수 로드
load_dotenv()


class QuestionGenerator:
    def __init__(self, model_name: str = "gpt-4o-mini"):
        self.llm = ChatOpenAI(model=model_name)

        system_prompt = TechnicalPrompts.get_system_prompt("")

        self.prompt = ChatPromptTemplate.from_messages(
            [
                ("system", system_prompt),
                ("human", TechnicalPrompts.get_human_prompt()),
            ]
        )

        self.chain = self.prompt | self.llm

    def generate_questions(
        self, conversation_messages: List[Message], question_log: List[Question]
    ) -> QuestionGenerationResult:
        conversation_text = self._format_conversation(conversation_messages)
        existing_questions_text = self._format_existing_questions(question_log)

        try:
            response = self.chain.invoke(
                {
                    "conversation": conversation_text,
                    "existing_questions": existing_questions_text,
                }
            )

            # JSON 응답 파싱
            result_dict = json.loads(response.content)
            return QuestionGenerationResult(**result_dict)
        except Exception as e:
            print(f"질문 생성 중 오류 발생: {e}")
            fallback_data = TechnicalPrompts.get_fallback_questions()
            new_questions = fallback_data.get("questions", [])
            all_questions = new_questions + [q.model_dump() for q in question_log]

            return QuestionGenerationResult(
                questions=all_questions, analysis=fallback_data.get("analysis", "")
            )

    def _format_conversation(self, messages: List[Message]) -> str:
        """대화 메시지를 텍스트로 포맷팅"""
        formatted_lines = []
        for msg in messages:
            speaker_label = "면접관" if msg.role == "assistant" else "지원자"
            formatted_lines.append(f"{speaker_label}: {msg.content}")
        return "\n".join(formatted_lines)

    def _format_existing_questions(self, questions: List[Question]) -> str:
        """기존 질문들을 텍스트로 포맷팅"""
        if not questions:
            return "현재 질문 목록이 없습니다."

        formatted_lines = []
        for i, q in enumerate(questions, 1):
            formatted_lines.append(f"{i}. [{q.category}] {q.question}")
        return "\n".join(formatted_lines)
