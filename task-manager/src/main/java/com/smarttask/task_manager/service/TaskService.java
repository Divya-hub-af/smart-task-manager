package com.smarttask.task_manager.service;

import com.smarttask.task_manager.dto.ApiResponses.ProductivityReportResponse;
import com.smarttask.task_manager.dto.ApiResponses.TaskItem;
import com.smarttask.task_manager.entity.Subtask;
import com.smarttask.task_manager.entity.Task;
import com.smarttask.task_manager.entity.User;
import com.smarttask.task_manager.repository.SubtaskRepository;
import com.smarttask.task_manager.repository.TaskRepository;
import com.smarttask.task_manager.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final SubtaskRepository subtaskRepository;
    private final UserRepository userRepository;

    public TaskService(
            TaskRepository taskRepository,
            SubtaskRepository subtaskRepository,
            UserRepository userRepository) {
        this.taskRepository = taskRepository;
        this.subtaskRepository = subtaskRepository;
        this.userRepository = userRepository;
    }

    private User requireUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    private Task requireOwnedTask(String email, Long taskId) {
        User user = requireUser(email);
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new RuntimeException("Task not found"));
        if (!task.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("Access denied");
        }
        return task;
    }

    private TaskItem toTaskItem(Task task) {
        List<Subtask> subs = subtaskRepository.findByTaskTaskIdOrderBySubtaskIdAsc(task.getTaskId());
        long total = subs.size();
        long completed = subs.stream().filter(s -> Boolean.TRUE.equals(s.getIsCompleted())).count();
        return new TaskItem(
                task.getTaskId(),
                task.getTitle(),
                task.getDescription(),
                task.getPriority(),
                task.getStatus(),
                task.getDueDate(),
                total,
                completed
        );
    }

    public List<TaskItem> getTasks(String email, Task.Status status, Task.Priority priority) {
        User user = requireUser(email);
        List<Task> tasks = taskRepository.findByUserUserId(user.getUserId());
        return tasks.stream()
                .filter(t -> status == null || t.getStatus() == status)
                .filter(t -> priority == null || t.getPriority() == priority)
                .map(this::toTaskItem)
                .toList();
    }

    @Transactional
    public TaskItem createTask(
            String email,
            String title,
            String description,
            Task.Priority priority,
            Task.Status status,
            LocalDate dueDate) {
        User user = requireUser(email);

        Task task = new Task();
        task.setUser(user);
        task.setTitle(title);
        task.setDescription(description);
        task.setPriority(priority != null ? priority : Task.Priority.MEDIUM);
        task.setStatus(status != null ? status : Task.Status.TODO);
        task.setDueDate(dueDate);

        Task saved = taskRepository.save(task);
        return toTaskItem(saved);
    }

    @Transactional
    public TaskItem updateTask(
            String email,
            Long taskId,
            String title,
            String description,
            Task.Priority priority,
            Task.Status status,
            LocalDate dueDate) {
        Task task = requireOwnedTask(email, taskId);
        if (title != null && !title.isBlank()) {
            task.setTitle(title);
        }
        task.setDescription(description);
        if (priority != null) {
            task.setPriority(priority);
        }
        if (status != null) {
            task.setStatus(status);
        }
        if (dueDate != null) {
            task.setDueDate(dueDate);
        }

        Task saved = taskRepository.save(task);
        return toTaskItem(saved);
    }

    @Transactional
    public TaskItem updateStatus(String email, Long taskId, Task.Status status) {
        Task task = requireOwnedTask(email, taskId);
        if (status != null) {
            task.setStatus(status);
        }
        Task saved = taskRepository.save(task);
        return toTaskItem(saved);
    }

    @Transactional
    public void deleteTask(String email, Long taskId) {
        Task task = requireOwnedTask(email, taskId);
        taskRepository.delete(task);
    }

    public List<Subtask> getSubtasks(String email, Long taskId) {
        Task task = requireOwnedTask(email, taskId);
        return subtaskRepository.findByTaskTaskIdOrderBySubtaskIdAsc(task.getTaskId());
    }

    @Transactional
    public Subtask addSubtask(String email, Long taskId, String title) {
        Task task = requireOwnedTask(email, taskId);
        Subtask subtask = new Subtask();
        subtask.setTask(task);
        subtask.setTitle(title);
        subtask.setIsCompleted(false);
        return subtaskRepository.save(subtask);
    }

    @Transactional
    public Subtask toggleSubtask(String email, Long taskId, Long subtaskId) {
        Task task = requireOwnedTask(email, taskId);
        Subtask subtask = subtaskRepository.findById(subtaskId)
                .filter(s -> s.getTask().getTaskId().equals(task.getTaskId()))
                .orElseThrow(() -> new RuntimeException("Subtask not found"));
        subtask.setIsCompleted(!Boolean.TRUE.equals(subtask.getIsCompleted()));
        return subtaskRepository.save(subtask);
    }

    @Transactional
    public void deleteSubtask(String email, Long taskId, Long subtaskId) {
        Task task = requireOwnedTask(email, taskId);
        Subtask subtask = subtaskRepository.findById(subtaskId)
                .filter(s -> s.getTask().getTaskId().equals(task.getTaskId()))
                .orElseThrow(() -> new RuntimeException("Subtask not found"));
        subtaskRepository.delete(subtask);
    }

    public List<TaskItem> getCalendarTasks(String email, LocalDate start, LocalDate end) {
        User user = requireUser(email);
        return taskRepository.findByUserUserId(user.getUserId()).stream()
                .filter(t -> t.getDueDate() != null && !t.getDueDate().isBefore(start) && !t.getDueDate().isAfter(end))
                .map(this::toTaskItem)
                .toList();
    }

    public List<TaskItem> getReminders(String email, int daysAhead) {
        User user = requireUser(email);
        LocalDate today = LocalDate.now();
        LocalDate cutoff = today.plusDays(Math.max(daysAhead, 0));
        return taskRepository.findByUserUserId(user.getUserId()).stream()
                .filter(t -> t.getStatus() != Task.Status.COMPLETED)
                .filter(t -> t.getDueDate() != null && !t.getDueDate().isAfter(cutoff))
                .map(this::toTaskItem)
                .toList();
    }

    public ProductivityReportResponse getProductivityReport(String email) {
        User user = requireUser(email);
        List<Task> tasks = taskRepository.findByUserUserId(user.getUserId());
        long total = tasks.size();
        long todo = tasks.stream().filter(t -> t.getStatus() == Task.Status.TODO).count();
        long inProgress = tasks.stream().filter(t -> t.getStatus() == Task.Status.IN_PROGRESS).count();
        long completed = tasks.stream().filter(t -> t.getStatus() == Task.Status.COMPLETED).count();
        double rate = total == 0 ? 0.0 : Math.round((completed * 10000.0) / total) / 100.0;
        return new ProductivityReportResponse(total, todo, inProgress, completed, rate);
    }
}