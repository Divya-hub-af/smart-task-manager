package com.smarttask.task_manager.repository;

import com.smarttask.task_manager.entity.Task;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByUserUserId(Long userId);
    long countByStatus(Task.Status status);
}