package studyGroup.interviewAI.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import studyGroup.interviewAI.entity.Conversation;

import java.util.List;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {
    // 특정 지원자의 대화 조회
    List<Conversation> findByApplicantIdOrderById(Long applicantId);
} 