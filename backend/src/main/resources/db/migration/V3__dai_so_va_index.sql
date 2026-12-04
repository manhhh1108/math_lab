-- GĐ5: thêm loại mô phỏng đại số.
ALTER TABLE experiments DROP CONSTRAINT ck_experiments_engine;
ALTER TABLE experiments ADD CONSTRAINT ck_experiments_engine CHECK (engine IN
    ('graph2d', 'geometry2d', 'solid3d', 'statistics', 'probability', 'algebra'));

-- PostgreSQL không tự tạo index cho khoá ngoại. Thiếu chúng thì mỗi lần xoá một bài,
-- database phải đọc hết bảng con để tìm dòng còn trỏ tới bài đó.
CREATE INDEX idx_assignments_version ON assignments (experiment_version_id);
CREATE INDEX idx_share_links_experiment ON share_links (experiment_id);
CREATE INDEX idx_experiments_forked_from ON experiments (forked_from_id)
    WHERE forked_from_id IS NOT NULL;
