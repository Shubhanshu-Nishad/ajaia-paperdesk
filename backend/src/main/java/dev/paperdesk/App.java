package dev.paperdesk;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;

@SpringBootApplication
@RestController
public class App {
    public static void main(String[] args) {
        SpringApplication.run(App.class, args);
    }

    private final JdbcClient db;
    App(JdbcClient db) { this.db = db; }

    @GetMapping("/api/health")
    String health() {
        db.sql("select 1").query(Integer.class).single();
        return "ok";
    }
}
