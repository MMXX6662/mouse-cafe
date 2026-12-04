package com.mousecafe.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.filter.OncePerRequestFilter;

/** Development releases always re-fetch HTML and every nested ES module. */
@Component
public class ReleaseConfig extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain chain
    ) throws ServletException, IOException {
        response.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        response.setHeader("Pragma", "no-cache");
        response.setDateHeader("Expires", 0);
        chain.doFilter(request, response);
    }

    @ControllerAdvice
    public static class VersionModel {

        @Value("${app.version}")
        private String version;

        @ModelAttribute("appVersion")
        public String version() {
            return version;
        }

        @ModelAttribute("moduleImportMap")
        public String moduleImportMap() throws IOException {
            var imports = new java.util.TreeMap<String, String>();
            var resolver =
                new org.springframework.core.io.support.PathMatchingResourcePatternResolver();
            for (var resource : resolver.getResources("classpath*:static/js/**/*.js")) {
                String url = resource.getURL().toString();
                int index = url.indexOf("static/js/");
                if (index >= 0) {
                    String path = "/" + url.substring(index + 7);
                    String digest;
                    try (var input = resource.getInputStream()) {
                        digest = java.util.HexFormat.of()
                            .formatHex(
                                java.security.MessageDigest.getInstance("SHA-256").digest(
                                    input.readAllBytes()
                                )
                            )
                            .substring(0, 12);
                    } catch (java.security.NoSuchAlgorithmException ex) {
                        throw new IllegalStateException(ex);
                    }
                    imports.put(path, path + "?v=" + version + "-" + digest);
                }
            }
            return new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(
                java.util.Map.of("imports", imports)
            );
        }
    }
}
