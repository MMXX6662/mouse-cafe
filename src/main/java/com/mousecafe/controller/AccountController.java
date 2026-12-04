package com.mousecafe.controller;

import com.mousecafe.config.ApiSessionGuard;
import com.mousecafe.service.*;
import jakarta.servlet.http.*;
import java.util.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AccountController {

    private final AccountStore store;
    private final PlayerStore players;

    public AccountController(AccountStore store, PlayerStore players) {
        this.store = store;
        this.players = players;
    }

    public record Credentials(String username, String password, String confirmPassword) {}

    public record Name(String name) {}

    @GetMapping("/auth/session")
    public Map<String, Object> session(HttpSession s) {
        if (s.getAttribute("csrf") == null) s.setAttribute("csrf", UUID.randomUUID().toString());
        Map<String, Object> result = new HashMap<>();
        result.put("csrf", s.getAttribute("csrf"));
        if (s.getAttribute("userId") instanceof Long id) result.put("user", store.user(id));
        result.put(
            "storyViewed",
            s.getAttribute("userId") instanceof Long
                ? players.execute(s, p -> p.introStoryPlayed)
                : false
        );
        return result;
    }

    private Map<String, Object> signedIn(HttpServletRequest request, AccountStore.User user) {
        request.changeSessionId();
        var s = request.getSession();
        if (!java.util.Objects.equals(s.getAttribute("userId"), user.id())) {
            s.removeAttribute("storyViewed");
            s.removeAttribute("run");
        }
        s.setAttribute("userId", user.id());
        s.setAttribute("csrf", UUID.randomUUID().toString());
        return session(s);
    }

    @PostMapping("/auth/register")
    public Map<String, Object> register(@RequestBody Credentials c, HttpServletRequest r) {
        return signedIn(r, store.register(c.username(), c.password(), c.confirmPassword()));
    }

    @PostMapping("/auth/login")
    public Map<String, Object> login(@RequestBody Credentials c, HttpServletRequest r) {
        return signedIn(r, store.login(c.username(), c.password()));
    }

    @PostMapping("/auth/story-viewed")
    public Object viewed(HttpSession s) {
        ApiSessionGuard.owner(s);
        players.execute(s, p -> {
            p.storyViewed = true;
            p.introStoryPlayed = true;
            return true;
        });
        return Map.of("ok", true);
    }

    @PostMapping("/auth/logout")
    public Map<String, Object> logout(HttpSession s) {
        players.execute(s, p -> {
            if (p.sessionId.equals(s.getId())) {
                p.runId = "";
                p.sessionId = "";
                p.paused = true;
            }
            return true;
        });
        s.invalidate();
        return Map.of("ok", true);
    }
}
