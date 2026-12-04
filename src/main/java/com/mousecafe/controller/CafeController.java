package com.mousecafe.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class CafeController {

    @GetMapping("/cafe")
    public String cafe() {
        return "cafe/game";
    }

    @GetMapping("/")
    public String home() {
        return "redirect:/cafe";
    }
}
