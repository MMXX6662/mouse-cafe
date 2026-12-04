package com.mousecafe.service;

import com.mousecafe.mapper.AccountMapper;
import com.mousecafe.persistence.PersistenceRows.AccountRow;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccountStore {

    private final AccountMapper accounts;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder(12);
    private final String dummyHash = passwords.encode("invalid-account-timing-padding");

    public AccountStore(AccountMapper accounts) {
        this.accounts = accounts;
    }

    public record User(long id, String username) {}

    static ResponseStatusException error(HttpStatus status, String text) {
        return new ResponseStatusException(status, text);
    }

    public User register(String username, String password, String confirmation) {
        username = username == null ? "" : username.trim();
        if (!username.matches("[\\p{L}\\p{N}_]{3,24}")) throw error(
            HttpStatus.BAD_REQUEST,
            "用户名须为 3–24 个字母、数字、汉字或下划线"
        );
        if (
            password == null ||
            password.length() < 8 ||
            password.getBytes(StandardCharsets.UTF_8).length > 72
        ) throw error(HttpStatus.BAD_REQUEST, "密码至少 8 个字符，且不超过 72 个 UTF-8 字节");
        if (!password.equals(confirmation)) throw error(
            HttpStatus.BAD_REQUEST,
            "两次输入的密码不一致"
        );
        try {
            accounts.insert(
                username,
                username.toLowerCase(Locale.ROOT),
                passwords.encode(password)
            );
        } catch (DuplicateKeyException e) {
            throw error(HttpStatus.CONFLICT, "用户名已存在，英文不区分大小写");
        }
        return findByName(username);
    }

    private User findByName(String name) {
        return toUser(accounts.findByName(name.toLowerCase(Locale.ROOT)));
    }

    public User login(String name, String password) {
        name = name == null ? "" : name.trim();
        AccountRow account = accounts.findByName(name.toLowerCase(Locale.ROOT));
        boolean valid =
            password != null &&
            password.getBytes(StandardCharsets.UTF_8).length <= 72 &&
            passwords.matches(password, account == null ? dummyHash : account.passwordHash());
        if (!valid || account == null) throw error(HttpStatus.UNAUTHORIZED, "用户名或密码错误");
        return toUser(account);
    }

    public User user(long id) {
        return toUser(accounts.findById(id));
    }

    private User toUser(AccountRow account) {
        if (account == null) throw error(HttpStatus.UNAUTHORIZED, "用户名或密码错误");
        return new User(account.id(), account.username());
    }
}
