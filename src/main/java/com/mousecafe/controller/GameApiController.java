package com.mousecafe.controller;

import com.mousecafe.model.DayRecord;
import com.mousecafe.service.RunService;
import jakarta.servlet.http.HttpSession;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/game")
public class GameApiController {

    private final RunService game;

    public GameApiController(RunService game) {
        this.game = game;
    }

    public record Open(int slot) {}

    public record Pause(boolean paused) {}

    @PostMapping("/open")
    public Object open(HttpSession s, @RequestBody Open body) {
        return game.open(s, body.slot());
    }

    @PostMapping("/start-day")
    public Object start(HttpSession s, @RequestHeader("X-Run-Id") String id) {
        return game.start(s, id);
    }

    @PostMapping("/end-day")
    public Object end(HttpSession s, @RequestHeader("X-Run-Id") String id) {
        return game.settle(s, id);
    }

    @PostMapping("/heartbeat")
    public Object heartbeat(HttpSession s, @RequestHeader("X-Run-Id") String id) {
        return game.heartbeat(s, id);
    }

    @PostMapping("/pause")
    public Object pause(
        HttpSession s,
        @RequestHeader("X-Run-Id") String id,
        @RequestBody Pause body
    ) {
        return game.pause(s, id, body.paused());
    }

    @PostMapping("/release")
    public Object release(HttpSession s, @RequestHeader("X-Run-Id") String id) {
        return game.release(s, id);
    }
}
