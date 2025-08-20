import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from models import GenerateRequest
from question_generator import QuestionGenerator

app = FastAPI()

# CORS 설정
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # 프론트엔드 주소
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/generate")
async def generate_questions(request: GenerateRequest):
    question_generator = QuestionGenerator()
    result = question_generator.generate_questions(request.messages, request.questions)

    # 질문들에 ID 할당
    questions_with_id = []
    for i, q in enumerate(result.questions, 1):
        question_dict = q.model_dump() if hasattr(q, "model_dump") else q
        question_dict["id"] = str(i)
        questions_with_id.append(question_dict)

    return {
        "status": "OK",
        "questions": questions_with_id,
        "analysis": result.analysis,
    }


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
