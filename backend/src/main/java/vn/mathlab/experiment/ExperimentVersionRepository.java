package vn.mathlab.experiment;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import vn.mathlab.experiment.ExperimentDtos.VersionSummary;

interface ExperimentVersionRepository extends JpaRepository<ExperimentVersion, UUID> {

	Optional<ExperimentVersion> findByExperimentIdAndVersionNumber(UUID experimentId, int versionNumber);

	/** Projection: không kéo cột {@code spec} nặng hàng chục KB của từng phiên bản. */
	@Query("""
			select new vn.mathlab.experiment.ExperimentDtos$VersionSummary(
				v.versionNumber, v.changeNote, v.createdAt)
			from ExperimentVersion v
			where v.experimentId = :experimentId
			order by v.versionNumber desc""")
	List<VersionSummary> findHistory(UUID experimentId);
}
