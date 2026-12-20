package com.smarttask.task_manager.service;

import com.smarttask.task_manager.dto.ApiResponses.ActiveStatusResponse;
import com.smarttask.task_manager.dto.ApiResponses.ActivityLogItem;
import com.smarttask.task_manager.dto.ApiResponses.AdminStatsResponse;
import com.smarttask.task_manager.dto.ApiResponses.AdminUserItem;
import com.smarttask.task_manager.entity.ActivityLog;
import com.smarttask.task_manager.entity.Task;
import com.smarttask.task_manager.entity.User;
import com.smarttask.task_manager.repository.ActivityLogRepository;
import com.smarttask.task_manager.repository.TaskRepository;
import com.smarttask.task_manager.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final TaskRepository taskRepository;
    private final ActivityLogRepository activityLogRepository;

    public AdminService(
            UserRepository userRepository,
            TaskRepository taskRepository,
            ActivityLogRepository activityLogRepository) {
        this.userRepository = userRepository;
        this.taskRepository = taskRepository;
        this.activityLogRepository = activityLogRepository;
    }

    public List<AdminUserItem> getAllUsers() {
        List<User> users = userRepository.findAllByOrderByCreatedAtDesc();
        List<AdminUserItem> result = new ArrayList<>();
        for (User u : users) {
            result.add(new AdminUserItem(
                    u.getUserId(),
                    u.getName(),
                    u.getEmail(),
                    u.getRole(),
                    u.getActive(),
                    u.getCreatedAt()
            ));
        }
        return result;
    }

    @Transactional
    public ActiveStatusResponse setUserActive(String adminEmail, Long userId, boolean active) {
        User target = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        target.setActive(active);
        User saved = userRepository.save(target);

        userRepository.findByEmail(adminEmail.trim().toLowerCase()).ifPresent(admin -> {
            ActivityLog log = new ActivityLog();
            log.setUser(admin);
            log.setAction(active ? "USER_ACTIVATED" : "USER_DEACTIVATED");
            log.setEntityType("USER");
            log.setEntityId(userId);
            activityLogRepository.save(log);
        });

        return new ActiveStatusResponse(saved.getUserId(), saved.getActive());
    }

    public AdminStatsResponse getStats() {
        return new AdminStatsResponse(
                userRepository.count(),
                userRepository.countByActiveTrue(),
                taskRepository.count(),
                taskRepository.countByStatus(Task.Status.TODO),
                taskRepository.countByStatus(Task.Status.IN_PROGRESS),
                taskRepository.countByStatus(Task.Status.COMPLETED)
        );
    }

    public List<ActivityLogItem> getActivityLogs() {
        List<ActivityLog> logs = activityLogRepository.findTop50ByOrderByCreatedAtDesc();
        List<ActivityLogItem> result = new ArrayList<>();
        for (ActivityLog l : logs) {
            result.add(new ActivityLogItem(
                    l.getLogId(),
                    l.getUser() != null ? l.getUser().getUserId() : null,
                    l.getUser() != null ? l.getUser().getEmail() : null,
                    l.getAction(),
                    l.getEntityType(),
                    l.getEntityId(),
                    l.getCreatedAt()
            ));
        }
        return result;
    }
}