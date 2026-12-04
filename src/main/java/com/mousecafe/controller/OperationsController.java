package com.mousecafe.controller;

import com.mousecafe.service.OperationsService;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/operations")
public class OperationsController {

    private final OperationsService service;

    public OperationsController(OperationsService service) {
        this.service = service;
    }

    public record Confirm(int day) {}

    public record Install(String itemId) {}

    @PostMapping("/state")
    public Object state(HttpSession s, @RequestHeader("X-Run-Id") String id) {
        return service.snapshot(s, id);
    }

    @PostMapping("/open")
    public Object open(HttpSession s, @RequestHeader("X-Run-Id") String id) {
        return service.openBusiness(s, id);
    }

    @PostMapping("/transfer")
    public Object transfer(
        HttpSession s,
        @RequestHeader("X-Run-Id") String id,
        @RequestBody OperationsService.Transfer t
    ) {
        return service.transfer(s, id, t);
    }

    @PostMapping("/cup")
    public Object cup(
        HttpSession s,
        @RequestHeader("X-Run-Id") String id,
        @RequestBody OperationsService.Production t
    ) {
        return service.cup(s, id, t);
    }

    @PostMapping("/process")
    public Object process(
        HttpSession s,
        @RequestHeader("X-Run-Id") String id,
        @RequestBody OperationsService.Production t
    ) {
        return service.process(s, id, t, "PROCESS");
    }

    @PostMapping("/collect")
    public Object collect(
        HttpSession s,
        @RequestHeader("X-Run-Id") String id,
        @RequestBody OperationsService.Production t
    ) {
        return service.process(s, id, t, "COLLECT");
    }

    @PostMapping("/trash")
    public Object trash(
        HttpSession s,
        @RequestHeader("X-Run-Id") String id,
        @RequestBody OperationsService.Production t
    ) {
        return service.process(s, id, t, "TRASH");
    }

    @PostMapping("/confirm")
    public Object confirm(
        HttpSession s,
        @RequestHeader("X-Run-Id") String id,
        @RequestBody Confirm t
    ) {
        return service.confirm(s, id, t.day());
    }

    @PostMapping("/install")
    public Object install(HttpSession s, @RequestBody Install t) {
        return service.install(s, t.itemId());
    }
}
