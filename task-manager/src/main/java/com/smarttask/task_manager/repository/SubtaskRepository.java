package com.smarttask.task_manager.repository;

import com.smarttask.task_manager.entity.Subtask;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SubtaskRepository extends JpaRepository<Subtask, Long> {
    List<Subtask> findByTaskTaskIdOrderBySubtaskIdAsc(Long taskId);
    Optional<Subtask> findBySubtaskIdAndTaskTaskId(Long subtaskId, Long taskId);
    long countByTaskTaskId(Long taskId);
    long countByTaskTaskIdAndIsCompletedTrue(Long taskId);
}