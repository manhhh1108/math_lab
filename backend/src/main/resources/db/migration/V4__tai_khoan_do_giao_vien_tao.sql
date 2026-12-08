-- Tài khoản học sinh do giáo viên tạo cho cả lớp (học sinh lớp 6–7 thường chưa có email).
--
-- * username: tên đăng nhập dạng "khoi.k7mp2q" (tên gọi không dấu + mã lớp), in trên phiếu.
-- * email   : nay được để trống; mỗi tài khoản phải có ít nhất một trong hai để đăng nhập.
-- * created_by: giáo viên đã tạo tài khoản. Chỉ người này được cấp lại mật khẩu, nên
--   tài khoản học sinh tự đăng ký bằng email không bị giáo viên chiếm được.

ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
ALTER TABLE users ADD COLUMN username VARCHAR(64);
ALTER TABLE users ADD COLUMN created_by UUID REFERENCES users (id);
ALTER TABLE users ADD CONSTRAINT uq_users_username UNIQUE (username);
ALTER TABLE users ADD CONSTRAINT ck_users_login CHECK (email IS NOT NULL OR username IS NOT NULL);
