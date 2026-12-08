package vn.mathlab.user;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Kho dữ liệu nội bộ của module {@code user} — không lộ ra ngoài package. */
interface UserRepository extends JpaRepository<User, UUID> {

	Optional<User> findByEmail(String email);

	boolean existsByEmail(String email);

	Optional<User> findByUsername(String username);

	boolean existsByUsername(String username);
}
