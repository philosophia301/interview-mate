package studyGroup.interviewAI.dto;

import java.time.LocalDateTime;

public record CalenderResponse(
        String title,
        LocalDateTime time
) {
}
