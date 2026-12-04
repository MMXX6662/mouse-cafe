package com.mousecafe.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.zaxxer.hikari.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.servlet.config.annotation.*;
import org.thymeleaf.spring6.*;
import org.thymeleaf.spring6.templateresolver.SpringResourceTemplateResolver;
import org.thymeleaf.spring6.view.ThymeleafViewResolver;

@Configuration
@EnableWebMvc
@ComponentScan("com.mousecafe")
@PropertySource("classpath:app.properties")
public class WebConfig implements WebMvcConfigurer {

    @Bean
    public static org.springframework.context.support.PropertySourcesPlaceholderConfigurer properties() {
        return new org.springframework.context.support.PropertySourcesPlaceholderConfigurer();
    }

    @Bean(destroyMethod = "close")
    public HikariDataSource dataSource(
        @Value("${db.url}") String url,
        @Value("${db.username}") String user,
        @Value("${db.password}") String password
    ) {
        var c = new HikariConfig();
        c.setJdbcUrl(url);
        c.setUsername(user);
        c.setPassword(password);
        c.setDriverClassName("com.mysql.cj.jdbc.Driver");
        c.setMaximumPoolSize(8);
        c.setConnectionTimeout(5000);
        c.setInitializationFailTimeout(-1);
        return new HikariDataSource(c);
    }

    @Bean
    public ObjectMapper objectMapper() {
        return new ObjectMapper();
    }

    @Bean
    public ThymeleafViewResolver viewResolver(WebApplicationContext context) {
        var r = new SpringResourceTemplateResolver();
        r.setApplicationContext(context);
        r.setPrefix("classpath:/templates/");
        r.setSuffix(".html");
        r.setCharacterEncoding("UTF-8");
        var e = new SpringTemplateEngine();
        e.setTemplateResolver(r);
        var v = new ThymeleafViewResolver();
        v.setTemplateEngine(e);
        v.setCharacterEncoding("UTF-8");
        return v;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry r) {
        r.addResourceHandler("/js/**").addResourceLocations("classpath:/static/js/");
        r.addResourceHandler("/css/**").addResourceLocations("classpath:/static/css/");
        r.addResourceHandler("/assets/**").addResourceLocations("classpath:/static/assets/");
    }
}
