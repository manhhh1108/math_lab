-- =============================================================================
-- MathLab VN — Lược đồ khởi tạo (ADR-0004)
--
-- Nguyên tắc nền tảng của lược đồ này:
--   1. `experiments` giữ metadata KHẢ BIẾN (có cột version cho Optimistic
--      Locking), còn `experiment_versions` là bản chụp BẤT BIẾN chỉ-thêm-mới.
--   2. `assignments` trỏ khoá ngoại vào `experiment_version_id` chứ KHÔNG trỏ
--      vào `experiment_id`. Nhờ đó giáo viên sửa đề lúc nửa đêm cũng không làm
--      hỏng dữ liệu của những học sinh đã nộp bài trước đó.
--   3. Khoá ngoại xuyên ranh giới module lưu bằng UUID thuần (ADR-0003 §3),
--      không ánh xạ @ManyToOne giữa hai module khác nhau.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------- user ----
CREATE TABLE users (
    id              UUID PRIMARY KEY     DEFAULT gen_random_uuid(),
    email           VARCHAR(255) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(255) NOT NULL,
    role            VARCHAR(16)  NOT NULL,
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT ck_users_role CHECK (role IN ('TEACHER', 'STUDENT', 'ADMIN'))
);

-- ------------------------------------------------------------ classroom ----
CREATE TABLE classrooms (
    id              UUID PRIMARY KEY     DEFAULT gen_random_uuid(),
    teacher_id      UUID         NOT NULL REFERENCES users (id),
    name            VARCHAR(255) NOT NULL,
    grade           SMALLINT     NOT NULL,
    -- Mã học sinh gõ để vào lớp; đủ ngắn để đọc to trong lớp học.
    join_code       VARCHAR(8)   NOT NULL,
    archived        BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_classrooms_join_code UNIQUE (join_code),
    CONSTRAINT ck_classrooms_grade CHECK (grade BETWEEN 6 AND 9)
);

CREATE INDEX idx_classrooms_teacher ON classrooms (teacher_id) WHERE archived = FALSE;

CREATE TABLE enrollments (
    id              UUID PRIMARY KEY     DEFAULT gen_random_uuid(),
    classroom_id    UUID         NOT NULL REFERENCES classrooms (id) ON DELETE CASCADE,
    student_id      UUID         NOT NULL REFERENCES users (id),
    joined_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_enrollments_classroom_student UNIQUE (classroom_id, student_id)
);

CREATE INDEX idx_enrollments_student ON enrollments (student_id);

-- ----------------------------------------------------------- experiment ----
CREATE TABLE experiments (
    id                  UUID PRIMARY KEY     DEFAULT gen_random_uuid(),
    owner_id            UUID         NOT NULL REFERENCES users (id),
    title               VARCHAR(255) NOT NULL,
    description         TEXT,
    grade               SMALLINT     NOT NULL,
    curriculum_ref      VARCHAR(255),
    engine              VARCHAR(32)  NOT NULL,
    visibility          VARCHAR(16)  NOT NULL DEFAULT 'PRIVATE',
    -- Phiên bản đang hiển thị; NULL trong khoảnh khắc giữa INSERT bài và INSERT
    -- phiên bản đầu tiên, nên cố tình không đặt NOT NULL.
    current_version_id  UUID,
    forked_from_id      UUID REFERENCES experiments (id) ON DELETE SET NULL,
    -- Cột @Version của Hibernate: chặn hai tab cùng ghi đè lên nhau.
    version             BIGINT       NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_experiments_grade CHECK (grade BETWEEN 6 AND 9),
    CONSTRAINT ck_experiments_engine CHECK (engine IN
        ('graph2d', 'geometry2d', 'solid3d', 'statistics', 'probability')),
    CONSTRAINT ck_experiments_visibility CHECK (visibility IN ('PRIVATE', 'UNLISTED', 'PUBLIC'))
);

CREATE INDEX idx_experiments_owner ON experiments (owner_id, updated_at DESC);
-- Phục vụ thư viện bài công khai lọc theo khối lớp và engine.
CREATE INDEX idx_experiments_public ON experiments (grade, engine, updated_at DESC)
    WHERE visibility = 'PUBLIC';

CREATE TABLE experiment_versions (
    id              UUID PRIMARY KEY     DEFAULT gen_random_uuid(),
    experiment_id   UUID         NOT NULL REFERENCES experiments (id) ON DELETE CASCADE,
    -- Số thứ tự phiên bản, đếm từ 1 trong phạm vi từng bài.
    version_number  INTEGER      NOT NULL,
    -- Toàn bộ ExperimentSpec, kiểm tra bằng JSON Schema trước khi ghi.
    spec            JSONB        NOT NULL,
    -- Lấy ra từ spec để lọc nhanh mà không phải bóc JSONB.
    schema_version  SMALLINT     NOT NULL DEFAULT 1,
    change_note     VARCHAR(500),
    created_by      UUID         NOT NULL REFERENCES users (id),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_experiment_versions_number UNIQUE (experiment_id, version_number)
);

CREATE INDEX idx_experiment_versions_experiment
    ON experiment_versions (experiment_id, version_number DESC);
-- Index GIN cho truy vấn bên trong JSONB (ví dụ tìm bài dùng tham số nào đó).
CREATE INDEX idx_experiment_versions_spec ON experiment_versions USING GIN (spec jsonb_path_ops);

ALTER TABLE experiments
    ADD CONSTRAINT fk_experiments_current_version
        FOREIGN KEY (current_version_id) REFERENCES experiment_versions (id);

CREATE TABLE share_links (
    id              UUID PRIMARY KEY     DEFAULT gen_random_uuid(),
    experiment_id   UUID         NOT NULL REFERENCES experiments (id) ON DELETE CASCADE,
    token           VARCHAR(64)  NOT NULL,
    created_by      UUID         NOT NULL REFERENCES users (id),
    expires_at      TIMESTAMPTZ,
    revoked         BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_share_links_token UNIQUE (token)
);

-- ----------------------------------------------------------- assignment ----
CREATE TABLE assignments (
    id                      UUID PRIMARY KEY     DEFAULT gen_random_uuid(),
    classroom_id            UUID         NOT NULL REFERENCES classrooms (id) ON DELETE CASCADE,
    -- Cố định đề: trỏ vào PHIÊN BẢN bất biến, không trỏ vào bài gốc khả biến.
    experiment_version_id   UUID         NOT NULL REFERENCES experiment_versions (id),
    title                   VARCHAR(255) NOT NULL,
    instructions            TEXT,
    opens_at                TIMESTAMPTZ,
    due_at                  TIMESTAMPTZ,
    created_by              UUID         NOT NULL REFERENCES users (id),
    created_at              TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_assignments_window CHECK (opens_at IS NULL OR due_at IS NULL OR opens_at < due_at)
);

CREATE INDEX idx_assignments_classroom ON assignments (classroom_id, due_at DESC);

-- ----------------------------------------------------------- submission ----
CREATE TABLE submissions (
    id              UUID PRIMARY KEY     DEFAULT gen_random_uuid(),
    assignment_id   UUID         NOT NULL REFERENCES assignments (id) ON DELETE CASCADE,
    student_id      UUID         NOT NULL REFERENCES users (id),
    -- AnswerPayload: dự đoán gốc, dấu vết thao tác và các câu trả lời.
    payload         JSONB        NOT NULL,
    -- Kết quả chấm tự động, tách riêng để chấm lại mà không đụng bài làm.
    grading_result  JSONB,
    score           NUMERIC(5, 2),
    -- Dự đoán ban đầu có đúng không: cột riêng vì analytics truy vấn rất nhiều.
    prediction_correct BOOLEAN,
    status          VARCHAR(16)  NOT NULL DEFAULT 'SUBMITTED',
    submitted_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    graded_at       TIMESTAMPTZ,
    CONSTRAINT uq_submissions_assignment_student UNIQUE (assignment_id, student_id),
    CONSTRAINT ck_submissions_status CHECK (status IN ('SUBMITTED', 'GRADED', 'RETURNED')),
    CONSTRAINT ck_submissions_score CHECK (score IS NULL OR score BETWEEN 0 AND 10)
);

CREATE INDEX idx_submissions_assignment ON submissions (assignment_id, submitted_at DESC);
CREATE INDEX idx_submissions_student ON submissions (student_id, submitted_at DESC);
-- Index chuyên cho báo cáo "tỉ lệ dự đoán đúng của lớp" ở module analytics.
CREATE INDEX idx_submissions_prediction ON submissions (assignment_id, prediction_correct);
