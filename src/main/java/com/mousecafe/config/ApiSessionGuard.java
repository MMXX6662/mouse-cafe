package com.mousecafe.config;

import jakarta.servlet.http.*;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.*;
import org.springframework.web.servlet.config.annotation.*;

@Configuration
public class ApiSessionGuard implements WebMvcConfigurer {

    public static long owner(HttpSession session) {
        if (!(session.getAttribute("userId") instanceof Long id)) throw new ResponseStatusException(
            HttpStatus.UNAUTHORIZED,
            "请先登录"
        );
        return id;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry
            .addInterceptor(
                new HandlerInterceptor() {
                    @Override
                    public boolean preHandle(
                        HttpServletRequest r,
                        HttpServletResponse response,
                        Object handler
                    ) {
                        response.setHeader("Cache-Control", "no-store");
                        var session = r.getSession();
                        if (!r.getMethod().equals("GET")) {
                            Object token = session.getAttribute("csrf");
                            if (
                                token == null || !token.equals(r.getHeader("X-CSRF-Token"))
                            ) throw new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "会话校验失败，请刷新页面"
                            );
                        }
                        if (
                            !r.getRequestURI().startsWith("/api/auth/") &&
                            !java.util.Set.of(
                                "/api/shop/catalog",
                                "/api/shop/state",
                                "/api/shop/assets"
                            ).contains(r.getRequestURI())
                        ) owner(session);
                        return true;
                    }
                }
            )
            .addPathPatterns("/api/**");
    }
}
