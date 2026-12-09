package vn.mathlab.user;

import java.util.List;
import java.util.UUID;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.mathlab.common.CurrentUser;

@RestController
@RequestMapping("/api/admin/teacher-requests")
@PreAuthorize("hasRole('ADMIN')")
class TeacherRequestController {
    record Decision(@NotNull Boolean approve, @Size(max = 500) String reason) {}

    private final TeacherRequests requests;
    private final CurrentUser currentUser;

    TeacherRequestController(TeacherRequests requests, CurrentUser currentUser) {
        this.requests = requests;
        this.currentUser = currentUser;
    }

    @GetMapping
    List<TeacherRequests.Applicant> pending() {
        return requests.pending();
    }

    @PostMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void decide(@PathVariable UUID id, @Valid @RequestBody Decision decision) {
        requests.decide(id, currentUser.requireId(), decision.approve(), decision.reason());
    }
}
