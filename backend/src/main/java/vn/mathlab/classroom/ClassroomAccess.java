package vn.mathlab.classroom;

import java.util.UUID;
import org.springframework.stereotype.Component;
import vn.mathlab.common.CurrentUser;

/** Quan hệ của người đang thao tác với một lớp; các module khác cũng dùng. */
@Component("classroomAccess")
public class ClassroomAccess {

	private final ClassroomRepository classrooms;
	private final CurrentUser currentUser;

	ClassroomAccess(ClassroomRepository classrooms, CurrentUser currentUser) {
		this.classrooms = classrooms;
		this.currentUser = currentUser;
	}

	/** Giáo viên của chính lớp này, hoặc quản trị viên. */
	public boolean canManage(UUID classroomId) {
		return currentUser.hasAnyRole("ADMIN") || currentUser.id()
				.filter(id -> classrooms.existsByIdAndTeacherId(classroomId, id)).isPresent();
	}

	public boolean isStudent(UUID classroomId) {
		return currentUser.id().filter(id -> classrooms.isEnrolled(classroomId, id)).isPresent();
	}

	public boolean canView(UUID classroomId) {
		return isStudent(classroomId) || canManage(classroomId);
	}
}
