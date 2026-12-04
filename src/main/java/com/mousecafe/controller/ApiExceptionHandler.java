package com.mousecafe.controller;

import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(org.springframework.dao.DataAccessException.class)
    public ResponseEntity<?> database() {
        return ResponseEntity.status(503).body(
            Map.of("message", "数据库暂时不可用，请检查 MySQL 配置后重试")
        );
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> status(ResponseStatusException e) {
        return ResponseEntity.status(e.getStatusCode()).body(
            Map.of("message", e.getReason() == null ? "请求失败" : e.getReason())
        );
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<?> invalid() {
        return ResponseEntity.badRequest().body(
            Map.of("message", "杯子组成无效：浓缩只能为0或1，水和奶必须为布尔值")
        );
    }
}
