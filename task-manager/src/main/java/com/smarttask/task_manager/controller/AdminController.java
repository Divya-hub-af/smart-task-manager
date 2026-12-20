package com.smarttask.task_manager.controller;

import com.smarttask.task_manager.dto.ApiResponses.ActiveStatusResponse;
import com.smarttask.task_manager.dto.ApiResponses.ActivityLogItem;
import com.smarttask.task_manager.dto.ApiResponses.AdminStatsResponse;
import com.smarttask.task_manager.dto.ApiResponses.AdminUserItem;
import com.smarttask.task_manager.service.AdminService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    public record ActiveRequest(boolean active) {}

    @GetMapping("/users")
    public List<AdminUserItem> users() {
        return adminService.getAllUsers();
    }

    @PatchMapping("/users/{userId}/active")
    public ActiveStatusResponse setActive(
            Authentication auth,
            @PathVariable Long userId,
            @RequestBody ActiveRequest req) {
        return adminService.setUserActive(auth.getName(), userId, req.active());
    }

    @GetMapping("/stats")
    public AdminStatsResponse stats() {
        return adminService.getStats();
    }

    @GetMapping("/activity-logs")
    public List<ActivityLogItem> activityLogs() {
        return adminService.getActivityLogs();
    }
}