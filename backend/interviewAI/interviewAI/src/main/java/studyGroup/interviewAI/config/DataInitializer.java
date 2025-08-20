package studyGroup.interviewAI.config;

import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Component;
import studyGroup.interviewAI.entity.Experience;
import studyGroup.interviewAI.entity.Position;
import studyGroup.interviewAI.entity.TechStack;
import studyGroup.interviewAI.entity.Manager;
import studyGroup.interviewAI.entity.Applicant;
import studyGroup.interviewAI.entity.ApplicantTech;
import studyGroup.interviewAI.entity.ApplicationStatus;
import studyGroup.interviewAI.entity.Interview;
import studyGroup.interviewAI.entity.Conversation;
import studyGroup.interviewAI.service.ExperienceService;
import studyGroup.interviewAI.service.PositionService;
import studyGroup.interviewAI.service.TechStackService;
import studyGroup.interviewAI.service.ManagerService;
import studyGroup.interviewAI.service.ApplicantService;
import studyGroup.interviewAI.service.ApplicantTechService;
import studyGroup.interviewAI.service.InterviewService;
import studyGroup.interviewAI.service.ConversationService;

import java.util.List;
import java.util.ArrayList;

@Component
public class DataInitializer {
    
    private final TechStackService techStackService;
    private final ExperienceService experienceService;
    private final PositionService positionService;
    private final ManagerService managerService;
    private final ApplicantService applicantService;
    private final ApplicantTechService applicantTechService;
    private final InterviewService interviewService;
    private final ConversationService conversationService;

    public DataInitializer(TechStackService techStackService, ExperienceService experienceService, PositionService positionService, ManagerService managerService, ApplicantService applicantService, ApplicantTechService applicantTechService, InterviewService interviewService, ConversationService conversationService) {
        this.techStackService = techStackService;
        this.experienceService = experienceService;
        this.positionService = positionService;
        this.managerService = managerService;
        this.applicantService = applicantService;
        this.applicantTechService = applicantTechService;
        this.interviewService = interviewService;
        this.conversationService = conversationService;
    }

    @PostConstruct
    public void initializeData() {
        initManager();
        initTechStacks();
        initExperiences();
        initPositions();
        initTestApplicants();
        initTestInterviews();
    }

    private void initTechStacks() {
        // 기존 데이터가 있는지 확인
        List<TechStack> existingTechStacks = techStackService.findAll();
        if (!existingTechStacks.isEmpty()) {
            System.out.println("기술스택 데이터가 이미 존재합니다. 초기화를 건너뜁니다.");
            return;
        }

        // 초기 기술스택 데이터 생성
        String[] initialTechStacks = {
            "Java", "Spring Boot", "Spring Framework", "Spring Security", "Spring Data JPA",
            "JavaScript", "TypeScript", "React", "Vue.js", "Angular",
            "Node.js", "Express.js", "Nest.js",
            "Python", "Django", "Flask", "FastAPI",
            "MySQL", "PostgreSQL", "MongoDB", "Redis", "Oracle",
            "Docker", "Kubernetes", "Jenkins", "GitLab CI/CD",
            "AWS", "Azure", "Google Cloud Platform",
            "Git", "GitHub", "GitLab", "Bitbucket",
            "HTML", "CSS", "SCSS", "Bootstrap", "Tailwind CSS",
            "JPA", "Hibernate", "MyBatis",
            "Gradle", "Maven", "npm", "Webpack",
            "JUnit", "Mockito", "Jest", "Cypress",
            "Elasticsearch", "Kafka", "RabbitMQ",
            "Linux", "Ubuntu", "CentOS",
            "Nginx", "Apache", "Tomcat"
        };

        for (String techName : initialTechStacks) {
            TechStack techStack = new TechStack();
            techStack.setTitle(techName);
            techStackService.save(techStack);
        }

        System.out.println("✅ 초기 기술스택 데이터 " + initialTechStacks.length + "개가 생성되었습니다.");
    }

    private void initExperiences() {
        // 기존 데이터가 있는지 확인
        List<Experience> existingExperiences = experienceService.findAll();
        if (!existingExperiences.isEmpty()) {
            System.out.println("경험 레벨 데이터가 이미 존재합니다. 초기화를 건너뜁니다.");
            return;
        }

        // 초기 경험 레벨 데이터 생성
        String[] initialExperiences = {
            "1~2년",
            "3~4년", 
            "5~6년",
            "7년 이상"
        };

        for (String expTitle : initialExperiences) {
            Experience experience = new Experience();
            experience.setTitle(expTitle);
            experienceService.save(experience);
        }

        System.out.println("✅ 초기 경험 레벨 데이터 " + initialExperiences.length + "개가 생성되었습니다.");
    }

    private void initPositions() {
        // 기존 데이터가 있는지 확인
        List<Position> existingPositions = positionService.findAll();
        if (!existingPositions.isEmpty()) {
            System.out.println("포지션 데이터가 이미 존재합니다. 초기화를 건너뜁니다.");
            return;
        }

        // 초기 포지션 데이터 생성
        String[] initialPositions = {
            "프론트엔드 개발자",
            "백엔드 개발자", 
            "풀스택 엔지니어",
            "모바일 개발자",
            "DevOps 엔지니어",
            "데이터 엔지니어",
            "UI/UX 디자이너",
            "제품 매니저"
        };

        for (String positionTitle : initialPositions) {
            Position position = new Position();
            position.setTitle(positionTitle);
            positionService.save(position);
        }

        System.out.println("✅ 초기 포지션 데이터 " + initialPositions.length + "개가 생성되었습니다.");
    }

    private void initManager() {
        // 매니저 ID 0이 이미 존재하는지 확인
        if (managerService.findById(0L).isPresent()) {
            System.out.println("매니저 ID 0이 이미 존재합니다. 초기화를 건너뜁니다.");
            return;
        }

        // 매니저 ID 0 생성
        Manager manager = new Manager();
        manager.setId(0L);
        managerService.save(manager);

        System.out.println("✅ 매니저 ID 0이 생성되었습니다.");
    }

    private void initTestApplicants() {
        // 기존 지원자 데이터가 있는지 확인
        List<Applicant> existingApplicants = applicantService.findAll();
        if (!existingApplicants.isEmpty()) {
            System.out.println("지원자 데이터가 이미 존재합니다. 초기화를 건너뜁니다.");
            return;
        }

        // 테스트용 지원자 데이터 생성
        createTestApplicant("김백엔드", "backend@example.com", "서울", 2L, 2L, new Long[]{1L, 2L, 3L, 4L});
        createTestApplicant("이프론트", "frontend@example.com", "부산", 1L, 1L, new Long[]{5L, 6L, 7L, 8L});
        createTestApplicant("박풀스택", "fullstack@example.com", "대구", 3L, 3L, new Long[]{1L, 2L, 5L, 6L, 9L});
        createTestApplicant("최모바일", "mobile@example.com", "인천", 4L, 2L, new Long[]{6L, 7L, 14L, 15L});
        createTestApplicant("정데브옵스", "devops@example.com", "광주", 5L, 3L, new Long[]{25L, 26L, 27L, 28L});
        createTestApplicant("한데이터", "data@example.com", "대전", 6L, 4L, new Long[]{13L, 20L, 21L, 22L});

        System.out.println("✅ 테스트 지원자 6명이 생성되었습니다.");
    }

    private void createTestApplicant(String username, String email, String location, Long positionId, Long experienceId, Long[] techStackIds) {
        Applicant applicant = new Applicant();
        applicant.setUsername(username);
        applicant.setEmail(email);
        applicant.setLocation(location);
        applicant.setGithubUrl("https://github.com/" + username.toLowerCase());
        applicant.setPortfolioUrl("https://portfolio.com/" + username.toLowerCase());
        applicant.setStatus(ApplicationStatus.WAITING);
        
        // Position 설정
        Position position = new Position();
        position.setId(positionId);
        applicant.setPosition(position);
        
        // Experience 설정
        Experience experience = new Experience();
        experience.setId(experienceId);
        applicant.setExperience(experience);
        
        // 지원자 저장 (기술스택은 별도로 처리)
        Applicant savedApplicant = applicantService.save(applicant);
        
        // 기술스택 연결
        List<ApplicantTech> applicantTechs = new ArrayList<>();
        for (Long techStackId : techStackIds) {
            TechStack techStack = techStackService.findById(techStackId).orElse(null);
            if (techStack != null) {
                ApplicantTech applicantTech = new ApplicantTech();
                applicantTech.setApplicant(savedApplicant);
                applicantTech.setTechStack(techStack);
                applicantTechs.add(applicantTech);
            }
        }
        
        // 기술스택 연결 정보 저장
        if (!applicantTechs.isEmpty()) {
            applicantTechService.saveAll(applicantTechs);
            System.out.println("지원자 " + username + " 생성 완료 (ID: " + savedApplicant.getId() + ", 기술스택: " + applicantTechs.size() + "개)");
        } else {
            System.out.println("지원자 " + username + " 생성 완료 (ID: " + savedApplicant.getId() + ", 기술스택: 0개)");
        }
    }

    private void initTestInterviews() {
        // 기존 면접 데이터가 있는지 확인
        List<Interview> existingInterviews = interviewService.findAll();
        if (!existingInterviews.isEmpty()) {
            System.out.println("면접 데이터가 이미 존재합니다. 초기화를 건너뜁니다.");
            return;
        }

        // 지원자들 조회
        List<Applicant> applicants = applicantService.findAll();
        if (applicants.isEmpty()) {
            System.out.println("지원자 데이터가 없어 면접 데이터를 생성할 수 없습니다.");
            return;
        }

        // 매니저 조회 (ID 0)
        Manager manager = managerService.findById(0L).orElse(null);
        if (manager == null) {
            System.out.println("매니저가 없어 면접 데이터를 생성할 수 없습니다.");
            return;
        }

        // 첫 번째 지원자와의 면접 생성 (프론트엔드 개발자)
        if (applicants.size() >= 2) {
            Applicant frontendApplicant = applicants.get(1); // "이프론트"
            Interview interview = createTestInterview(frontendApplicant, manager);
            createMockConversations(interview);
            
            // 면접 완료 처리 (지원자 상태도 COMPLETED로 변경됨)
            interviewService.completeInterview(interview.getId());
            
            System.out.println("✅ 테스트 면접 1개가 생성되고 완료 처리되었습니다 (지원자: " + frontendApplicant.getUsername() + ")");
        }
    }

    private Interview createTestInterview(Applicant applicant, Manager manager) {
        Interview interview = new Interview();
        interview.setApplicant(applicant);
        interview.setManager(manager);
        return interviewService.save(interview);
    }

    private void createMockConversations(Interview interview) {
        // Mock 대화 데이터 배열
        String[][] mockConversations = {
            {"interviewer", "먼저 간단한 자기소개를 부탁드립니다."},
            {"candidate", "안녕하세요. 저는 3년간 프론트엔드 개발을 해온 개발자입니다."},
            {"interviewer", "네, 좋습니다. 주로 어떤 기술 스택을 사용해서 개발하셨나요?"},
            {"candidate", "주로 React와 TypeScript를 사용해서 개발했고, 상태관리는 Redux와 Zustand를 경험했습니다."},
            {"interviewer", "그렇군요. 그럼 가장 기억에 남는 프로젝트가 있다면 소개해 주실 수 있나요?"},
            {"candidate", "E-commerce 플랫폼을 개발했는데, 특히 성능 최적화에 집중했습니다. 코드 스플리팅과 이미지 최적화로 로딩 시간을 50% 단축시켰습니다."},
            {"interviewer", "인상적이네요. 그 과정에서 어려웠던 점은 무엇이었나요?"},
            {"candidate", "초기에는 번들 사이즈가 너무 커서 로딩이 오래 걸렸는데, 분석 도구를 활용해서 불필요한 라이브러리를 제거하고 lazy loading을 적용했습니다."},
            {"interviewer", "문제 해결 능력이 뛰어나시네요. 그럼 이제 본격적인 기술 면접을 시작해보겠습니다."},
            {"candidate", "네, 준비되었습니다."}
        };

        // 대화 생성
        Applicant applicant = interview.getApplicant();
        for (String[] conversation : mockConversations) {
            String speaker = conversation[0];
            String content = conversation[1];
            Boolean isManager = "interviewer".equals(speaker);
            
            Conversation conv = new Conversation();
            conv.setApplicant(applicant);
            conv.setContent(content);
            conv.setIsManager(isManager);
            conversationService.save(conv);
        }
    }
} 