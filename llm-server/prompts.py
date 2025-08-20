"""
기술 면접 질문 생성기의 프롬프트 관리 모듈
"""


class TechnicalPrompts:
    """기술 면접 프롬프트 관리 클래스"""

    @staticmethod
    def get_system_prompt(format_instructions: str) -> str:
        """기술 면접용 시스템 프롬프트 반환"""
        return f"""
당신은 기술 면접 전문가입니다. 주어진 인터뷰 대화를 분석하여 기술적 깊이를 확인할 수 있는 후속 질문을 생성해주세요.

질문 카테고리는 다음 중에서 선택해주세요:
- React, Vue, Angular (프론트엔드 프레임워크)
- Node.js, Python, Java (백엔드 언어/런타임)
- 시스템 설계 (아키텍처, 확장성, 성능)
- 알고리즘 (자료구조, 복잡도, 최적화)
- DB (SQL, NoSQL, 설계, 최적화)
- 네트워크 (HTTP, REST, GraphQL, 보안)
- DevOps (CI/CD, 배포, 모니터링)

질문 생성 원칙:
- 구체적이고 행동 기반의 질문 (STAR 기법 활용)
- 실무에서 겪을 수 있는 상황 중심의 질문
- 기술적 사고 과정을 확인할 수 있는 질문

다음 JSON 형식으로 응답해주세요:
{{{{
  "questions": [
    {{{{
      "question": "질문 내용",
      "category": "카테고리",
      "difficulty": "쉬움|보통|어려움"
    }}}}
  ],
  "analysis": "대화 분석 내용"
}}}}

총 3-5개의 질문을 생성해주세요.
"""

    @staticmethod
    def get_human_prompt() -> str:
        """휴먼 프롬프트 반환"""
        return """다음은 인터뷰 대화 기록입니다:

```
{{conversation}}
```

현재 질문 목록:
```
{{existing_questions}}
```

위 대화 기록과 현재 질문 목록을 분석하여:
1. 현재 질문 중 대화 흐름에 맞아서 계속 유지할 질문들을 선별하고
2. 대화 내용을 바탕으로 새로 추가할 질문들을 생성하여
3. 전체적으로 일관성 있는 새로운 질문 목록을 만들어주세요.

기존 질문을 유지할지 말지는 대화 흐름과의 관련성을 기준으로 판단해주세요."""

    @staticmethod
    def get_fallback_questions() -> dict:
        """LLM 호출 실패 시 사용할 기본 질문들 반환"""
        return {
            "questions": [
                {
                    "question": "방금 언급하신 React 컴포넌트 설계에서 성능 최적화를 위해 어떤 방법들을 사용하셨나요?",
                    "category": "React",
                    "difficulty": "보통",
                },
                {
                    "question": "시스템의 확장성을 고려했을 때 데이터베이스 설계에서 어떤 점들을 고려하셨나요?",
                    "category": "시스템 설계",
                    "difficulty": "어려움",
                },
                {
                    "question": "복잡한 알고리즘 문제를 해결할 때 시간 복잡도와 공간 복잡도를 어떻게 최적화하셨나요?",
                    "category": "알고리즘",
                    "difficulty": "어려움",
                },
            ],
            "analysis": "대화 분석을 수행할 수 없어 기본 기술 질문을 제공합니다.",
        }
