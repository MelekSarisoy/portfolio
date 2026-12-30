package dev.meleksarisoy.portfolio.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.security.SecureRandom;
import java.util.List;
import org.junit.jupiter.api.Test;

class RecoveryCodesTest {

    @Test
    void generatesTenDistinctCodesFromTheSafeAlphabet() {
        List<String> codes = RecoveryCodes.generate(new SecureRandom());

        assertThat(codes).hasSize(10).doesNotHaveDuplicates();
        for (String code : codes) {
            assertThat(code).hasSize(10);
            assertThat(code.chars().allMatch(c -> RecoveryCodes.ALPHABET.indexOf(c) >= 0)).isTrue();
        }
    }

    @Test
    void theAlphabetLeavesOutLookAlikeCharacters() {
        assertThat(RecoveryCodes.ALPHABET).hasSize(31).doesNotContain("0", "1", "I", "L", "O");
    }

    @Test
    void displaysCodesInTwoGroupsOfFive() {
        assertThat(RecoveryCodes.display("ABCDE23456")).isEqualTo("ABCDE-23456");
    }

    @Test
    void normalizesWhatThePersonTypesAndRejectsEverythingElse() {
        assertThat(RecoveryCodes.normalize("ABCDE-23456")).isEqualTo("ABCDE23456");
        assertThat(RecoveryCodes.normalize(" abcde 23456 ")).isEqualTo("ABCDE23456");
        assertThat(RecoveryCodes.normalize("abcde23456\n")).isEqualTo("ABCDE23456");

        for (String bad : new String[] {null, "", "  ", "123456", "ABCDE-2345", "ABCDE-234567", "ABCDE-2345I",
                "ABCDE-2345O", "ABCDE-2345 0", "ABCDE-2345!", "ıııııııııı"}) {
            assertThat(RecoveryCodes.normalize(bad)).as(String.valueOf(bad)).isNull();
        }
    }
}
