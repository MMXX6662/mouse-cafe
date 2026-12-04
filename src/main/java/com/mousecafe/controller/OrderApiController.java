package com.mousecafe.controller;

import com.mousecafe.dto.*;
import com.mousecafe.model.Order;
import com.mousecafe.service.RunService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
public class OrderApiController {

    private final RunService game;

    public OrderApiController(RunService game) {
        this.game = game;
    }

    @PostMapping("/next")
    public Order next(HttpSession session, @RequestHeader("X-Run-Id") String run) {
        return game.next(session, run);
    }

    @PostMapping("/{id}/accept")
    public Object accept(
        @PathVariable String id,
        HttpSession session,
        @RequestHeader("X-Run-Id") String run
    ) {
        return game.accept(session, run, id);
    }

    @PostMapping("/{id}/serve")
    public ServeDrinkResponse serve(
        @PathVariable String id,
        @Valid @RequestBody ServeDrinkRequest drink,
        HttpSession session,
        @RequestHeader("X-Run-Id") String run
    ) {
        return game.serve(session, run, id, drink.composition());
    }
}
