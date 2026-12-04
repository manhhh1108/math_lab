package vn.mathlab.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.mathlab.auth.RefreshTokenService.RotatedToken;
import vn.mathlab.common.ApiException;

/**
 * Kiểm chứng phần nhạy cảm nhất của xác thực: xoay vòng refresh token và phát
 * hiện token bị tái sử dụng (ADR-0004 §2.2).
 */
@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTests {

	private static final Instant NOW = Instant.parse("2026-12-03T09:00:00Z");
	private static final UUID USER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");

	@Mock
	private RefreshTokenRepository repository;

	@Mock
	private RefreshTokenRevoker revoker;

	private RefreshTokenService service;

	@BeforeEach
	void setUp() {
		AuthProperties properties = new AuthProperties(
				"khoa-bi-mat-chi-dung-trong-test-du-32-ky-tu", "https://test.mathlab.vn",
				Duration.ofMinutes(15), Duration.ofDays(7), null);
		service = new RefreshTokenService(repository, revoker, properties,
				Clock.fixed(NOW, ZoneOffset.UTC));
	}

	private static String sha256(String value) throws Exception {
		return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
				.digest(value.getBytes(StandardCharsets.UTF_8)));
	}

	private RefreshToken existingToken(String rawToken, Instant expiresAt) throws Exception {
		RefreshToken token = new RefreshToken(USER_ID, sha256(rawToken), "Firefox",
				NOW.minus(Duration.ofHours(1)), expiresAt);
		when(repository.findByTokenHash(sha256(rawToken))).thenReturn(Optional.of(token));
		return token;
	}

	@Test
	void phatHanhTokenMoiVaChiLuuChuoiBam() throws Exception {
		when(repository.save(any(RefreshToken.class))).thenAnswer(call -> call.getArgument(0));

		String rawToken = service.issue(USER_ID, "Chrome trên Windows");

		ArgumentCaptor<RefreshToken> saved = ArgumentCaptor.forClass(RefreshToken.class);
		verify(repository).save(saved.capture());
		assertThat(rawToken).isNotBlank();
		// Token gốc tuyệt đối không được nằm trong cơ sở dữ liệu.
		assertThat(saved.getValue()).extracting("tokenHash")
				.isEqualTo(sha256(rawToken))
				.isNotEqualTo(rawToken);
		assertThat(saved.getValue().getExpiresAt()).isEqualTo(NOW.plus(Duration.ofDays(7)));
	}

	@Test
	void moiLanPhatHanhChoMotTokenKhacNhau() {
		when(repository.save(any(RefreshToken.class))).thenAnswer(call -> call.getArgument(0));

		assertThat(service.issue(USER_ID, null)).isNotEqualTo(service.issue(USER_ID, null));
	}

	@Test
	void xoayVongThanhCongThiThuHoiTokenCu() throws Exception {
		RefreshToken current = existingToken("token-cu", NOW.plus(Duration.ofDays(3)));
		when(repository.save(any(RefreshToken.class))).thenAnswer(call -> call.getArgument(0));

		RotatedToken rotated = service.rotate("token-cu", "Chrome");

		assertThat(rotated.userId()).isEqualTo(USER_ID);
		assertThat(rotated.rawToken()).isNotBlank().isNotEqualTo("token-cu");
		assertThat(current.isRevoked()).isTrue();
		assertThat(current).extracting("replacedById").isNotNull();
	}

	@Test
	void tokenKhongTonTaiThiTuChoi() throws Exception {
		when(repository.findByTokenHash(sha256("token-bia"))).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.rotate("token-bia", "Chrome"))
				.isInstanceOf(ApiException.class)
				.hasMessageContaining("hết hiệu lực");
	}

	@Test
	void tokenHetHanThiTuChoiVaKhongCatPhienKhac() throws Exception {
		existingToken("token-het-han", NOW.minusSeconds(1));

		assertThatThrownBy(() -> service.rotate("token-het-han", "Chrome"))
				.isInstanceOf(ApiException.class);

		// Hết hạn là chuyện bình thường, không phải dấu hiệu bị tấn công.
		verify(revoker, never()).revokeAllActiveNow(any(), any());
	}

	@Test
	void taiSuDungTokenDaThuHoiThiCatSachMoiPhienCuaNguoiDo() throws Exception {
		RefreshToken stolen = existingToken("token-da-dung", NOW.plus(Duration.ofDays(3)));
		stolen.revokeAt(NOW.minus(Duration.ofMinutes(5)));
		when(revoker.revokeAllActiveNow(eq(USER_ID), any())).thenReturn(3);

		assertThatThrownBy(() -> service.rotate("token-da-dung", "Chrome"))
				.isInstanceOf(ApiException.class)
				.hasMessageContaining("hết hiệu lực");

		// Điểm mấu chốt: phải đi qua RefreshTokenRevoker (giao dịch REQUIRES_NEW).
		// Nếu ai đó "dọn dẹp" bằng cách gọi thẳng repository trong cùng giao dịch,
		// ngoại lệ bên dưới sẽ cuốn ngược lệnh thu hồi và phiên bị đánh cắp vẫn
		// sống — chính lỗi này đã xảy ra khi chạy thử thật.
		verify(revoker).revokeAllActiveNow(eq(USER_ID), eq(NOW));
		verify(repository, never()).revokeAllActive(any(), any());
		verify(repository, never()).save(any(RefreshToken.class));
	}

	@Test
	void dangXuatThuHoiDungPhienHienTai() throws Exception {
		RefreshToken token = existingToken("token-dang-dung", NOW.plus(Duration.ofDays(3)));

		Optional<UUID> owner = service.revoke("token-dang-dung");

		assertThat(owner).contains(USER_ID);
		assertThat(token.isRevoked()).isTrue();
	}

	@Test
	void dangXuatVoiTokenLaThiImLang() throws Exception {
		when(repository.findByTokenHash(sha256("token-la"))).thenReturn(Optional.empty());

		assertThat(service.revoke("token-la")).isEmpty();
	}

	@Test
	void dangXuatMoiThietBiCatHetPhienDangHoatDong() {
		when(repository.revokeAllActive(USER_ID, NOW)).thenReturn(4);

		assertThat(service.revokeAll(USER_ID)).isEqualTo(4);
	}
}
