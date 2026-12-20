package com.smarttask.task_manager.dto;

import com.smarttask.task_manager.entity.Subtask;
import com.smarttask.task_manager.entity.Task;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class ApiResponses {

    private ApiResponses() {}

    public record MessageResponse(String message) {}

    public record ActiveStatusResponse(Long userId, Boolean active) {}

    public record AdminUserItem(
            Long userId,
            String name,
            String email,
            String role,
            Boolean active,
            LocalDateTime createdAt
    ) {}

    public record AdminStatsResponse(
            long totalUsers,
            long activeUsers,
            long totalTasks,
            long todoTasks,
            long inProgressTasks,
            long completedTasks
    ) {}

    public record ActivityLogItem(
            Long logId,
            Long userId,
            String userEmail,
            String action,
            String entityType,
            Long entityId,
            LocalDateTime createdAt
    ) {}

    public record TaskItem(
            Long taskId,
            String title,
            String description,
            Task.Priority priority,
            Task.Status status,
            LocalDate dueDate,
            long subtasksTotal,
            long subtasksCompleted
    ) {}

    public record ProductivityReportResponse(
            long totalTasks,
            long todoCount,
            long inProgressCount,
            long completedCount,
            double completionRatePercent
    ) {}

    public record SubtaskListWrapper(List<Subtask> subtasks) {}
}