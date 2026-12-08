package vn.mathlab.classroom;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class UsernamesTests {

	@ParameterizedTest
	@CsvSource({
			"Nguyễn Minh Khôi, khoi",
			"  Trần   Thu Hà , ha",
			"Đặng Đức, duc",
			"Lê Ngọc Ánh, anh",
			"Phạm Nguyễn Hoàng Yến, yen",
			"Bé Na2, na2",
			"'O''Neil', oneil",
			"'—', hs",
			"Nguyễn Thịmộttênrấtrấtrấtdàiđếnmứcvượtquá, thimottenratratratda",
	})
	void layTenGoiBoDau(String fullName, String expected) {
		assertThat(Usernames.stem(fullName)).isEqualTo(expected);
	}

	@ParameterizedTest
	@CsvSource({"K7MP2Q, .k7mp2q"})
	void duoiLaMaLopVietThuong(String code, String expected) {
		assertThat(Usernames.suffix(code)).isEqualTo(expected);
	}
}
