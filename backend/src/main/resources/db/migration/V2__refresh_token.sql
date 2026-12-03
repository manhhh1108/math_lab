-- =============================================================================
-- MathLab VN — Refresh Token Rotation (ADR-0004 §2.2)
--
-- Vì sao lưu ở bảng DB chứ không chỉ ở Redis:
--   1. Phiên đăng nhập của cả trường không bị văng khi Redis khởi động lại.
--   2. Giữ được dấu vết kiểm toán (ai đăng nhập từ thiết bị nào, lúc nào).
--   3. Có chuỗi `replaced_by_id` để **phát hiện tái sử dụng token**: nếu một
--      token đã bị xoay vòng mà vẫn có người dùng lại, gần như chắc chắn nó đã
--      bị đánh cắp — hệ thống thu hồi toàn bộ chuỗi phiên đó ngay lập tức.
--
-- Cột `token_hash` lưu SHA-256 của token, KHÔNG lưu token gốc: lộ cơ sở dữ liệu
-- cũng không ai mạo danh đăng nhập được.
-- =============================================================================

CREATE TABLE refresh_tokens (
    id              UUID PRIMARY KEY     DEFAULT gen_random_uuid(),
    user_id         UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- VARCHAR chứ không CHAR: kiểu CHAR của PostgreSQL đệm thêm dấu cách cho đủ
    -- độ dài, rất dễ làm hỏng phép so khớp chuỗi băm.
    token_hash      VARCHAR(64)  NOT NULL,
    -- Mô tả thiết bị lấy từ User-Agent, giúp học sinh nhận ra phiên lạ.
    device          VARCHAR(255),
    issued_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    expires_at      TIMESTAMPTZ  NOT NULL,
    revoked_at      TIMESTAMPTZ,
    -- Token thay thế sau mỗi lần xoay vòng; NULL nghĩa là token mới nhất.
    replaced_by_id  UUID REFERENCES refresh_tokens (id) ON DELETE SET NULL,
    CONSTRAINT uq_refresh_tokens_hash UNIQUE (token_hash),
    CONSTRAINT ck_refresh_tokens_lifetime CHECK (expires_at > issued_at)
);

-- Tra cứu lúc làm mới token: luôn đi theo token_hash (đã UNIQUE nên có index).
-- Index dưới đây phục vụ thao tác "đăng xuất khỏi mọi thiết bị" của một người.
CREATE INDEX idx_refresh_tokens_user_active
    ON refresh_tokens (user_id)
    WHERE revoked_at IS NULL;

-- Phục vụ dọn dẹp định kỳ các token đã hết hạn.
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens (expires_at);
