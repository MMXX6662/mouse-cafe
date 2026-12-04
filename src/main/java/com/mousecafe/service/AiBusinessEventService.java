package com.mousecafe.service;

import com.fasterxml.jackson.databind.*;
import com.mousecafe.model.*;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import org.springframework.stereotype.Service;

@Service
public class AiBusinessEventService {

    public record Choice(String eventId, String reason) {}

    private final ObjectMapper json = new ObjectMapper()
        .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS)
        .enable(com.fasterxml.jackson.core.JsonParser.Feature.STRICT_DUPLICATE_DETECTION);
    private final HttpClient client;
    private final URI endpoint;
    private final String key, model;
    private final Duration timeout;

    public AiBusinessEventService() {
        this(
            HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(8))
                .followRedirects(HttpClient.Redirect.NEVER)
                .build(),
            URI.create("https://api.deepseek.com/chat/completions"),
            System.getenv("DEEPSEEK_API_KEY"),
            Optional.ofNullable(System.getenv("DEEPSEEK_MODEL")).orElse("deepseek-flash"),
            Duration.ofSeconds(8)
        );
    }

    AiBusinessEventService(
        HttpClient client,
        URI endpoint,
        String key,
        String model,
        Duration timeout
    ) {
        this.client = client;
        this.endpoint = endpoint;
        this.key = key;
        this.model = model;
        this.timeout = timeout;
    }

    public Choice select(DailyBusinessStats stats, List<BusinessEvent> candidates)
        throws Exception {
        if (key == null || key.isBlank()) return null;
        var prompt =
            "你是MouseCafe经营事件选择器，只能从candidateEvents选择eventId。不能创造饮料、设备、顾客、机制或未提供的数据。不预测天气或市场。仅返回JSON对象，恰好包含eventId和reason两个字符串字段，reason为50字以内中文说明。不可返回Markdown或数值规则。";
        var input = Map.of("previousDay", stats, "candidateEvents", candidates);
        var body = Map.of(
            "model",
            model,
            "messages",
            List.of(
                Map.of("role", "system", "content", prompt),
                Map.of("role", "user", "content", json.writeValueAsString(input))
            ),
            "response_format",
            Map.of("type", "json_object"),
            "max_tokens",
            256,
            "stream",
            false
        );
        var request = HttpRequest.newBuilder(endpoint)
            .timeout(timeout)
            .header("Authorization", "Bearer " + key)
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)))
            .build();
        // The completion deadline includes body reception. No automatic retry or redirect.
        var future = client.sendAsync(request, HttpResponse.BodyHandlers.ofString());
        HttpResponse<String> response;
        try {
            response = future.get(timeout.toMillis(), java.util.concurrent.TimeUnit.MILLISECONDS);
        } catch (Exception e) {
            future.cancel(true);
            throw e;
        }
        if (response.statusCode() != 200 || response.body().length() > 32768) return null;
        String content = json
            .readTree(response.body())
            .path("choices")
            .path(0)
            .path("message")
            .path("content")
            .asText("");
        return validate(content, candidates);
    }

    Choice validate(String content, List<BusinessEvent> candidates) throws Exception {
        if (content == null || content.isBlank() || content.length() > 2048) return null;
        var root = json.readTree(content);
        if (
            !root.isObject() ||
            root.size() != 2 ||
            !root.path("eventId").isTextual() ||
            !root.path("reason").isTextual()
        ) return null;
        String id = root.get("eventId").textValue(),
            reason = root.get("reason").textValue().trim();
        if (
            candidates.stream().noneMatch(e -> e.id().equals(id)) ||
            reason.isBlank() ||
            reason.codePointCount(0, reason.length()) > 50 ||
            reason.codePoints().anyMatch(Character::isISOControl)
        ) return null;
        return new Choice(id, reason);
    }
}
