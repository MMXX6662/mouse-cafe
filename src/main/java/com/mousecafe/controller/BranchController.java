package com.mousecafe.controller;

import com.mousecafe.service.BranchService;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/branches")
public class BranchController {

    private final BranchService service;

    public BranchController(BranchService service) {
        this.service = service;
    }

    public record Branch(String branchId) {}

    public record Capacity(
        String branchId,
        int coffee,
        int milk,
        int water,
        int special,
        int employees
    ) {}

    @GetMapping
    public Object state(HttpSession s) {
        return service.state(s);
    }

    @PostMapping("/unlock")
    public Object unlock(HttpSession s, @RequestBody Branch b) {
        return service.unlock(s, b.branchId());
    }

    @PostMapping("/enter")
    public Object enter(HttpSession s, @RequestBody Branch b) {
        return service.enter(s, b.branchId());
    }

    @PostMapping("/validate-capacity")
    public Object validate(HttpSession s, @RequestBody Capacity b) {
        return service.validate(
            s,
            b.branchId(),
            b.coffee(),
            b.milk(),
            b.water(),
            b.special(),
            b.employees()
        );
    }
}
