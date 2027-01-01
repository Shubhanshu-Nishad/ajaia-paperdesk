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
    record Comment(UUID id, UUID document, String author, String body, OffsetDateTime created) {}
    record Version(UUID id, UUID document, String editor, String title, String content, int revision, OffsetDateTime created) {}
    private final JdbcClient db;
    Documents(JdbcClient db) { this.db = db; }

    private void canRead(UUID id, User user) {
        if (!db.sql("select exists(select 1 from documents where id=? and (owner=? or id in (select document from grants_doc where recipient=?)))")
            .params(id,user.name(),user.name()).query(Boolean.class).single()) throw new ResponseStatusException(FORBIDDEN);
    }

    @GetMapping("/{id}/comments")
    List<Comment> comments(@RequestHeader("X-User") User user, @PathVariable UUID id) {
        canRead(id,user);
        return db.sql("select * from document_comments where document=? order by created")
            .param(id).query(Comment.class).list();
    }

    @PostMapping("/{id}/comments")
    @ResponseStatus(CREATED)
    Comment comment(@RequestHeader("X-User") User user, @PathVariable UUID id,
                    @RequestBody @Valid CommentDraft draft) {
        canRead(id,user);
        return db.sql("insert into document_comments(id,document,author,body) values(?,?,?,?) returning *")
            .params(UUID.randomUUID(),id,user.name(),draft.body().strip()).query(Comment.class).single();
    }

    record CommentDraft(@NotBlank @Size(max=500) String body) {}

    @DeleteMapping("/{id}/comments/{commentId}")
    void deleteComment(@RequestHeader("X-User") User user, @PathVariable UUID id, @PathVariable UUID commentId) {
        canRead(id,user);
        db.sql("delete from document_comments where id=? and document=? and author=?")
            .params(commentId,id,user.name()).update();
    }

    @GetMapping
    List<Document> list(@RequestHeader("X-User") User user) {
        return db.sql("select * from documents where deleted_at is null and (owner=? or id in (select document from grants_doc where recipient=?)) order by edited desc")
            .params(user.name(),user.name()).query(Document.class).list();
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
        db.sql("insert into document_versions(id,document,editor,title,content,revision) select ?,id,owner,title,content,revision from documents where id=?")
            .params(UUID.randomUUID(),id).update();
        return db.sql("""
            update documents set title=?, content=?, edited=now(), revision=revision+1
            where id=? and revision=? and (owner=? or id in (select document from grants_doc where recipient=?)) returning *
            """).params(draft.title().strip(),draft.checkedContent(),id,draft.revision(),user.name(),user.name())
            .query(Document.class).optional().orElseThrow(() -> new ResponseStatusException(CONFLICT));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(NO_CONTENT)
    void delete(@RequestHeader("X-User") User user, @PathVariable UUID id) {
        requireOwner(id,user);
        db.sql("update documents set deleted_at=now() where id=?").param(id).update();
    }

    @GetMapping("/trash")
    List<Document> trash(@RequestHeader("X-User") User user) {
        return db.sql("select * from documents where owner=? and deleted_at is not null order by deleted_at desc")
            .param(user.name()).query(Document.class).list();
    }

    @PutMapping("/{id}/restore")
    Document restore(@RequestHeader("X-User") User user, @PathVariable UUID id) {
        requireOwner(id,user);
        return db.sql("update documents set deleted_at=null, edited=now() where id=? returning *")
            .param(id).query(Document.class).single();
    }

    @DeleteMapping("/{id}/permanent")
    @ResponseStatus(NO_CONTENT)
    void permanent(@RequestHeader("X-User") User user, @PathVariable UUID id) {
        requireOwner(id,user);
        db.sql("delete from documents where id=? and deleted_at is not null").param(id).update();
    }

    @GetMapping("/{id}/versions")
    List<Version> versions(@RequestHeader("X-User") User user, @PathVariable UUID id) {
        canRead(id,user);
        return db.sql("select * from document_versions where document=? order by created desc limit 20")
            .param(id).query(Version.class).list();
    }

    private void requireOwner(UUID id, User user) {
        if (!db.sql("select exists(select 1 from documents where id=? and owner=?)")
            .params(id,user.name()).query(Boolean.class).single()) throw new ResponseStatusException(FORBIDDEN);
    }

    @GetMapping("/{id}/editors")
    List<String> editors(@RequestHeader("X-User") User user, @PathVariable UUID id) {
        requireOwner(id,user);
        return db.sql("select recipient from grants_doc where document=?")
            .param(id).query(String.class).list();
    }

    @PutMapping("/{id}/editors/{person}")
    void share(@RequestHeader("X-User") User user, @PathVariable UUID id, @PathVariable User person) {
        requireOwner(id,user);
        if (person == user) throw new ResponseStatusException(BAD_REQUEST);
        db.sql("insert into grants_doc(document,recipient) values(?,?) on conflict do nothing")
            .params(id,person.name()).update();
    }

    @DeleteMapping("/{id}/editors/{person}")
    void revoke(@RequestHeader("X-User") User user, @PathVariable UUID id, @PathVariable User person) {
        requireOwner(id,user);
        db.sql("delete from grants_doc where document=? and recipient=?").params(id,person.name()).update();
    }
}
