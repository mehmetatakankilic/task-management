package com.mehmetatakankilic.taskmanagement.api.task;

import com.mehmetatakankilic.taskmanagement.api.task.TaskDtos.TaskSummaryResponse;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.task.TaskService;
import com.mehmetatakankilic.taskmanagement.shared.paging.PageResponse;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/me/tasks")
public class MyTasksController {

    private final TaskService taskService;

    public MyTasksController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public PageResponse<TaskSummaryResponse> listMyTasks(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = taskService.listMyTasks(actor, PageRequest.of(Math.max(page, 0), safeSize));
        return new PageResponse<>(
                result.items().stream().map(TaskSummaryResponse::from).toList(),
                result.page(),
                result.size(),
                result.totalElements(),
                result.totalPages()
        );
    }
}
