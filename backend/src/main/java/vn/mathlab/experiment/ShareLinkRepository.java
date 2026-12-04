package vn.mathlab.experiment;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface ShareLinkRepository extends JpaRepository<ShareLink, UUID> {

	@Query("""
			select s from ShareLink s
			where s.token = :token and s.revoked = false
			and (s.expiresAt is null or s.expiresAt > :now)""")
	Optional<ShareLink> findUsable(String token, Instant now);

	@Modifying
	@Query("update ShareLink s set s.revoked = true where s.experimentId = :experimentId")
	void revokeAll(UUID experimentId);
}
