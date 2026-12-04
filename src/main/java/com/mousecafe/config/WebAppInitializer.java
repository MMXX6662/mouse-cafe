package com.mousecafe.config;

import jakarta.servlet.*;
import org.springframework.web.filter.CharacterEncodingFilter;
import org.springframework.web.servlet.support.AbstractAnnotationConfigDispatcherServletInitializer;

public class WebAppInitializer extends AbstractAnnotationConfigDispatcherServletInitializer {

    protected Class<?>[] getRootConfigClasses() {
        return null;
    }

    protected Class<?>[] getServletConfigClasses() {
        return new Class<?>[] { WebConfig.class };
    }

    protected String[] getServletMappings() {
        return new String[] { "/" };
    }

    protected Filter[] getServletFilters() {
        return new Filter[] { new CharacterEncodingFilter("UTF-8", true), new ReleaseConfig() };
    }

    public void onStartup(ServletContext c) throws ServletException {
        super.onStartup(c);
        c.setSessionTimeout(120);
        c.getSessionCookieConfig().setHttpOnly(true);
        c.setSessionTrackingModes(java.util.Set.of(SessionTrackingMode.COOKIE));
    }
}
