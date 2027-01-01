package dev.paperdesk;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.OffsetDateTime;
import java.util.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping("/api/documents")
@CrossOrigin(origins="${FRONTEND_ORIGIN:http://localhost:5173}", allowedHeaders={"Content-Type","X-User"})
class Documents {
    enum User { maya, leo, nina }
    record Draft(@NotBlank @Size(max=120) String title, @NotNull JsonNode content, int revision) {
        String checkedContent() {
            String data = content.toString();
            if (!"doc".equals(content.path("type").asText()) || !content.path("content").isArray())
                throw new ResponseStatusException(BAD_REQUEST, "Invalid document");
            if (data.length() > 600000) throw new ResponseStatusException(PAYLOAD_TOO_LARGE);
            return data;
        }
    }
    record Document(UUID id, String owner, String title, String content, int revision, OffsetDateTime edited) {}
    private final JdbcClient db;
    Documents(JdbcClient db) { this.db = db; }

    @GetMapping
    List<Document> list(@RequestHeader("X-User") User user) {
        return db.sql("select * from documents where owner=? order by edited desc")
            .param(user.name()).query(Document.class).list();
    }

    @PostMapping
    @ResponseStatus(CREATED)
    Document create(@RequestHeader("X-User") User user, @Valid @RequestBody Draft draft) {
        return db.sql("insert into documents(id,owner,title,content) values(?,?,?,?) returning *")
            .params(UUID.randomUUID(),user.name(),draft.title().strip(),draft.checkedContent())
            .query(Document.class).single();
    }

    @PutMapping("/{id}")
    Document save(@RequestHeader("X-User") User user, @PathVariable UUID id, @Valid @RequestBody Draft draft) {
        return db.sql("""
            update documents set title=?, content=?, edited=now(), revision=revision+1
            where id=? and revision=? and owner=? returning *
            """).params(draft.title().strip(),draft.checkedContent(),id,draft.revision(),user.name())
            .query(Document.class).optional().orElseThrow(() -> new ResponseStatusException(CONFLICT));
    }
}
