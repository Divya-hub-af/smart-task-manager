package com.smarttask.task_manager.controller;

import com.smarttask.task_manager.dto.ApiResponses.MessageResponse;
import com.smarttask.task_manager.dto.ApiResponses.ProductivityReportResponse;
import com.smarttask.task_manager.dto.ApiResponses.TaskItem;
import com.smarttask.task_manager.entity.Subtask;
import com.smarttask.task_manager.entity.Task;
import com.smarttask.task_manager.service.TaskService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    public record TaskRequest(
            String title,
            String description,
            Task.Priority priority,
            Task.Status status,
            LocalDate dueDate
    ) {}

    public record StatusRequest(Task.Status status) {}
    public record SubtaskRequest(String title) {}

    @GetMapping
    public List<TaskItem> listTasks(
            Authentication auth,
            @RequestParam(required = false) Task.Status status,
            @RequestParam(required = false) Task.Priority priority) {
        return taskService.getTasks(auth.getName(), status, priority);
    }

    @PostMapping
    public ResponseEntity<TaskItem> createTask(Authentication auth, @RequestBody TaskRequest req) {
        TaskItem created = taskService.createTask(
                auth.getName(), req.title(), req.description(), req.priority(), req.status(), req.dueDate()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{taskId}")
    public TaskItem updateTask(
            Authentication auth,
            @PathVariable Long taskId,
            @RequestBody TaskRequest req) {
        return taskService.updateTask(
                auth.getName(), taskId, req.title(), req.description(), req.priority(), req.status(), req.dueDate()
        );
    }

    @PatchMapping("/{taskId}/status")
    public TaskItem updateStatus(
            Authentication auth,
            @PathVariable Long taskId,
            @RequestBody StatusRequest req) {
        return taskService.updateStatus(auth.getName(), taskId, req.status());
    }

    @DeleteMapping("/{taskId}")
    public MessageResponse deleteTask(Authentication auth, @PathVariable Long taskId) {
        taskService.deleteTask(auth.getName(), taskId);
        return new MessageResponse("Task deleted");
    }

    @GetMapping("/{taskId}/subtasks")
    public List<Subtask> getSubtasks(Authentication auth, @PathVariable Long taskId) {
        return taskService.getSubtasks(auth.getName(), taskId);
    }

    @PostMapping("/{taskId}/subtasks")
    public ResponseEntity<Subtask> addSubtask(
            Authentication auth,
            @PathVariable Long taskId,
            @RequestBody SubtaskRequest req) {
        Subtask created = taskService.addSubtask(auth.getName(), taskId, req.title());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/{taskId}/subtasks/{subtaskId}/toggle")
    public Subtask toggleSubtask(
            Authentication auth,
            @PathVariable Long taskId,
            @PathVariable Long subtaskId) {
        return taskService.toggleSubtask(auth.getName(), taskId, subtaskId);
    }

    @DeleteMapping("/{taskId}/subtasks/{subtaskId}")
    public MessageResponse deleteSubtask(
            Authentication auth,
            @PathVariable Long taskId,
            @PathVariable Long subtaskId) {
        taskService.deleteSubtask(auth.getName(), taskId, subtaskId);
        return new MessageResponse("Subtask deleted");
    }

    @GetMapping("/calendar")
    public List<TaskItem> calendar(
            Authentication auth,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return taskService.getCalendarTasks(auth.getName(), start, end);
    }

    @GetMapping("/reminders")
    public List<TaskItem> reminders(
            Authentication auth,
            @RequestParam(defaultValue = "3") int daysAhead) {
        return taskService.getReminders(auth.getName(), daysAhead);
    }

    @GetMapping("/reports")
    public ProductivityReportResponse reports(Authentication auth) {
        return taskService.getProductivityReport(auth.getName());
    }
}