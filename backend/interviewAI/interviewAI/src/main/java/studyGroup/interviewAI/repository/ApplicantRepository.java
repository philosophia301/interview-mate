package studyGroup.interviewAI.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import studyGroup.interviewAI.entity.Applicant;
import studyGroup.interviewAI.entity.ApplicationStatus;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ApplicantRepository extends JpaRepository<Applicant, Long> {
    
    // 연관 엔티티와 함께 조회
    @Query("SELECT a FROM Applicant a " +
           "JOIN FETCH a.position " +
           "JOIN FETCH a.experience")
    List<Applicant> findAllWithPositionAndExperience();
    
    // ID로 연관 엔티티와 함께 조회
    @Query("SELECT a FROM Applicant a " +
           "JOIN FETCH a.position " +
           "JOIN FETCH a.experience " +
           "WHERE a.id = :id")
    Optional<Applicant> findByIdWithPositionAndExperience(Long id);
    
    // 모든 연관 엔티티와 기술스택까지 함께 조회
    @Query("SELECT DISTINCT a FROM Applicant a " +
           "JOIN FETCH a.position " +
           "JOIN FETCH a.experience " +
           "LEFT JOIN FETCH a.applicantTechs at " +
           "LEFT JOIN FETCH at.techStack")
    List<Applicant> findAllWithAllRelations();
    
    // ID로 모든 연관 엔티티와 기술스택까지 함께 조회
    @Query("SELECT DISTINCT a FROM Applicant a " +
           "JOIN FETCH a.position " +
           "JOIN FETCH a.experience " +
           "LEFT JOIN FETCH a.applicantTechs at " +
           "LEFT JOIN FETCH at.techStack " +
           "WHERE a.id = :id")
    Optional<Applicant> findByIdWithAllRelations(Long id);
    
    // 상태별 지원자 수 카운트
    long countByStatus(ApplicationStatus status);

    @Query("SELECT e FROM Applicant e WHERE e.applyAt >= :startDate AND e.applyAt < :endDate")
    List<Applicant> findByDateBetween(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
} 