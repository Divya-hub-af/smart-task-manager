package com.smarttask.task_manager.repository;

import com.smarttask.task_manager.entity.ActivityLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {
    List<ActivityLog> findTop50ByOrderByCreatedAtDesc();
    List<ActivityLog> findByUserUserIdOrderByCreatedAtDesc(Long userId);
}